import { Injectable, inject } from '@angular/core';
import {
  Firestore,
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp
} from '@angular/fire/firestore';
import { Storage, ref, uploadBytes, getDownloadURL, deleteObject } from '@angular/fire/storage';
import { Observable, from } from 'rxjs';
import { TenantTheme } from '../models/tenant.model';

/**
 * Super Admin service for managing tenant themes
 * Handles logo uploads, color customization, fonts, and custom CSS
 */
@Injectable({
  providedIn: 'root'
})
export class SuperAdminThemeService {
  private firestore = inject(Firestore);
  private storage = inject(Storage);
  private readonly COLLECTION_NAME = 'tenant-themes';

  /**
   * Get theme for a specific tenant
   */
  getThemeByTenantId(tenantId: string): Observable<TenantTheme | null> {
    return from(this.getThemeByTenantIdAsync(tenantId));
  }

  private async getThemeByTenantIdAsync(tenantId: string): Promise<TenantTheme | null> {
    try {
      const docRef = doc(this.firestore, this.COLLECTION_NAME, tenantId);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        return null;
      }

      return {
        id: docSnap.id,
        ...docSnap.data(),
        createdAt: docSnap.data()['createdAt']?.toDate() || new Date(),
        updatedAt: docSnap.data()['updatedAt']?.toDate() || new Date()
      } as TenantTheme;
    } catch (error) {
      console.error('Error getting theme:', error);
      throw error;
    }
  }

  /**
   * Create or update theme for a tenant
   */
  saveTheme(tenantId: string, theme: Partial<TenantTheme>): Observable<void> {
    return from(this.saveThemeAsync(tenantId, theme));
  }

  private async saveThemeAsync(tenantId: string, theme: Partial<TenantTheme>): Promise<void> {
    try {
      const themeRef = doc(this.firestore, this.COLLECTION_NAME, tenantId);
      const themeDoc = await getDoc(themeRef);

      const themeData = {
        ...theme,
        tenantId,
        updatedAt: serverTimestamp()
      };

      if (themeDoc.exists()) {
        // Update existing theme
        await updateDoc(themeRef, themeData);
        console.log('Theme updated successfully for tenant:', tenantId);
      } else {
        // Create new theme
        await setDoc(themeRef, {
          ...themeData,
          createdAt: serverTimestamp()
        });
        console.log('Theme created successfully for tenant:', tenantId);
      }
    } catch (error) {
      console.error('Error saving theme:', error);
      throw error;
    }
  }

  /**
   * Update theme colors
   */
  updateColors(tenantId: string, colors: TenantTheme['colors']): Observable<void> {
    return from(this.updateColorsAsync(tenantId, colors));
  }

  private async updateColorsAsync(tenantId: string, colors: TenantTheme['colors']): Promise<void> {
    try {
      const themeRef = doc(this.firestore, this.COLLECTION_NAME, tenantId);
      await updateDoc(themeRef, {
        colors,
        updatedAt: serverTimestamp()
      });
      console.log('Theme colors updated for tenant:', tenantId);
    } catch (error) {
      console.error('Error updating theme colors:', error);
      throw error;
    }
  }

  /**
   * Update theme fonts
   */
  updateFonts(tenantId: string, fonts: TenantTheme['fonts']): Observable<void> {
    return from(this.updateFontsAsync(tenantId, fonts));
  }

  private async updateFontsAsync(tenantId: string, fonts: TenantTheme['fonts']): Promise<void> {
    try {
      const themeRef = doc(this.firestore, this.COLLECTION_NAME, tenantId);
      await updateDoc(themeRef, {
        fonts,
        updatedAt: serverTimestamp()
      });
      console.log('Theme fonts updated for tenant:', tenantId);
    } catch (error) {
      console.error('Error updating theme fonts:', error);
      throw error;
    }
  }

  /**
   * Update custom CSS
   */
  updateCustomCss(tenantId: string, customCss: string): Observable<void> {
    return from(this.updateCustomCssAsync(tenantId, customCss));
  }

  private async updateCustomCssAsync(tenantId: string, customCss: string): Promise<void> {
    try {
      const themeRef = doc(this.firestore, this.COLLECTION_NAME, tenantId);
      await updateDoc(themeRef, {
        customCss,
        updatedAt: serverTimestamp()
      });
      console.log('Custom CSS updated for tenant:', tenantId);
    } catch (error) {
      console.error('Error updating custom CSS:', error);
      throw error;
    }
  }

  /**
   * Update SEO settings
   */
  updateSeo(tenantId: string, seo: TenantTheme['seo']): Observable<void> {
    return from(this.updateSeoAsync(tenantId, seo));
  }

  private async updateSeoAsync(tenantId: string, seo: TenantTheme['seo']): Promise<void> {
    try {
      const themeRef = doc(this.firestore, this.COLLECTION_NAME, tenantId);
      await updateDoc(themeRef, {
        seo,
        updatedAt: serverTimestamp()
      });
      console.log('SEO settings updated for tenant:', tenantId);
    } catch (error) {
      console.error('Error updating SEO settings:', error);
      throw error;
    }
  }

  /**
   * Upload logo image
   */
  uploadLogo(file: File, tenantId: string, isDark = false): Observable<string> {
    return from(this.uploadLogoAsync(file, tenantId, isDark));
  }

  private async uploadLogoAsync(file: File, tenantId: string, isDark = false): Promise<string> {
    try {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        throw new Error('File must be an image');
      }

      // Validate file size (max 2MB)
      if (file.size > 2 * 1024 * 1024) {
        throw new Error('File size must be less than 2MB');
      }

      const fileName = `${isDark ? 'logo-dark' : 'logo'}-${Date.now()}.${file.name.split('.').pop()}`;
      const storageRef = ref(this.storage, `tenants/${tenantId}/branding/${fileName}`);

      // Upload file
      await uploadBytes(storageRef, file);

      // Get download URL
      const downloadUrl = await getDownloadURL(storageRef);

      // Update theme with logo URL
      const themeRef = doc(this.firestore, this.COLLECTION_NAME, tenantId);
      const themeDoc = await getDoc(themeRef);

      const logoUpdate: any = {};

      if (isDark) {
        logoUpdate['logo.darkUrl'] = downloadUrl;
      } else {
        logoUpdate['logo.url'] = downloadUrl;
      }

      if (themeDoc.exists()) {
        await updateDoc(themeRef, {
          ...logoUpdate,
          updatedAt: serverTimestamp()
        });
      } else {
        await setDoc(themeRef, {
          tenantId,
          logo: isDark ? { darkUrl: downloadUrl } : { url: downloadUrl },
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }

      console.log(`Logo uploaded successfully for tenant ${tenantId}:`, downloadUrl);
      return downloadUrl;
    } catch (error) {
      console.error('Error uploading logo:', error);
      throw error;
    }
  }

  /**
   * Upload favicon
   */
  uploadFavicon(file: File, tenantId: string): Observable<string> {
    return from(this.uploadFaviconAsync(file, tenantId));
  }

  private async uploadFaviconAsync(file: File, tenantId: string): Promise<string> {
    try {
      // Validate file type
      const validTypes = ['image/x-icon', 'image/png', 'image/svg+xml'];
      if (!validTypes.includes(file.type)) {
        throw new Error('Favicon must be .ico, .png, or .svg');
      }

      // Validate file size (max 100KB)
      if (file.size > 100 * 1024) {
        throw new Error('Favicon size must be less than 100KB');
      }

      const fileName = `favicon-${Date.now()}.${file.name.split('.').pop()}`;
      const storageRef = ref(this.storage, `tenants/${tenantId}/branding/${fileName}`);

      // Upload file
      await uploadBytes(storageRef, file);

      // Get download URL
      const downloadUrl = await getDownloadURL(storageRef);

      // Update theme with favicon URL
      const themeRef = doc(this.firestore, this.COLLECTION_NAME, tenantId);
      const themeDoc = await getDoc(themeRef);

      const faviconData = {
        url: downloadUrl,
        type: file.type
      };

      if (themeDoc.exists()) {
        await updateDoc(themeRef, {
          favicon: faviconData,
          updatedAt: serverTimestamp()
        });
      } else {
        await setDoc(themeRef, {
          tenantId,
          favicon: faviconData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }

      console.log(`Favicon uploaded successfully for tenant ${tenantId}:`, downloadUrl);
      return downloadUrl;
    } catch (error) {
      console.error('Error uploading favicon:', error);
      throw error;
    }
  }

  /**
   * Delete logo
   */
  deleteLogo(tenantId: string, isDark = false): Observable<void> {
    return from(this.deleteLogoAsync(tenantId, isDark));
  }

  private async deleteLogoAsync(tenantId: string, isDark = false): Promise<void> {
    try {
      const themeRef = doc(this.firestore, this.COLLECTION_NAME, tenantId);
      const themeDoc = await getDoc(themeRef);

      if (!themeDoc.exists()) {
        throw new Error('Theme not found');
      }

      const theme = themeDoc.data() as TenantTheme;
      const logoUrl = isDark ? theme.logo?.darkUrl : theme.logo?.url;

      if (logoUrl) {
        // Delete from storage
        try {
          const storageRef = ref(this.storage, logoUrl);
          await deleteObject(storageRef);
        } catch (storageError) {
          console.warn('Error deleting logo from storage:', storageError);
        }

        // Update theme
        const logoUpdate: any = {};
        if (isDark) {
          logoUpdate['logo.darkUrl'] = null;
        } else {
          logoUpdate['logo.url'] = null;
        }

        await updateDoc(themeRef, {
          ...logoUpdate,
          updatedAt: serverTimestamp()
        });
      }

      console.log(`Logo deleted for tenant ${tenantId}`);
    } catch (error) {
      console.error('Error deleting logo:', error);
      throw error;
    }
  }

  /**
   * Delete entire theme
   */
  deleteTheme(tenantId: string): Observable<void> {
    return from(this.deleteThemeAsync(tenantId));
  }

  private async deleteThemeAsync(tenantId: string): Promise<void> {
    try {
      const docRef = doc(this.firestore, this.COLLECTION_NAME, tenantId);
      await deleteDoc(docRef);
      console.log('Theme deleted successfully for tenant:', tenantId);
    } catch (error) {
      console.error('Error deleting theme:', error);
      throw error;
    }
  }

  /**
   * Reset theme to default
   */
  resetToDefault(tenantId: string): Observable<void> {
    return from(this.resetToDefaultAsync(tenantId));
  }

  private async resetToDefaultAsync(tenantId: string): Promise<void> {
    try {
      const defaultTheme: Partial<TenantTheme> = {
        tenantId,
        colors: {
          primaryPurple: '#c084fc',
          secondaryPurple: '#8b5cf6',
          lightPurple: '#e9d5ff',
          mutedPurple: '#a78bfa',
          darkBg: '#0f0818',
          darkSurface: '#1a0f2e',
          darkSurfaceAlt: '#251640',
          textLight: '#e0e0e0',
          textMuted: '#a0a0a0'
        }
      };

      await this.saveThemeAsync(tenantId, defaultTheme);
      console.log('Theme reset to default for tenant:', tenantId);
    } catch (error) {
      console.error('Error resetting theme:', error);
      throw error;
    }
  }
}
