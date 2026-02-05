import { Injectable, inject } from '@angular/core';
import {
  Firestore,
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  Timestamp,
  QueryConstraint,
  DocumentData
} from '@angular/fire/firestore';
import { Observable, from } from 'rxjs';
import {
  PersonalGallery,
  CreateGalleryRequest,
  CreateGalleryResponse,
  GalleryQueryOptions,
  GalleryStats
} from '../models/gallery.model';
import { TenantService } from './tenant.service';
import { TenantUsageService } from './tenant-usage.service';

/**
 * Service for managing personal galleries with Firebase Firestore
 * Handles gallery creation, sharing, expiration, and access tracking
 */
@Injectable({
  providedIn: 'root'
})
export class PersonalGalleryService {
  private firestore = inject(Firestore);
  private tenantService = inject(TenantService);
  private usageService = inject(TenantUsageService);
  private readonly COLLECTION_NAME = 'personal-galleries';
  private readonly TOKEN_COLLECTION_NAME = 'gallery-share-tokens';
  private readonly SHARE_TOKEN_LENGTH = 12;

  /**
   * Creates a new personal gallery with selected images
   * Generates a unique share token and sets expiration
   */
  createGallery(request: CreateGalleryRequest): Observable<CreateGalleryResponse> {
    return from(this.createGalleryAsync(request));
  }

