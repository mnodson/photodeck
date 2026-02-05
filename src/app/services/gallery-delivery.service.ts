import { Injectable, inject, signal, computed } from '@angular/core';
import {
  Firestore,
  doc,
  getDoc,
  updateDoc,
  Timestamp
} from '@angular/fire/firestore';
import { Observable, from, forkJoin, of } from 'rxjs';
import { map, switchMap, tap } from 'rxjs/operators';
import {
  PersonalGallery,
  GalleryDelivery,
  DeliveryFile,
  DeliveryStatus,
  MAX_DELIVERY_FILE_SIZE,
  ALLOWED_DELIVERY_MIME_TYPES,
  DEFAULT_DELIVERY_EXPIRATION_DAYS
} from '../models/gallery.model';
import { FirebaseStorageService, StorageUploadResult } from './firebase-storage.service';
import { TenantService } from './tenant.service';

/**
 * Service for managing gallery delivery files
 * Handles uploading full-size originals and tracking download status
 */
@Injectable({
  providedIn: 'root'
})
export class GalleryDeliveryService {
  private firestore = inject(Firestore);
  private storageService = inject(FirebaseStorageService);
  private tenantService = inject(TenantService);
  private readonly COLLECTION_NAME = 'personal-galleries';

  // Loading state
  uploading = signal(false);
  uploadProgress = signal('');

  /**
   * Upload a single delivery file matched to an original gallery image
   */
  uploadDeliveryFile(
    galleryId: string,
    file: File,
    originalImageUrl: string
  ): Observable<DeliveryFile> {
    const tenantId = this.tenantService.currentTenant()?.id;
    if (!tenantId) {
      throw new Error('No tenant context available');
    }

    // Validate file
    const validation = this.validateDeliveryFile(file);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    return this.storageService.uploadDeliveryFile(file, tenantId, galleryId).pipe(
      map(result => this.createDeliveryFile(result, file, originalImageUrl))
    );
  }

  /**
   * Upload multiple delivery files with progress tracking
   */
  uploadDeliveryFiles(
    galleryId: string,
    files: { file: File; originalImageUrl: string }[],
    onProgress?: (current: number, total: number) => void
  ): Observable<DeliveryFile[]> {
    const tenantId = this.tenantService.currentTenant()?.id;
    if (!tenantId) {
      throw new Error('No tenant context available');
    }

    // Validate all files first
    for (const { file } of files) {
      const validation = this.validateDeliveryFile(file);
      if (!validation.valid) {
        throw new Error(`${file.name}: ${validation.error}`);
      }
    }

    this.uploading.set(true);
    let completed = 0;

    const uploads = files.map(({ file, originalImageUrl }) => {
      return this.storageService.uploadDeliveryFile(file, tenantId, galleryId).pipe(
        map(result => this.createDeliveryFile(result, file, originalImageUrl)),
        tap(() => {
          completed++;
          this.uploadProgress.set(`Uploading ${completed} of ${files.length}...`);
          if (onProgress) {
            onProgress(completed, files.length);
          }
        })
      );
    });

    return forkJoin(uploads).pipe(
      tap(() => {
        this.uploading.set(false);
        this.uploadProgress.set('');
      })
    );
  }

  /**
   * Initialize delivery for a gallery (create empty delivery object)
   */
  initializeDelivery(galleryId: string): Observable<void> {
    const now = new Date();
    const delivery: GalleryDelivery = {
      status: 'pending',
      files: [],
      downloadExpiresAt: new Date(now.getTime() + DEFAULT_DELIVERY_EXPIRATION_DAYS * 24 * 60 * 60 * 1000),
      totalDownloads: 0,
      createdAt: now,
      updatedAt: now
    };

    return from(this.updateDeliveryAsync(galleryId, delivery));
  }

  /**
   * Add delivery files to a gallery and update status
   */
  addDeliveryFiles(
    galleryId: string,
    newFiles: DeliveryFile[],
    totalCartItems: number
  ): Observable<void> {
    return from(this.addDeliveryFilesAsync(galleryId, newFiles, totalCartItems));
  }

