import { Injectable, inject } from '@angular/core';
import { Storage, ref, uploadBytes, getDownloadURL, deleteObject, listAll, getMetadata } from '@angular/fire/storage';
import { Observable, from, forkJoin } from 'rxjs';
import { map, switchMap, tap } from 'rxjs/operators';
import { TenantUsageService } from './tenant-usage.service';

export interface StorageUploadResult {
  filename: string;
  path: string;
  url: string;
  fullPath: string;
  thumbnailUrl?: string;
  thumbnailPath?: string;
}

/**
 * Service for uploading images to Firebase Storage
 * Organizes files by tenant for proper data isolation
 * Path structure: tenants/{tenantId}/galleries/{galleryId}/images/{filename}
 */
@Injectable({
  providedIn: 'root'
})
export class FirebaseStorageService {
  private storage = inject(Storage);
  private usageService = inject(TenantUsageService);

  /**
   * Upload multiple images to a gallery
   * @param files - Array of File objects to upload
   * @param tenantId - Tenant ID for isolation
   * @param galleryId - Gallery ID for organization
   * @returns Observable of upload results
   */
  uploadGalleryImages(
    files: File[],
    tenantId: string,
    galleryId: string
  ): Observable<StorageUploadResult[]> {
    const basePath = `tenants/${tenantId}/galleries/${galleryId}/images`;
    const totalBytes = files.reduce((sum, f) => sum + f.size, 0);

    const uploads = files.map((file, index) => {
      const filename = this.generateUniqueFilename(file, index);
      const filePath = `${basePath}/${filename}`;
      const storageRef = ref(this.storage, filePath);

      return from(uploadBytes(storageRef, file, { contentType: file.type })).pipe(
        switchMap(() => from(getDownloadURL(storageRef))),
        map(url => ({
          filename,
          path: filePath,
          url,
          fullPath: storageRef.fullPath
        }))
      );
    });

    return forkJoin(uploads).pipe(
      tap(() => {
        // Update storage usage after successful upload
        this.usageService.incrementStorage(tenantId, totalBytes).catch(err => {
          console.error('Failed to update storage usage:', err);
        });
      })
    );
  }

  /**
   * Upload portfolio images with thumbnails
   * @param files - Array of File objects
   * @param tenantId - Tenant ID
   * @param category - Portfolio category (e.g., 'weddings', 'portraits')
   * @returns Observable of upload results including thumbnail URLs
   */
  uploadPortfolioImages(
    files: File[],
    tenantId: string,
    category: string
  ): Observable<StorageUploadResult[]> {
    const basePath = `tenants/${tenantId}/portfolio/${category}`;

    // Process each file: generate thumbnail + upload both
    const uploadPromises = files.map(async (file, index) => {
      const filename = this.generateUniqueFilename(file, index);
      const filePath = `${basePath}/${filename}`;
      const thumbnailFilename = `thumb_${filename}`;
      const thumbnailPath = `${basePath}/thumbnails/${thumbnailFilename}`;

      // Generate thumbnail (400px max dimension)
      const thumbnailBlob = await this.generateThumbnail(file, 400);

      // Upload original
      const storageRef = ref(this.storage, filePath);
      await uploadBytes(storageRef, file, { contentType: file.type });
      const url = await getDownloadURL(storageRef);

      // Upload thumbnail
      const thumbnailRef = ref(this.storage, thumbnailPath);
      await uploadBytes(thumbnailRef, thumbnailBlob, { contentType: 'image/jpeg' });
      const thumbnailUrl = await getDownloadURL(thumbnailRef);

      return {
        filename,
        path: filePath,
        url,
        fullPath: storageRef.fullPath,
        thumbnailUrl,
        thumbnailPath
      };
    });

    return from(Promise.all(uploadPromises)).pipe(
      tap((results) => {
        // Calculate total bytes including thumbnails
        const totalBytes = files.reduce((sum, f) => sum + f.size, 0);
        // Estimate thumbnail size as ~5% of original
        const estimatedThumbnailBytes = Math.round(totalBytes * 0.05);
        this.usageService.incrementStorage(tenantId, totalBytes + estimatedThumbnailBytes).catch(err => {
          console.error('Failed to update storage usage:', err);
        });
      })
    );
  }