  private async createGalleryAsync(request: CreateGalleryRequest): Promise<CreateGalleryResponse> {
    try {
      // Get current tenant ID
      const currentTenant = this.tenantService.currentTenant();
      if (!currentTenant) {
        throw new Error('No tenant context available');
      }

      // Generate unique share token
      const shareToken = await this.generateUniqueShareToken();

      // Calculate expiration date
      const createdAt = new Date();
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + request.expirationDays);

      // Create gallery object
      const gallery: PersonalGallery = {
        id: '', // Will be set after doc creation
        tenantId: currentTenant.id,
        title: request.title,
        description: request.description,
        clientName: request.clientName,
        clientEmail: request.clientEmail,
        imageUrls: request.imageUrls,
        heroImageUrl: request.heroImageUrl,
        shareToken,
        createdAt,
        expiresAt,
        accessCount: 0,
        isActive: true,
        password: request.password,
        metadata: request.metadata,
        theme: request.theme
      };

      // Create document reference with auto-generated ID
      const galleryRef = doc(collection(this.firestore, this.COLLECTION_NAME));
      gallery.id = galleryRef.id;

      // Convert dates to Firestore Timestamps for storage
      const firestoreData = this.convertToFirestoreData(gallery);

      // Save to Firestore
      await setDoc(galleryRef, firestoreData);

      // Create share token lookup for anonymous access
      const tokenRef = doc(this.firestore, this.TOKEN_COLLECTION_NAME, shareToken);
      await setDoc(tokenRef, { galleryId: gallery.id });

      // Update galleries count
      this.usageService.incrementGalleries(currentTenant.id).catch(err => {
        console.error('Failed to update gallery count:', err);
      });

      // Generate share URL
      const shareUrl = this.generateShareUrl(shareToken);

      return {
        gallery,
        shareUrl
      };
    } catch (error) {
      console.error('Error creating gallery:', error);
      throw new Error('Failed to create gallery');
    }
  }

  /**
   * Retrieves a gallery by its share token
   * Automatically increments access count and updates last accessed time
   */
  getGalleryByShareToken(shareToken: string, password?: string): Observable<PersonalGallery | null> {
    return from(this.getGalleryByShareTokenAsync(shareToken, password));
  }

  private async getGalleryByShareTokenAsync(
    shareToken: string,
    password?: string
  ): Promise<PersonalGallery | null> {
    try {
      // Step 1: Look up gallery ID from share token (public collection)
      const tokenRef = doc(this.firestore, this.TOKEN_COLLECTION_NAME, shareToken);
      const tokenSnapshot = await getDoc(tokenRef);

      if (!tokenSnapshot.exists()) {
        return null;
      }

      const galleryId = tokenSnapshot.data()['galleryId'];
      if (!galleryId) {
        return null;
      }

      // Step 2: Get gallery document by ID (allowed by Firestore rules for valid galleries)
      const galleryRef = doc(this.firestore, this.COLLECTION_NAME, galleryId);
      const gallerySnapshot = await getDoc(galleryRef);

      if (!gallerySnapshot.exists()) {
        return null;
      }

      const gallery = this.convertFromFirestoreData(gallerySnapshot.data(), gallerySnapshot.id);

      // Check if gallery is expired
      if (!this.isGalleryValid(gallery)) {
        return null;
      }

      // Check password if required
      if (gallery.password && gallery.password !== password) {
        throw new Error('Invalid password');
      }

      // Increment access count and update last accessed time (may fail for anonymous users - that's ok)
      await this.incrementAccessCount(gallery.id);

      // Update local object
      gallery.accessCount += 1;
      gallery.lastAccessedAt = new Date();

      return gallery;
    } catch (error) {
      console.error('Error retrieving gallery:', error);
      throw error;
    }
  }

  /**
   * Retrieves a gallery by its ID (for admin purposes)
   */
  getGalleryById(id: string): Observable<PersonalGallery | null> {
    return from(this.getGalleryByIdAsync(id));
  }

  private async getGalleryByIdAsync(id: string): Promise<PersonalGallery | null> {
    try {
      const docRef = doc(this.firestore, this.COLLECTION_NAME, id);
      const docSnapshot = await getDoc(docRef);

      if (!docSnapshot.exists()) {
        return null;
      }

      return this.convertFromFirestoreData(docSnapshot.data(), docSnapshot.id);
    } catch (error) {
      console.error('Error retrieving gallery by ID:', error);
      throw error;
    }
  }

  /**
   * Queries galleries with optional filters
   */
  queryGalleries(options: GalleryQueryOptions = {}): Observable<PersonalGallery[]> {
    return from(this.queryGalleriesAsync(options));
  }

  private async queryGalleriesAsync(options: GalleryQueryOptions): Promise<PersonalGallery[]> {
    try {
      // Get current tenant ID
      const currentTenant = this.tenantService.currentTenant();
      if (!currentTenant) {
        throw new Error('No tenant context available');
      }

      const galleriesRef = collection(this.firestore, this.COLLECTION_NAME);
      const constraints: QueryConstraint[] = [];

      // TENANT ISOLATION: Always filter by tenant ID
      constraints.push(where('tenantId', '==', currentTenant.id));

      // Apply filters
      if (options.activeOnly) {
        constraints.push(where('isActive', '==', true));
        constraints.push(where('expiresAt', '>', Timestamp.now()));
      }

      if (options.clientName) {
        constraints.push(where('clientName', '==', options.clientName));
      }

      // Apply ordering
      if (options.orderBy) {
        constraints.push(orderBy(options.orderBy, options.orderDirection || 'desc'));
      }

      // Apply limit
      if (options.limit) {
        constraints.push(limit(options.limit));
      }

      const q = query(galleriesRef, ...constraints);
      const querySnapshot = await getDocs(q);

      return querySnapshot.docs.map(doc =>
        this.convertFromFirestoreData(doc.data(), doc.id)
      );
    } catch (error) {
      console.error('Error querying galleries:', error);
      throw error;
    }
  }

  /**
   * Updates a gallery's details
   */
  updateGallery(id: string, updates: Partial<PersonalGallery>): Observable<void> {
    return from(this.updateGalleryAsync(id, updates));
  }

  private async updateGalleryAsync(id: string, updates: Partial<PersonalGallery>): Promise<void> {
    try {
      const docRef = doc(this.firestore, this.COLLECTION_NAME, id);
      const firestoreUpdates = this.convertToFirestoreData(updates as PersonalGallery);
      await updateDoc(docRef, firestoreUpdates);
    } catch (error) {
      console.error('Error updating gallery:', error);
      throw error;
    }
  }

  /**
   * Deactivates a gallery (soft delete)
   */
  deactivateGallery(id: string): Observable<void> {
    return from(this.updateGalleryAsync(id, { isActive: false } as Partial<PersonalGallery>));
  }

  /**
   * Permanently deletes a gallery
   */
  deleteGallery(id: string): Observable<void> {
    return from(this.deleteGalleryAsync(id));
  }

  private async deleteGalleryAsync(id: string): Promise<void> {
    try {
      const docRef = doc(this.firestore, this.COLLECTION_NAME, id);

      // Get gallery to find tenant ID and share token before deletion
      const docSnap = await getDoc(docRef);
      const tenantId = docSnap.exists() ? docSnap.data()['tenantId'] : null;
      const shareToken = docSnap.exists() ? docSnap.data()['shareToken'] : null;

      await deleteDoc(docRef);

      // Delete share token lookup
      if (shareToken) {
        const tokenRef = doc(this.firestore, this.TOKEN_COLLECTION_NAME, shareToken);
        await deleteDoc(tokenRef).catch(err => {
          console.error('Failed to delete share token lookup:', err);
        });
      }

      // Update galleries count
      if (tenantId) {
        this.usageService.decrementGalleries(tenantId).catch(err => {
          console.error('Failed to update gallery count:', err);
        });
      }
    } catch (error) {
      console.error('Error deleting gallery:', error);
      throw error;
    }
  }

  /**
   * Extends the expiration date of a gallery
   */
  extendExpiration(id: string, additionalDays: number): Observable<void> {
    return from(this.extendExpirationAsync(id, additionalDays));
  }

  private async extendExpirationAsync(id: string, additionalDays: number): Promise<void> {
    try {
      const gallery = await this.getGalleryByIdAsync(id);
      if (!gallery) {
        throw new Error('Gallery not found');
      }

      const newExpiresAt = new Date(gallery.expiresAt);
      newExpiresAt.setDate(newExpiresAt.getDate() + additionalDays);

      await this.updateGalleryAsync(id, { expiresAt: newExpiresAt } as Partial<PersonalGallery>);
    } catch (error) {
      console.error('Error extending expiration:', error);
      throw error;
    }
  }

  /**
   * Gets statistics across all galleries
   */
  getGalleryStats(): Observable<GalleryStats> {
    return from(this.getGalleryStatsAsync());
  }

  private async getGalleryStatsAsync(): Promise<GalleryStats> {
    try {
      const galleries = await this.queryGalleriesAsync({});

      const activeGalleries = galleries.filter(g => this.isGalleryValid(g));
      const expiredGalleries = galleries.filter(g => !this.isGalleryValid(g));
      const totalViews = galleries.reduce((sum, g) => sum + g.accessCount, 0);

      return {
        totalGalleries: galleries.length,
        activeGalleries: activeGalleries.length,
        expiredGalleries: expiredGalleries.length,
        totalViews,
        averageViewsPerGallery: galleries.length > 0 ? totalViews / galleries.length : 0
      };
    } catch (error) {
      console.error('Error getting gallery stats:', error);
      throw error;
    }
  }

  /**
   * Cleans up expired galleries (marks them as inactive)
   */
  cleanupExpiredGalleries(): Observable<number> {
    return from(this.cleanupExpiredGalleriesAsync());
  }

  private async cleanupExpiredGalleriesAsync(): Promise<number> {
    try {
      const galleries = await this.queryGalleriesAsync({ activeOnly: false });
      const now = new Date();
      let cleanedCount = 0;

      for (const gallery of galleries) {
        if (gallery.isActive && new Date(gallery.expiresAt) < now) {
          await new Promise<void>((resolve, reject) => {
            this.deactivateGallery(gallery.id).subscribe({
              next: () => resolve(),
              error: reject
            });
          });
          cleanedCount++;
        }
      }

      return cleanedCount;
    } catch (error) {
      console.error('Error cleaning up expired galleries:', error);
      throw error;
    }
  }

  /**
   * Updates client selections for a gallery
   */
  updateClientSelections(
    galleryId: string,
    favorites: string[],
    cart: string[],
    isSubmitted: boolean = false,
    notes?: string
  ): Observable<void> {
    return from(this.updateClientSelectionsAsync(galleryId, favorites, cart, isSubmitted, notes));
  }

  private async updateClientSelectionsAsync(
    galleryId: string,
    favorites: string[],
    cart: string[],
    isSubmitted: boolean,
    notes?: string
  ): Promise<void> {
    try {
      const docRef = doc(this.firestore, this.COLLECTION_NAME, galleryId);
      const clientSelections: any = {
        favorites,
        cart,
        isSubmitted
      };

      if (isSubmitted) {
        clientSelections.submittedAt = Timestamp.now();
      }

      if (notes !== undefined) {
        clientSelections.notes = notes;
      }

      await updateDoc(docRef, {
        clientSelections
      });
    } catch (error) {
      console.error('Error updating client selections:', error);
      throw error;
    }
  }

  // ============================================================================
  // Private Helper Methods
  // ============================================================================

  /**
   * Generates a unique share token
   */
  private async generateUniqueShareToken(): Promise<string> {
    let token: string;
    let isUnique = false;
    let attempts = 0;
    const maxAttempts = 10;

    while (!isUnique && attempts < maxAttempts) {
      token = this.generateRandomToken(this.SHARE_TOKEN_LENGTH);

      // Check if token already exists
      const galleriesRef = collection(this.firestore, this.COLLECTION_NAME);
      const q = query(galleriesRef, where('shareToken', '==', token), limit(1));
      const querySnapshot = await getDocs(q);

      isUnique = querySnapshot.empty;
      attempts++;

      if (isUnique) {
        return token;
      }
    }

    throw new Error('Failed to generate unique share token');
  }

  /**
   * Generates a random alphanumeric token
   */
  private generateRandomToken(length: number): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    let token = '';
    for (let i = 0; i < length; i++) {
      token += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return token;
  }

  /**
   * Generates the shareable URL for a gallery
   */
  private generateShareUrl(shareToken: string): string {
    // In production, this should use your actual domain
    const baseUrl = window.location.origin;
    return `${baseUrl}/gallery/shared/${shareToken}`;
  }

  /**
   * Increments the access count for a gallery
   */
  private async incrementAccessCount(id: string): Promise<void> {
    try {
      const docRef = doc(this.firestore, this.COLLECTION_NAME, id);
      const docSnapshot = await getDoc(docRef);

      if (docSnapshot.exists()) {
        const currentCount = docSnapshot.data()['accessCount'] || 0;
        await updateDoc(docRef, {
          accessCount: currentCount + 1,
          lastAccessedAt: Timestamp.now()
        });
      }
    } catch (error) {
      console.error('Error incrementing access count:', error);
      // Don't throw - this is not critical
    }
  }

  /**
   * Creates share token lookup documents for all existing galleries.
   * This is a one-time migration method that should be called by an admin.
   * Returns the number of token lookups created.
   */
  async migrateShareTokens(): Promise<number> {
    try {
      const galleriesRef = collection(this.firestore, this.COLLECTION_NAME);
      const querySnapshot = await getDocs(galleriesRef);

      let created = 0;
      for (const docSnap of querySnapshot.docs) {
        const shareToken = docSnap.data()['shareToken'];
        if (shareToken) {
          const tokenRef = doc(this.firestore, this.TOKEN_COLLECTION_NAME, shareToken);
          const tokenSnap = await getDoc(tokenRef);

          // Only create if doesn't already exist
          if (!tokenSnap.exists()) {
            await setDoc(tokenRef, { galleryId: docSnap.id });
            created++;
          }
        }
      }

      console.log(`Migration complete: created ${created} share token lookups`);
      return created;
    } catch (error) {
      console.error('Error migrating share tokens:', error);
      throw error;
    }
  }

  /**
   * Checks if a gallery is valid (active and not expired)
   */
  private isGalleryValid(gallery: PersonalGallery): boolean {
    if (!gallery.isActive) {
      return false;
    }

    const now = new Date();
    const expiresAt = new Date(gallery.expiresAt);
    return expiresAt > now;
  }

  /**
   * Converts a PersonalGallery object to Firestore data format
   * Converts Date objects to Firestore Timestamps
   */
  private convertToFirestoreData(gallery: Partial<PersonalGallery>): DocumentData {
    const data: any = { ...gallery };

    // Convert Date fields to Timestamps
    if (data.createdAt instanceof Date) {
      data.createdAt = Timestamp.fromDate(data.createdAt);
    }
    if (data.expiresAt instanceof Date) {
      data.expiresAt = Timestamp.fromDate(data.expiresAt);
    }
    if (data.lastAccessedAt instanceof Date) {
      data.lastAccessedAt = Timestamp.fromDate(data.lastAccessedAt);
    }
    if (data.metadata?.shootDate instanceof Date) {
      data.metadata.shootDate = Timestamp.fromDate(data.metadata.shootDate);
    }
    if (data.clientSelections?.submittedAt instanceof Date) {
      data.clientSelections.submittedAt = Timestamp.fromDate(data.clientSelections.submittedAt);
    }

    // Remove undefined fields
    Object.keys(data).forEach(key => {
      if (data[key] === undefined) {
        delete data[key];
      }
    });

    return data;
  }

  /**
   * Converts Firestore data to PersonalGallery object
   * Converts Firestore Timestamps to Date objects
   */
  private convertFromFirestoreData(data: DocumentData, id: string): PersonalGallery {
    return {
      id,
      tenantId: data['tenantId'],
      title: data['title'],
      description: data['description'],
      clientName: data['clientName'],
      clientEmail: data['clientEmail'],
      imageUrls: data['imageUrls'] || [],
      heroImageUrl: data['heroImageUrl'],
      shareToken: data['shareToken'],
      createdAt: data['createdAt']?.toDate() || new Date(),
      expiresAt: data['expiresAt']?.toDate() || new Date(),
      lastAccessedAt: data['lastAccessedAt']?.toDate(),
      accessCount: data['accessCount'] || 0,
      isActive: data['isActive'] ?? true,
      password: data['password'],
      metadata: data['metadata'] ? {
        category: data['metadata'].category,
        shootDate: data['metadata'].shootDate?.toDate(),
        location: data['metadata'].location,
        notes: data['metadata'].notes,
        createdFrom: data['metadata'].createdFrom
      } : undefined,
      clientSelections: data['clientSelections'] ? {
        favorites: data['clientSelections'].favorites || [],
        cart: data['clientSelections'].cart || [],
        isSubmitted: data['clientSelections'].isSubmitted || false,
        submittedAt: data['clientSelections'].submittedAt?.toDate(),
        notes: data['clientSelections'].notes,
        deliveredAt: data['clientSelections'].deliveredAt?.toDate(),
        delivery: data['clientSelections'].delivery ? {
          status: data['clientSelections'].delivery.status,
          files: (data['clientSelections'].delivery.files || []).map((file: any) => ({
            id: file.id,
            originalImageUrl: file.originalImageUrl,
            storagePath: file.storagePath,
            downloadUrl: file.downloadUrl,
            originalFilename: file.originalFilename,
            fileSize: file.fileSize,
            mimeType: file.mimeType,
            uploadedAt: file.uploadedAt?.toDate?.() || new Date(file.uploadedAt),
            downloadCount: file.downloadCount || 0,
            firstDownloadedAt: file.firstDownloadedAt?.toDate?.()
          })),
          downloadExpiresAt: data['clientSelections'].delivery.downloadExpiresAt?.toDate?.() ||
            new Date(data['clientSelections'].delivery.downloadExpiresAt),
          readyAt: data['clientSelections'].delivery.readyAt?.toDate?.(),
          clientDownloadedAt: data['clientSelections'].delivery.clientDownloadedAt?.toDate?.(),
          totalDownloads: data['clientSelections'].delivery.totalDownloads || 0,
          message: data['clientSelections'].delivery.message,
          createdAt: data['clientSelections'].delivery.createdAt?.toDate?.() || new Date(),
          updatedAt: data['clientSelections'].delivery.updatedAt?.toDate?.() || new Date()
        } : undefined
      } : undefined,
      uploadSources: data['uploadSources'] ? {
        hasLightroomUploads: data['uploadSources'].hasLightroomUploads || false,
        lastLightroomUploadAt: data['uploadSources'].lastLightroomUploadAt?.toDate?.()
      } : undefined,
      theme: data['theme'] ? {
        colors: data['theme'].colors,
        layout: data['theme'].layout,
        hero: data['theme'].hero,
        lightbox: data['theme'].lightbox,
        effects: data['theme'].effects
      } : undefined
    };
  }
}
