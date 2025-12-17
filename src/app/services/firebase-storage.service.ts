import { Injectable, inject } from '@angular/core';
import { Storage, ref, uploadBytes, getDownloadURL, deleteObject, listAll } from '@angular/fire/storage';
import { Observable, from, forkJoin } from 'rxjs';
import { map, switchMap } from 'rxjs/operators';

export interface StorageUploadResult {
  filename: string;
  path: string;
  url: string;
  fullPath: string;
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

    const uploads = files.map((file, index) => {
      const filename = this.generateUniqueFilename(file, index);
      const filePath = `${basePath}/${filename}`;
      const storageRef = ref(this.storage, filePath);

      return from(uploadBytes(storageRef, file)).pipe(
        switchMap(() => from(getDownloadURL(storageRef))),
        map(url => ({
          filename,
          path: filePath,
          url,
          fullPath: storageRef.fullPath
        }))
      );
    });

    return forkJoin(uploads);
  }

  /**
   * Upload portfolio images
   * @param files - Array of File objects
   * @param tenantId - Tenant ID
   * @param category - Portfolio category (e.g., 'weddings', 'portraits')
   * @returns Observable of upload results
   */
  uploadPortfolioImages(
    files: File[],
    tenantId: string,
    category: string
  ): Observable<StorageUploadResult[]> {
    const basePath = `tenants/${tenantId}/portfolio/${category}`;

    const uploads = files.map((file, index) => {
      const filename = this.generateUniqueFilename(file, index);
      const filePath = `${basePath}/${filename}`;
      const storageRef = ref(this.storage, filePath);

      return from(uploadBytes(storageRef, file)).pipe(
        switchMap(() => from(getDownloadURL(storageRef))),
        map(url => ({
          filename,
          path: filePath,
          url,
          fullPath: storageRef.fullPath
        }))
      );
    });

    return forkJoin(uploads);
  }

  /**
   * Upload a single image
   * @param file - File to upload
   * @param path - Custom path in storage
   * @returns Observable of upload result
   */
  uploadImage(file: File, path: string): Observable<StorageUploadResult> {
    const storageRef = ref(this.storage, path);

    return from(uploadBytes(storageRef, file)).pipe(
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
      switchMap(result => {
        if (result.items.length === 0) {
          return from(Promise.resolve());
        }

        const deletions = result.items.map(item =>
          from(deleteObject(item))
        );

        return forkJoin(deletions).pipe(map(() => void 0));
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
}