  private async addDeliveryFilesAsync(
    galleryId: string,
    newFiles: DeliveryFile[],
    totalCartItems: number
  ): Promise<void> {
    const docRef = doc(this.firestore, this.COLLECTION_NAME, galleryId);
    const docSnapshot = await getDoc(docRef);

    if (!docSnapshot.exists()) {
      throw new Error('Gallery not found');
    }

    const data = docSnapshot.data();
    const existingDelivery = data['clientSelections']?.['delivery'] as GalleryDelivery | undefined;
    const now = new Date();

    // Merge new files with existing
    const existingFiles = existingDelivery?.files || [];
    const allFiles = [...existingFiles, ...newFiles];

    // Determine status based on file count vs cart items
    let status: DeliveryStatus = 'pending';
    if (allFiles.length > 0 && allFiles.length < totalCartItems) {
      status = 'partial';
    } else if (allFiles.length >= totalCartItems) {
      status = 'partial'; // Will be set to 'ready' when finalized
    }

    const delivery: GalleryDelivery = {
      status,
      files: allFiles,
      downloadExpiresAt: existingDelivery?.downloadExpiresAt ||
        new Date(now.getTime() + DEFAULT_DELIVERY_EXPIRATION_DAYS * 24 * 60 * 60 * 1000),
      readyAt: existingDelivery?.readyAt,
      clientDownloadedAt: existingDelivery?.clientDownloadedAt,
      totalDownloads: existingDelivery?.totalDownloads || 0,
      message: existingDelivery?.message,
      createdAt: existingDelivery?.createdAt || now,
      updatedAt: now
    };

    await this.updateDeliveryAsync(galleryId, delivery);
  }

  /**
   * Finalize delivery - mark as ready and set expiration
   */
  finalizeDelivery(
    galleryId: string,
    expirationDays: number,
    message?: string
  ): Observable<void> {
    return from(this.finalizeDeliveryAsync(galleryId, expirationDays, message));
  }

  private async finalizeDeliveryAsync(
    galleryId: string,
    expirationDays: number,
    message?: string
  ): Promise<void> {
    const docRef = doc(this.firestore, this.COLLECTION_NAME, galleryId);
    const docSnapshot = await getDoc(docRef);

    if (!docSnapshot.exists()) {
      throw new Error('Gallery not found');
    }

    const data = docSnapshot.data();
    const existingDelivery = data['clientSelections']?.['delivery'] as GalleryDelivery | undefined;

    if (!existingDelivery || existingDelivery.files.length === 0) {
      throw new Error('No delivery files to finalize');
    }

    const now = new Date();
    const delivery: GalleryDelivery = {
      ...existingDelivery,
      status: 'ready',
      downloadExpiresAt: new Date(now.getTime() + expirationDays * 24 * 60 * 60 * 1000),
      readyAt: now,
      message,
      updatedAt: now
    };

    await this.updateDeliveryAsync(galleryId, delivery);

    // Also update the deliveredAt timestamp in clientSelections
    await updateDoc(docRef, {
      'clientSelections.deliveredAt': Timestamp.fromDate(now)
    });
  }

  /**
   * Get delivery status for a gallery
   */
  getDeliveryStatus(galleryId: string): Observable<GalleryDelivery | null> {
    return from(this.getDeliveryStatusAsync(galleryId));
  }

  private async getDeliveryStatusAsync(galleryId: string): Promise<GalleryDelivery | null> {
    const docRef = doc(this.firestore, this.COLLECTION_NAME, galleryId);
    const docSnapshot = await getDoc(docRef);

    if (!docSnapshot.exists()) {
      return null;
    }

    const data = docSnapshot.data();
    const delivery = data['clientSelections']?.['delivery'];

    if (!delivery) {
      return null;
    }

    // Convert Firestore timestamps to Dates
    return this.convertDeliveryFromFirestore(delivery);
  }

  /**
   * Record a download (for analytics)
   */
  recordDownload(galleryId: string, deliveryFileId: string): Observable<void> {
    return from(this.recordDownloadAsync(galleryId, deliveryFileId));
  }

