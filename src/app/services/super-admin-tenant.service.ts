import { Injectable, inject } from '@angular/core';
import {
  Firestore,
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp
} from '@angular/fire/firestore';
import { Observable, from } from 'rxjs';
import { Tenant } from '../models/tenant.model';
import { PageLayoutService } from './page-layout.service';

/**
 * Super Admin service for managing tenant accounts
 * Only accessible to super admin users
 */
@Injectable({
  providedIn: 'root'
})
export class SuperAdminTenantService {
  private firestore = inject(Firestore);
  private pageLayoutService = inject(PageLayoutService);
  private readonly COLLECTION_NAME = 'tenants';

  /**
   * Get all tenants
   */
  getAllTenants(): Observable<Tenant[]> {
    return from(this.getAllTenantsAsync());
  }

  private async getAllTenantsAsync(): Promise<Tenant[]> {
    try {
      const tenantsRef = collection(this.firestore, this.COLLECTION_NAME);
      const q = query(tenantsRef, orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);

      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data()['createdAt']?.toDate() || new Date(),
        updatedAt: doc.data()['updatedAt']?.toDate() || new Date()
      } as Tenant));
    } catch (error) {
      console.error('Error getting all tenants:', error);
      throw error;
    }
  }

  /**
   * Get a specific tenant by ID
   */
  getTenantById(id: string): Observable<Tenant | null> {
    return from(this.getTenantByIdAsync(id));
  }

  private async getTenantByIdAsync(id: string): Promise<Tenant | null> {
    try {
      const docRef = doc(this.firestore, this.COLLECTION_NAME, id);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        return null;
      }

      return {
        id: docSnap.id,
        ...docSnap.data(),
        createdAt: docSnap.data()['createdAt']?.toDate() || new Date(),
        updatedAt: docSnap.data()['updatedAt']?.toDate() || new Date()
      } as Tenant;
    } catch (error) {
      console.error('Error getting tenant by ID:', error);
      throw error;
    }
  }

  /**
   * Create a new tenant
   */
  createTenant(data: Omit<Tenant, 'id' | 'createdAt' | 'updatedAt'>): Observable<string> {
    return from(this.createTenantAsync(data));
  }

  private async createTenantAsync(data: Omit<Tenant, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    try {
      // Check if slug is unique
      const slugExists = await this.checkSlugExists(data.slug);
      if (slugExists) {
        throw new Error(`Tenant slug "${data.slug}" already exists`);
      }

      // Check if domain is unique
      const domainExists = await this.checkDomainExists(data.domain);
      if (domainExists) {
        throw new Error(`Domain "${data.domain}" already in use`);
      }

      const tenantsRef = collection(this.firestore, this.COLLECTION_NAME);
      const docRef = await addDoc(tenantsRef, {
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      console.log('Tenant created successfully:', docRef.id);

      // Create default core pages for the new tenant
      try {
        await this.pageLayoutService.createDefaultCorePages(docRef.id);
        console.log('Default core pages created for tenant:', docRef.id);
      } catch (pageError) {
        console.error('Error creating default core pages:', pageError);
        // Don't fail the entire tenant creation if page creation fails
        // The pages can be created manually later if needed
      }

      // Create default theme with site title based on slug
      try {
        const siteTitle = this.formatSlugAsTitle(data.slug);
        const themeRef = doc(this.firestore, 'tenant-themes', docRef.id);
        await setDoc(themeRef, {
          tenantId: docRef.id,
          presetThemeId: 'midnight-purple', // Default theme
          colors: {},
          seo: {
            title: siteTitle,
            description: ''
          },
          createdAt: new Date(),
          updatedAt: new Date()
        });
        console.log('Default theme created for tenant:', docRef.id, 'with title:', siteTitle);
      } catch (themeError) {
        console.error('Error creating default theme:', themeError);
        // Don't fail tenant creation if theme creation fails
      }

      return docRef.id;
    } catch (error) {
      console.error('Error creating tenant:', error);
      throw error;
    }
  }

  /**
   * Update an existing tenant
   */
  updateTenant(id: string, updates: Partial<Tenant>): Observable<void> {
    return from(this.updateTenantAsync(id, updates));
  }

  private async updateTenantAsync(id: string, updates: Partial<Tenant>): Promise<void> {
    try {
      // Remove fields that shouldn't be updated
      const { id: _, createdAt, ...updateData } = updates;

      // If updating slug, check uniqueness
      if (updateData.slug) {
        const slugExists = await this.checkSlugExists(updateData.slug, id);
        if (slugExists) {
          throw new Error(`Tenant slug "${updateData.slug}" already exists`);
        }
      }

      // If updating domain, check uniqueness
      if (updateData.domain) {
        const domainExists = await this.checkDomainExists(updateData.domain, id);
        if (domainExists) {
          throw new Error(`Domain "${updateData.domain}" already in use`);
        }
      }

      const docRef = doc(this.firestore, this.COLLECTION_NAME, id);
      await updateDoc(docRef, {
        ...updateData,
        updatedAt: serverTimestamp()
      });

      console.log('Tenant updated successfully:', id);
    } catch (error) {
      console.error('Error updating tenant:', error);
      throw error;
    }
  }

  /**
   * Delete a tenant
   * WARNING: This does not delete tenant's data (galleries, images, etc.)
   */
  deleteTenant(id: string): Observable<void> {
    return from(this.deleteTenantAsync(id));
  }

  private async deleteTenantAsync(id: string): Promise<void> {
    try {
      const docRef = doc(this.firestore, this.COLLECTION_NAME, id);
      await deleteDoc(docRef);
      console.log('Tenant deleted successfully:', id);
    } catch (error) {
      console.error('Error deleting tenant:', error);
      throw error;
    }
  }

  /**
   * Get tenants by status
   */
  getTenantsByStatus(status: Tenant['status']): Observable<Tenant[]> {
    return from(this.getTenantsByStatusAsync(status));
  }

  private async getTenantsByStatusAsync(status: Tenant['status']): Promise<Tenant[]> {
    try {
      const tenantsRef = collection(this.firestore, this.COLLECTION_NAME);
      const q = query(
        tenantsRef,
        where('status', '==', status),
        orderBy('createdAt', 'desc')
      );
      const snapshot = await getDocs(q);

      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data()['createdAt']?.toDate() || new Date(),
        updatedAt: doc.data()['updatedAt']?.toDate() || new Date()
      } as Tenant));
    } catch (error) {
      console.error('Error getting tenants by status:', error);
      throw error;
    }
  }

  /**
   * Add an admin email to a tenant
   */
  addAdminEmail(tenantId: string, email: string): Observable<void> {
    return from(this.addAdminEmailAsync(tenantId, email));
  }

  private async addAdminEmailAsync(tenantId: string, email: string): Promise<void> {
    try {
      const tenant = await this.getTenantByIdAsync(tenantId);
      if (!tenant) {
        throw new Error('Tenant not found');
      }

      const normalizedEmail = email.toLowerCase();
      if (tenant.adminEmails.includes(normalizedEmail)) {
        throw new Error('Email already in admin list');
      }

      const updatedEmails = [...tenant.adminEmails, normalizedEmail];
      await this.updateTenantAsync(tenantId, { adminEmails: updatedEmails } as Partial<Tenant>);
    } catch (error) {
      console.error('Error adding admin email:', error);
      throw error;
    }
  }

  /**
   * Remove an admin email from a tenant
   */
  removeAdminEmail(tenantId: string, email: string): Observable<void> {
    return from(this.removeAdminEmailAsync(tenantId, email));
  }

  private async removeAdminEmailAsync(tenantId: string, email: string): Promise<void> {
    try {
      const tenant = await this.getTenantByIdAsync(tenantId);
      if (!tenant) {
        throw new Error('Tenant not found');
      }

      const normalizedEmail = email.toLowerCase();
      const updatedEmails = tenant.adminEmails.filter(e => e !== normalizedEmail);

      if (updatedEmails.length === tenant.adminEmails.length) {
        throw new Error('Email not found in admin list');
      }

      if (updatedEmails.length === 0) {
        throw new Error('Cannot remove last admin email');
      }

      await this.updateTenantAsync(tenantId, { adminEmails: updatedEmails } as Partial<Tenant>);
    } catch (error) {
      console.error('Error removing admin email:', error);
      throw error;
    }
  }

  // ============================================================================
  // Private Helper Methods
  // ============================================================================

  /**
   * Check if a slug already exists
   */
  private async checkSlugExists(slug: string, excludeId?: string): Promise<boolean> {
    const tenantsRef = collection(this.firestore, this.COLLECTION_NAME);
    const q = query(tenantsRef, where('slug', '==', slug));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      return false;
    }

    // If excludeId is provided, check if the found tenant is not the one being updated
    if (excludeId) {
      return snapshot.docs.some(doc => doc.id !== excludeId);
    }

    return true;
  }

  /**
   * Check if a domain already exists
   */
  private async checkDomainExists(domain: string, excludeId?: string): Promise<boolean> {
    const tenantsRef = collection(this.firestore, this.COLLECTION_NAME);
    const q = query(tenantsRef, where('domain', '==', domain));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      return false;
    }

    // If excludeId is provided, check if the found tenant is not the one being updated
    if (excludeId) {
      return snapshot.docs.some(doc => doc.id !== excludeId);
    }

    return true;
  }

  /**
   * Format a slug as a title (e.g., "john-doe-photography" -> "John Doe Photography")
   */
  private formatSlugAsTitle(slug: string): string {
    return slug
      .split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }
}