  /**
   * Generate a thumbnail from an image file
   * @param file - Original image file
   * @param maxSize - Maximum width/height in pixels
   * @returns Promise of thumbnail as Blob
   */
  private generateThumbnail(file: File, maxSize: number): Promise<Blob> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      img.onload = () => {
        URL.revokeObjectURL(img.src);

        // Calculate new dimensions maintaining aspect ratio
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxSize) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          }
        } else {
          if (height > maxSize) {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }

        canvas.width = width;
        canvas.height = height;

        if (!ctx) {
          reject(new Error('Could not get canvas context'));
          return;
        }

        // Draw and compress
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(blob);
            } else {
              reject(new Error('Failed to create thumbnail blob'));
            }
          },
          'image/jpeg',
          0.8 // 80% quality
        );
      };

      img.onerror = () => {
        URL.revokeObjectURL(img.src);
        reject(new Error('Failed to load image'));
      };

      img.src = URL.createObjectURL(file);
    });
  }

  /**
   * Upload a single image
   * @param file - File to upload
   * @param path - Custom path in storage
   * @returns Observable of upload result
   */
  uploadImage(file: File, path: string): Observable<StorageUploadResult> {
    const storageRef = ref(this.storage, path);

    return from(uploadBytes(storageRef, file, { contentType: file.type })).pipe(
      switchMap(() => from(getDownloadURL(storageRef))),
      map(url => ({
        filename: file.name,
        path,
        url,
        fullPath: storageRef.fullPath
      }))
    );
  }

  /**
   * Delete an image
   * @param path - Full path to the file
   * @returns Observable that completes when deleted
   */
  deleteImage(path: string): Observable<void> {
    const storageRef = ref(this.storage, path);
    return from(deleteObject(storageRef));
  }

  /**
   * Delete all images in a gallery
   * @param tenantId - Tenant ID
   * @param galleryId - Gallery ID
   * @returns Observable that completes when all deleted
   */
  deleteGallery(tenantId: string, galleryId: string): Observable<void> {
    const basePath = `tenants/${tenantId}/galleries/${galleryId}/images`;
    const storageRef = ref(this.storage, basePath);

    return from(listAll(storageRef)).pipe(
      switchMap(async result => {
        if (result.items.length === 0) {
          return;
        }

        // Calculate total size before deletion for usage tracking
        let totalSize = 0;
        for (const item of result.items) {
          try {
            const metadata = await getMetadata(item);
            totalSize += metadata.size || 0;
          } catch {
            // Ignore metadata errors, continue with deletion
          }
        }

        // Delete all files
        await Promise.all(result.items.map(item => deleteObject(item)));

        // Update storage usage after successful deletion
        if (totalSize > 0) {
          this.usageService.decrementStorage(tenantId, totalSize).catch(err => {
            console.error('Failed to update storage usage after deletion:', err);
          });
        }
      })
    );
  }

  /**
   * Delete all tenant data (for tenant deletion)
   * @param tenantId - Tenant ID
   * @returns Observable that completes when all deleted
   */
  deleteTenantData(tenantId: string): Observable<void> {
    const basePath = `tenants/${tenantId}`;
    const storageRef = ref(this.storage, basePath);

    return from(this.deleteAllInPath(storageRef));
  }

  /**
   * Recursively delete all files and folders in a path
   */
  private async deleteAllInPath(pathRef: any): Promise<void> {
    try {
      const result = await listAll(pathRef);

      // Delete all files
      const fileDeletePromises = result.items.map(item => deleteObject(item));
      await Promise.all(fileDeletePromises);

      // Recursively delete subfolders
      const folderDeletePromises = result.prefixes.map(prefix =>
        this.deleteAllInPath(prefix)
      );
      await Promise.all(folderDeletePromises);

      console.log('Successfully deleted all files in path:', pathRef.fullPath);
    } catch (error) {
      console.error('Error deleting files in path:', pathRef.fullPath, error);
      throw error;
    }
  }

  /**
   * Generate unique filename with timestamp and random component
   */
  private generateUniqueFilename(file: File, index: number): string {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8);
    const extension = file.name.split('.').pop() || 'jpg';
    const baseName = file.name
      .replace(/\.[^/.]+$/, '')
      .replace(/[^a-z0-9]/gi, '-')
      .toLowerCase()
      .substring(0, 20); // Limit base name length

    return `${baseName}-${timestamp}-${index}-${random}.${extension}`;
  }

  /**
   * Get storage URL for a path (if you already know the path)
   * Useful for migrating from relative paths to full URLs
   */
  getDownloadUrl(path: string): Observable<string> {
    const storageRef = ref(this.storage, path);
    return from(getDownloadURL(storageRef));
  }

  /**
   * Validate image file
   */
  validateImageFile(file: File): { valid: boolean; error?: string } {
    // Check file type
    if (!file.type.startsWith('image/')) {
      return { valid: false, error: 'File must be an image' };
    }

    // Check file size (max 10MB)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      return { valid: false, error: 'File size must be less than 10MB' };
    }

    // Check file extension
    const validExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'heic'];
    const extension = file.name.split('.').pop()?.toLowerCase();
    if (!extension || !validExtensions.includes(extension)) {
      return { valid: false, error: `File must be one of: ${validExtensions.join(', ')}` };
    }

    return { valid: true };
  }

  // ============================================================================
  // Delivery File Methods - Full-size originals for client downloads (50MB limit)
  // ============================================================================

  /**
   * Upload delivery files (full-size originals) for a gallery
   * @param files - Array of File objects to upload
   * @param tenantId - Tenant ID for isolation
   * @param galleryId - Gallery ID for organization
   * @returns Observable of upload results
   */
  uploadDeliveryFiles(
    files: File[],
    tenantId: string,
    galleryId: string
  ): Observable<StorageUploadResult[]> {
    const basePath = `tenants/${tenantId}/galleries/${galleryId}/deliveries`;
    const totalBytes = files.reduce((sum, f) => sum + f.size, 0);

    const uploads = files.map((file, index) => {
      const filename = this.generateDeliveryFilename(file, index);
      const filePath = `${basePath}/${filename}`;
      const storageRef = ref(this.storage, filePath);

      return from(uploadBytes(storageRef, file, { contentType: file.type })).pipe(
        switchMap(() => from(getDownloadURL(storageRef))),
        map(url => ({
          filename,
          path: filePath,
          url,
          fullPath: storageRef.fullPath
        }))
      );
    });

    return forkJoin(uploads).pipe(
      tap(() => {
        // Update storage usage after successful upload
        this.usageService.incrementStorage(tenantId, totalBytes).catch(err => {
          console.error('Failed to update storage usage:', err);
        });
      })
    );
  }

  /**
   * Upload a single delivery file
   * @param file - File to upload
   * @param tenantId - Tenant ID
   * @param galleryId - Gallery ID
   * @returns Observable of upload result
   */
  uploadDeliveryFile(
    file: File,
    tenantId: string,
    galleryId: string
  ): Observable<StorageUploadResult> {
    const basePath = `tenants/${tenantId}/galleries/${galleryId}/deliveries`;
    const filename = this.generateDeliveryFilename(file, 0);
    const filePath = `${basePath}/${filename}`;
    const storageRef = ref(this.storage, filePath);

    return from(uploadBytes(storageRef, file, { contentType: file.type })).pipe(
      switchMap(() => from(getDownloadURL(storageRef))),
      map(url => ({
        filename,
        path: filePath,
        url,
        fullPath: storageRef.fullPath
      })),
      tap(() => {
        this.usageService.incrementStorage(tenantId, file.size).catch(err => {
          console.error('Failed to update storage usage:', err);
        });
      })
    );
  }

  /**
   * Delete all delivery files for a gallery
   * @param tenantId - Tenant ID
   * @param galleryId - Gallery ID
   * @returns Observable that completes when all deleted
   */
  deleteDeliveryFiles(tenantId: string, galleryId: string): Observable<void> {
    const basePath = `tenants/${tenantId}/galleries/${galleryId}/deliveries`;
    const storageRef = ref(this.storage, basePath);

    return from(listAll(storageRef)).pipe(
      switchMap(async result => {
        if (result.items.length === 0) {
          return;
        }

        // Calculate total size before deletion for usage tracking
        let totalSize = 0;
        for (const item of result.items) {
          try {
            const metadata = await getMetadata(item);
            totalSize += metadata.size || 0;
          } catch {
            // Ignore metadata errors, continue with deletion
          }
        }

        // Delete all files
        await Promise.all(result.items.map(item => deleteObject(item)));

        // Update storage usage after successful deletion
        if (totalSize > 0) {
          this.usageService.decrementStorage(tenantId, totalSize).catch(err => {
            console.error('Failed to update storage usage after delivery deletion:', err);
          });
        }
      })
    );
  }

  /**
   * Validate delivery file (50MB limit)
   */
  validateDeliveryFile(file: File): { valid: boolean; error?: string } {
    // Check file type
    if (!file.type.startsWith('image/')) {
      return { valid: false, error: 'File must be an image' };
    }

    // Check file size (max 50MB for delivery files)
    const maxSize = 50 * 1024 * 1024; // 50MB
    if (file.size > maxSize) {
      return { valid: false, error: 'File size must be less than 50MB' };
    }

    // Check file extension
    const validExtensions = ['jpg', 'jpeg', 'png', 'tiff', 'tif', 'webp', 'heic', 'heif'];
    const extension = file.name.split('.').pop()?.toLowerCase();
    if (!extension || !validExtensions.includes(extension)) {
      return { valid: false, error: `File must be one of: ${validExtensions.join(', ')}` };
    }

    return { valid: true };
  }

  /**
   * Generate unique filename for delivery files
   */
  private generateDeliveryFilename(file: File, index: number): string {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8);
    const extension = file.name.split('.').pop() || 'jpg';
    const baseName = file.name
      .replace(/\.[^/.]+$/, '')
      .replace(/[^a-z0-9]/gi, '-')
      .toLowerCase()
      .substring(0, 30); // Slightly longer base name for delivery files

    return `${baseName}-delivery-${timestamp}-${index}-${random}.${extension}`;
  }
}