  private async recordDownloadAsync(galleryId: string, deliveryFileId: string): Promise<void> {
    const docRef = doc(this.firestore, this.COLLECTION_NAME, galleryId);
    const docSnapshot = await getDoc(docRef);

    if (!docSnapshot.exists()) {
      throw new Error('Gallery not found');
    }

    const data = docSnapshot.data();
    const delivery = data['clientSelections']?.['delivery'] as GalleryDelivery | undefined;

    if (!delivery) {
      return;
    }

    const now = new Date();
    const updatedFiles = delivery.files.map(file => {
      if (file.id === deliveryFileId) {
        return {
          ...file,
          downloadCount: (file.downloadCount || 0) + 1,
          firstDownloadedAt: file.firstDownloadedAt || now
        };
      }
      return file;
    });

    const updatedDelivery: GalleryDelivery = {
      ...delivery,
      files: updatedFiles,
      totalDownloads: (delivery.totalDownloads || 0) + 1,
      clientDownloadedAt: delivery.clientDownloadedAt || now,
      updatedAt: now
    };

    await this.updateDeliveryAsync(galleryId, updatedDelivery);
  }

  /**
   * Delete a delivery file
   */
  deleteDeliveryFile(galleryId: string, deliveryFileId: string): Observable<void> {
    return from(this.deleteDeliveryFileAsync(galleryId, deliveryFileId));
  }

  private async deleteDeliveryFileAsync(galleryId: string, deliveryFileId: string): Promise<void> {
    const docRef = doc(this.firestore, this.COLLECTION_NAME, galleryId);
    const docSnapshot = await getDoc(docRef);

    if (!docSnapshot.exists()) {
      throw new Error('Gallery not found');
    }

    const data = docSnapshot.data();
    const delivery = data['clientSelections']?.['delivery'] as GalleryDelivery | undefined;

    if (!delivery) {
      return;
    }

    // Find the file to delete
    const fileToDelete = delivery.files.find(f => f.id === deliveryFileId);
    if (fileToDelete) {
      // Delete from storage
      await new Promise<void>((resolve, reject) => {
        this.storageService.deleteImage(fileToDelete.storagePath).subscribe({
          next: () => resolve(),
          error: reject
        });
      });
    }

    // Remove from delivery files
    const updatedFiles = delivery.files.filter(f => f.id !== deliveryFileId);
    const now = new Date();

    // Update status based on remaining files
    let status: DeliveryStatus = 'pending';
    if (updatedFiles.length > 0) {
      status = delivery.status === 'ready' ? 'ready' : 'partial';
    }

    const updatedDelivery: GalleryDelivery = {
      ...delivery,
      status,
      files: updatedFiles,
      updatedAt: now
    };

    await this.updateDeliveryAsync(galleryId, updatedDelivery);
  }

  /**
   * Check and update expired deliveries
   */
  checkDeliveryExpiration(galleryId: string): Observable<boolean> {
    return from(this.checkDeliveryExpirationAsync(galleryId));
  }

  private async checkDeliveryExpirationAsync(galleryId: string): Promise<boolean> {
    const docRef = doc(this.firestore, this.COLLECTION_NAME, galleryId);
    const docSnapshot = await getDoc(docRef);

    if (!docSnapshot.exists()) {
      return false;
    }

    const data = docSnapshot.data();
    const delivery = data['clientSelections']?.['delivery'] as GalleryDelivery | undefined;

    if (!delivery || delivery.status === 'expired') {
      return delivery?.status === 'expired';
    }

    const now = new Date();
    const expiresAt = delivery.downloadExpiresAt instanceof Timestamp
      ? delivery.downloadExpiresAt.toDate()
      : new Date(delivery.downloadExpiresAt);

    if (now > expiresAt) {
      // Mark as expired
      const updatedDelivery: GalleryDelivery = {
        ...delivery,
        status: 'expired',
        updatedAt: now
      };
      await this.updateDeliveryAsync(galleryId, updatedDelivery);
      return true;
    }

    return false;
  }

  /**
   * Validate delivery file
   */
  validateDeliveryFile(file: File): { valid: boolean; error?: string } {
    return this.storageService.validateDeliveryFile(file);
  }

  /**
   * Format file size for display
   */
  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  // ============================================================================
  // Private Helper Methods
  // ============================================================================

  private createDeliveryFile(
    uploadResult: StorageUploadResult,
    file: File,
    originalImageUrl: string
  ): DeliveryFile {
    return {
      id: this.generateFileId(),
      originalImageUrl,
      storagePath: uploadResult.path,
      downloadUrl: uploadResult.url,
      originalFilename: file.name,
      fileSize: file.size,
      mimeType: file.type,
      uploadedAt: new Date(),
      downloadCount: 0
    };
  }

