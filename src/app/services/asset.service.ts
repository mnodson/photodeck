import { Injectable, inject } from '@angular/core';
import { Firestore, collection, addDoc, updateDoc, deleteDoc, doc, getDocs, query, orderBy, Timestamp } from '@angular/fire/firestore';
import { Storage, ref, uploadBytes, getDownloadURL, deleteObject } from '@angular/fire/storage';
import { Observable, from, map } from 'rxjs';
import { Asset, getAssetTypeFromMimeType } from '../models/asset.model';

@Injectable({
  providedIn: 'root'
})
export class AssetService {
  private firestore = inject(Firestore);
  private storage = inject(Storage);

  /**
   * Get all assets
   */
  getAssets(): Observable<Asset[]> {
    const assetsCol = collection(this.firestore, 'assets');
    const q = query(assetsCol, orderBy('uploadedAt', 'desc'));

    return from(getDocs(q)).pipe(
      map(snapshot =>
        snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          uploadedAt: (doc.data()['uploadedAt'] as Timestamp).toDate()
        } as Asset))
      )
    );
  }

  /**
   * Upload a new asset
   */
  async uploadAsset(file: File, userId: string, tags?: string[], description?: string): Promise<Asset> {
    try {
      // Generate unique filename
      const timestamp = Date.now();
      const fileName = `${timestamp}_${file.name}`;
      const storagePath = `assets/${fileName}`;

      // Upload to Firebase Storage
      const storageRef = ref(this.storage, storagePath);
      const uploadResult = await uploadBytes(storageRef, file);
      const url = await getDownloadURL(uploadResult.ref);

      // Get image dimensions if it's an image
      let width: number | undefined;
      let height: number | undefined;

      if (file.type.startsWith('image/')) {
        const dimensions = await this.getImageDimensions(file);
        width = dimensions.width;
        height = dimensions.height;
      }

      // Create asset metadata
      const assetData = {
        name: file.name,
        type: getAssetTypeFromMimeType(file.type),
        url,
        size: file.size,
        mimeType: file.type,
        width,
        height,
        uploadedAt: Timestamp.now(),
        uploadedBy: userId,
        tags: tags || [],
        description: description || ''
      };

      // Save to Firestore
      const assetsCol = collection(this.firestore, 'assets');
      const docRef = await addDoc(assetsCol, assetData);

      return {
        id: docRef.id,
        ...assetData,
        uploadedAt: new Date()
      } as Asset;
    } catch (error) {
      console.error('Error uploading asset:', error);
      throw error;
    }
  }

  /**
   * Update asset metadata
   */
  async updateAsset(assetId: string, updates: Partial<Asset>): Promise<void> {
    const assetDoc = doc(this.firestore, 'assets', assetId);
    await updateDoc(assetDoc, updates);
  }

  /**
   * Delete an asset
   */
  async deleteAsset(asset: Asset): Promise<void> {
    try {
      // Delete from Storage
      const storageRef = ref(this.storage, asset.url);
      await deleteObject(storageRef);

      // Delete from Firestore
      const assetDoc = doc(this.firestore, 'assets', asset.id);
      await deleteDoc(assetDoc);
    } catch (error) {
      console.error('Error deleting asset:', error);
      throw error;
    }
  }

  /**
   * Get image dimensions from file
   */
  private getImageDimensions(file: File): Promise<{ width: number; height: number }> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);

      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve({ width: img.width, height: img.height });
      };

      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Failed to load image'));
      };

      img.src = url;
    });
  }
}