  private generateFileId(): string {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 10);
    return `del_${timestamp}_${random}`;
  }

  private async updateDeliveryAsync(galleryId: string, delivery: GalleryDelivery): Promise<void> {
    const docRef = doc(this.firestore, this.COLLECTION_NAME, galleryId);

    // Convert dates to Firestore Timestamps
    const firestoreDelivery = this.convertDeliveryToFirestore(delivery);

    await updateDoc(docRef, {
      'clientSelections.delivery': firestoreDelivery
    });
  }

  /**
   * Safely convert any date-like value to a JavaScript Date
   * Handles: Date objects, Firestore Timestamps, date strings, numbers
   */
  private toDate(value: any): Date {
    if (!value) {
      return new Date();
    }
    if (value instanceof Date) {
      return value;
    }
    // Firestore Timestamp has a toDate() method
    if (value && typeof value.toDate === 'function') {
      return value.toDate();
    }
    // Try to parse as date string or number
    const parsed = new Date(value);
    if (isNaN(parsed.getTime())) {
      console.warn('Invalid date value, using current date:', value);
      return new Date();
    }
    return parsed;
  }

  private convertDeliveryToFirestore(delivery: GalleryDelivery): any {
    // Build object explicitly to avoid undefined values (Firestore doesn't accept undefined)
    const result: any = {
      status: delivery.status,
      totalDownloads: delivery.totalDownloads || 0,
      downloadExpiresAt: Timestamp.fromDate(this.toDate(delivery.downloadExpiresAt)),
      createdAt: Timestamp.fromDate(this.toDate(delivery.createdAt)),
      updatedAt: Timestamp.fromDate(this.toDate(delivery.updatedAt)),
      files: delivery.files.map(file => {
        const fileResult: any = {
          id: file.id,
          originalImageUrl: file.originalImageUrl,
          storagePath: file.storagePath,
          downloadUrl: file.downloadUrl,
          originalFilename: file.originalFilename,
          fileSize: file.fileSize,
          mimeType: file.mimeType,
          downloadCount: file.downloadCount || 0,
          uploadedAt: Timestamp.fromDate(this.toDate(file.uploadedAt))
        };
        // Only add firstDownloadedAt if it exists
        if (file.firstDownloadedAt) {
          fileResult.firstDownloadedAt = Timestamp.fromDate(this.toDate(file.firstDownloadedAt));
        }
        return fileResult;
      })
    };

    // Only add optional fields if they have values
    if (delivery.readyAt) {
      result.readyAt = Timestamp.fromDate(this.toDate(delivery.readyAt));
    }
    if (delivery.clientDownloadedAt) {
      result.clientDownloadedAt = Timestamp.fromDate(this.toDate(delivery.clientDownloadedAt));
    }
    if (delivery.message !== undefined && delivery.message !== null) {
      result.message = delivery.message;
    }

    return result;
  }

  private convertDeliveryFromFirestore(data: any): GalleryDelivery {
    return {
      status: data.status,
      files: (data.files || []).map((file: any) => ({
        ...file,
        uploadedAt: file.uploadedAt?.toDate?.() || new Date(file.uploadedAt),
        firstDownloadedAt: file.firstDownloadedAt?.toDate?.() ||
          (file.firstDownloadedAt ? new Date(file.firstDownloadedAt) : undefined)
      })),
      downloadExpiresAt: data.downloadExpiresAt?.toDate?.() || new Date(data.downloadExpiresAt),
      readyAt: data.readyAt?.toDate?.() || (data.readyAt ? new Date(data.readyAt) : undefined),
      clientDownloadedAt: data.clientDownloadedAt?.toDate?.() ||
        (data.clientDownloadedAt ? new Date(data.clientDownloadedAt) : undefined),
      totalDownloads: data.totalDownloads || 0,
      message: data.message,
      createdAt: data.createdAt?.toDate?.() || new Date(data.createdAt),
      updatedAt: data.updatedAt?.toDate?.() || new Date(data.updatedAt)
    };
  }
}
