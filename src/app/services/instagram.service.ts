import { Injectable, inject, signal, computed } from '@angular/core';
import { Functions, httpsCallable } from '@angular/fire/functions';
import { Firestore, collection, doc, addDoc, updateDoc, deleteDoc, getDocs, query, where, orderBy, serverTimestamp } from '@angular/fire/firestore';
import { Storage, ref, uploadString, getDownloadURL } from '@angular/fire/storage';
import { TenantService } from './tenant.service';
import { TIER_FEATURES } from '../models/tenant.model';
import { InstagramConnection, InstagramPost, HashtagGroup, ImageFilterSettings, FilterPreset } from '../models/instagram.model';

/**
 * Instagram integration service
 * Handles OAuth, posting, and stats via Firebase Cloud Functions
 */
/**
 * Default filter settings
 */
export const DEFAULT_FILTER_SETTINGS: ImageFilterSettings = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  warmth: 0,
  fade: 0,
  vignette: 0,
};

/**
 * Predefined Instagram-like filter presets
 */
export const FILTER_PRESETS: FilterPreset[] = [
  { name: 'Normal', settings: { ...DEFAULT_FILTER_SETTINGS } },
  { name: 'Clarendon', settings: { brightness: 110, contrast: 120, saturation: 125, warmth: 0, fade: 0, vignette: 15 } },
  { name: 'Gingham', settings: { brightness: 105, contrast: 90, saturation: 85, warmth: -10, fade: 20, vignette: 0 } },
  { name: 'Moon', settings: { brightness: 110, contrast: 110, saturation: 0, warmth: 0, fade: 15, vignette: 20 } },
  { name: 'Lark', settings: { brightness: 115, contrast: 95, saturation: 90, warmth: 10, fade: 5, vignette: 0 } },
  { name: 'Reyes', settings: { brightness: 115, contrast: 85, saturation: 75, warmth: 15, fade: 25, vignette: 0 } },
  { name: 'Juno', settings: { brightness: 105, contrast: 115, saturation: 130, warmth: 5, fade: 0, vignette: 10 } },
  { name: 'Slumber', settings: { brightness: 100, contrast: 90, saturation: 85, warmth: -5, fade: 20, vignette: 25 } },
  { name: 'Crema', settings: { brightness: 105, contrast: 95, saturation: 90, warmth: 10, fade: 15, vignette: 0 } },
  { name: 'Ludwig', settings: { brightness: 100, contrast: 105, saturation: 95, warmth: -5, fade: 10, vignette: 20 } },
  { name: 'Aden', settings: { brightness: 115, contrast: 85, saturation: 80, warmth: 15, fade: 20, vignette: 0 } },
  { name: 'Perpetua', settings: { brightness: 110, contrast: 95, saturation: 105, warmth: -10, fade: 10, vignette: 15 } },
];

@Injectable({ providedIn: 'root' })
export class InstagramService {
  private functions = inject(Functions);
  private firestore = inject(Firestore);
  private storage = inject(Storage);
  private tenantService = inject(TenantService);

  // State signals
  connection = signal<InstagramConnection | null>(null);
  posts = signal<InstagramPost[]>([]);
  hashtagGroups = signal<HashtagGroup[]>([]);
  loading = signal(false);
  error = signal<string | null>(null);

  /**
   * Check if the current tenant can use Instagram sharing (enterprise tier)
   */
  canUseInstagram = computed(() => {
    const tenant = this.tenantService.currentTenant();
    if (!tenant) return false;

    const tier = tenant.subscriptionTier || 'basic';
    return TIER_FEATURES[tier]?.instagramIntegration === true;
  });

  /**
   * Check if Instagram is connected
   */
  isConnected = computed(() => this.connection()?.connected === true);

  /**
   * Get the current subscription tier
   */
  currentTier = computed(() => {
    const tenant = this.tenantService.currentTenant();
    return tenant?.subscriptionTier || 'basic';
  });

  /**
   * Initialize - load connection status
   */
  async initialize(): Promise<void> {
    if (!this.canUseInstagram()) return;

    await this.loadConnection();
  }

  /**
   * Load Instagram connection status
   */
  async loadConnection(): Promise<void> {
    const tenant = this.tenantService.currentTenant();
    if (!tenant) return;

    this.loading.set(true);
    this.error.set(null);

    try {
      const fn = httpsCallable<{ tenantId: string }, InstagramConnection>(
        this.functions,
        'instagramGetConnection'
      );
      const result = await fn({ tenantId: tenant.id });
      this.connection.set(result.data);
    } catch (err) {
      console.error('Error loading Instagram connection:', err);
      this.error.set('Failed to load connection status');
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * Initiate OAuth flow - redirects to Facebook
   */
  async initiateOAuth(): Promise<void> {
    const tenant = this.tenantService.currentTenant();
    if (!tenant) {
      this.error.set('No tenant found');
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    try {
      // Pass current origin so callback knows where to redirect
      const returnUrl = window.location.origin;

      const fn = httpsCallable<{ tenantId: string; returnUrl: string }, { oauthUrl: string }>(
        this.functions,
        'instagramInitiateOAuth'
      );
      const result = await fn({ tenantId: tenant.id, returnUrl });

      // Redirect to Facebook OAuth
      window.location.href = result.data.oauthUrl;
    } catch (err: any) {
      console.error('Error initiating OAuth:', err);
      this.error.set(err.message || 'Failed to initiate connection');
      this.loading.set(false);
    }
  }

  /**
   * Disconnect Instagram account
   */
  async disconnect(): Promise<void> {
    const tenant = this.tenantService.currentTenant();
    if (!tenant) return;

    this.loading.set(true);
    this.error.set(null);

    try {
      const fn = httpsCallable<{ tenantId: string }, { success: boolean }>(
        this.functions,
        'instagramDisconnect'
      );
      await fn({ tenantId: tenant.id });

      this.connection.set({ connected: false });
      this.posts.set([]);
    } catch (err: any) {
      console.error('Error disconnecting Instagram:', err);
      this.error.set(err.message || 'Failed to disconnect');
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * Create a post on Instagram
   */
  async createPost(imageUrl: string, caption: string, portfolioImageId: string, originalImageUrl?: string): Promise<{
    success: boolean;
    postId?: string;
    permalink?: string;
    error?: string;
  }> {
    const tenant = this.tenantService.currentTenant();
    if (!tenant) {
      return { success: false, error: 'No tenant found' };
    }

    this.loading.set(true);
    this.error.set(null);

    try {
      // If the image is a data URL (cropped image), upload it to Firebase Storage first
      // Instagram API requires a publicly accessible URL
      let finalImageUrl = imageUrl;
      if (this.isDataUrl(imageUrl)) {
        finalImageUrl = await this.uploadCroppedImage(imageUrl);
      }

      const fn = httpsCallable<
        { tenantId: string; imageUrl: string; caption: string; portfolioImageId: string; originalImageUrl?: string },
        { success: boolean; postId: string; permalink: string }
      >(this.functions, 'instagramCreatePost');

      const result = await fn({
        tenantId: tenant.id,
        imageUrl: finalImageUrl,
        caption,
        portfolioImageId,
        originalImageUrl,
      });

      // Reload posts
      await this.loadPosts();

      return {
        success: true,
        postId: result.data.postId,
        permalink: result.data.permalink,
      };
    } catch (err: any) {
      console.error('Error creating Instagram post:', err);
      const errorMessage = err.message || 'Failed to create post';
      this.error.set(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * Create a carousel post on Instagram with multiple images
   */
  async createCarouselPost(images: any[], caption: string): Promise<{
    success: boolean;
    postId?: string;
    permalink?: string;
    error?: string;
  }> {
    const tenant = this.tenantService.currentTenant();
    if (!tenant) {
      return { success: false, error: 'No tenant found' };
    }

    if (images.length < 2 || images.length > 10) {
      return { success: false, error: 'Carousel posts require 2-10 images' };
    }

    this.loading.set(true);
    this.error.set(null);

    try {
      // Upload all data URL images to Firebase Storage first
      const processedImages = await Promise.all(
        images.map(async (img) => {
          let finalImageUrl = img.imageUrl;
          if (this.isDataUrl(img.imageUrl)) {
            finalImageUrl = await this.uploadCroppedImage(img.imageUrl);
          }
          return {
            portfolioImageId: img.portfolioImageId,
            imageUrl: finalImageUrl,
            originalImageUrl: img.originalImageUrl
          };
        })
      );

      const fn = httpsCallable<
        {
          tenantId: string;
          images: Array<{ portfolioImageId: string; imageUrl: string; originalImageUrl: string }>;
          caption: string;
        },
        { success: boolean; postId: string; permalink: string }
      >(this.functions, 'instagramCreateCarouselPost');

      const result = await fn({
        tenantId: tenant.id,
        images: processedImages,
        caption,
      });

      // Reload posts
      await this.loadPosts();

      return {
        success: true,
        postId: result.data.postId,
        permalink: result.data.permalink,
      };
    } catch (err: any) {
      console.error('Error creating Instagram carousel post:', err);
      const errorMessage = err.message || 'Failed to create carousel post';
      this.error.set(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * Load posts for the current tenant
   */
  async loadPosts(limit = 20): Promise<void> {
    const tenant = this.tenantService.currentTenant();
    if (!tenant) return;

    this.loading.set(true);
    this.error.set(null);

    try {
      const fn = httpsCallable<
        { tenantId: string; limit: number },
        { posts: InstagramPost[] }
      >(this.functions, 'instagramGetPosts');

      const result = await fn({ tenantId: tenant.id, limit });
      this.posts.set(result.data.posts);
    } catch (err: any) {
      console.error('Error loading Instagram posts:', err);
      this.error.set(err.message || 'Failed to load posts');
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * Refresh stats for a specific post
   */
  async refreshPostStats(postId: string): Promise<void> {
    const tenant = this.tenantService.currentTenant();
    if (!tenant?.id || !postId) {
      console.warn('Cannot refresh stats: missing tenant or postId', { tenantId: tenant?.id, postId });
      return;
    }

    try {
      const fn = httpsCallable<
        { tenantId: string; postId: string },
        { success: boolean; stats: { likes: number; comments: number } }
      >(this.functions, 'instagramRefreshPostStats');

      const result = await fn({ tenantId: tenant.id, postId });

      // Update the post in the local state
      this.posts.update((posts) =>
        posts.map((post) =>
          post.id === postId
            ? {
                ...post,
                stats: {
                  ...post.stats,
                  likes: result.data.stats.likes,
                  comments: result.data.stats.comments,
                  lastUpdated: new Date().toISOString(),
                },
              }
            : post
        )
      );
    } catch (err: any) {
      console.error('Error refreshing post stats:', err);
    }
  }

  /**
   * Clear error state
   */
  clearError(): void {
    this.error.set(null);
  }

  /**
   * Remove a deleted Instagram post from our records
   */
  async removeDeletedPost(postId: string): Promise<boolean> {
    const tenant = this.tenantService.currentTenant();
    if (!tenant?.id) return false;

    try {
      const fn = httpsCallable<
        { tenantId: string; postId: string },
        { success: boolean }
      >(this.functions, 'instagramRemoveDeletedPost');

      await fn({ tenantId: tenant.id, postId });

      // Update local state
      this.posts.update(posts => posts.filter(p => p.id !== postId));

      return true;
    } catch (err) {
      console.error('Error removing deleted post:', err);
      return false;
    }
  }

  // ==========================================
  // Hashtag Group Management
  // ==========================================

  /**
   * Load hashtag groups for the current tenant
   */
  async loadHashtagGroups(): Promise<void> {
    const tenant = this.tenantService.currentTenant();
    if (!tenant?.id) return;

    try {
      const groupsRef = collection(this.firestore, 'hashtag-groups');
      const q = query(
        groupsRef,
        where('tenantId', '==', tenant.id),
        orderBy('name', 'asc')
      );
      const snapshot = await getDocs(q);

      const groups: HashtagGroup[] = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data() as Omit<HashtagGroup, 'id'>
      }));

      this.hashtagGroups.set(groups);
    } catch (err) {
      console.error('Error loading hashtag groups:', err);
    }
  }

  /**
   * Create a new hashtag group
   */
  async createHashtagGroup(name: string, hashtags: string[]): Promise<string | null> {
    const tenant = this.tenantService.currentTenant();
    if (!tenant?.id) return null;

    try {
      const groupsRef = collection(this.firestore, 'hashtag-groups');
      const docRef = await addDoc(groupsRef, {
        tenantId: tenant.id,
        name,
        hashtags,
        createdAt: serverTimestamp(),
      });

      // Reload groups
      await this.loadHashtagGroups();

      return docRef.id;
    } catch (err) {
      console.error('Error creating hashtag group:', err);
      return null;
    }
  }

  /**
   * Update an existing hashtag group
   */
  async updateHashtagGroup(groupId: string, name: string, hashtags: string[]): Promise<boolean> {
    try {
      const groupRef = doc(this.firestore, 'hashtag-groups', groupId);
      await updateDoc(groupRef, { name, hashtags });

      // Reload groups
      await this.loadHashtagGroups();

      return true;
    } catch (err) {
      console.error('Error updating hashtag group:', err);
      return false;
    }
  }

  /**
   * Delete a hashtag group
   */
  async deleteHashtagGroup(groupId: string): Promise<boolean> {
    try {
      const groupRef = doc(this.firestore, 'hashtag-groups', groupId);
      await deleteDoc(groupRef);

      // Update local state
      this.hashtagGroups.update(groups => groups.filter(g => g.id !== groupId));

      return true;
    } catch (err) {
      console.error('Error deleting hashtag group:', err);
      return false;
    }
  }

  // ==========================================
  // Image Processing Utilities
  // ==========================================

  /**
   * Generate CSS filter string from settings
   */
  getFilterCSS(settings: ImageFilterSettings): string {
    const filters: string[] = [];

    if (settings.brightness !== 100) {
      filters.push(`brightness(${settings.brightness}%)`);
    }
    if (settings.contrast !== 100) {
      filters.push(`contrast(${settings.contrast}%)`);
    }
    if (settings.saturation !== 100) {
      filters.push(`saturate(${settings.saturation}%)`);
    }
    if (settings.warmth !== 0) {
      // Warmth is simulated with sepia and hue-rotate
      if (settings.warmth > 0) {
        filters.push(`sepia(${settings.warmth * 0.3}%)`);
      } else {
        filters.push(`hue-rotate(${settings.warmth * 0.5}deg)`);
      }
    }
    if (settings.fade > 0) {
      // Fade is simulated by reducing contrast and increasing brightness slightly
      const fadeAmount = settings.fade / 100;
      filters.push(`opacity(${1 - fadeAmount * 0.3})`);
    }

    return filters.join(' ');
  }

  /**
   * Apply filters to an image and return a data URL
   */
  async applyFiltersToImage(
    imageUrl: string,
    settings: ImageFilterSettings,
    cropData?: { x: number; y: number; width: number; height: number }
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';

      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          reject(new Error('Could not get canvas context'));
          return;
        }

        // Set canvas size based on crop or original image
        if (cropData) {
          canvas.width = cropData.width;
          canvas.height = cropData.height;
        } else {
          canvas.width = img.width;
          canvas.height = img.height;
        }

        // Apply CSS filters
        ctx.filter = this.getFilterCSS(settings);

        // Draw the image (with crop if specified)
        if (cropData) {
          ctx.drawImage(
            img,
            cropData.x, cropData.y, cropData.width, cropData.height,
            0, 0, cropData.width, cropData.height
          );
        } else {
          ctx.drawImage(img, 0, 0);
        }

        // Apply vignette if needed
        if (settings.vignette > 0) {
          this.applyVignette(ctx, canvas.width, canvas.height, settings.vignette);
        }

        resolve(canvas.toDataURL('image/jpeg', 0.95));
      };

      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = imageUrl;
    });
  }

  /**
   * Apply vignette effect to canvas
   */
  private applyVignette(ctx: CanvasRenderingContext2D, width: number, height: number, intensity: number): void {
    const gradient = ctx.createRadialGradient(
      width / 2, height / 2, 0,
      width / 2, height / 2, Math.max(width, height) / 1.5
    );

    gradient.addColorStop(0, 'rgba(0,0,0,0)');
    gradient.addColorStop(0.5, 'rgba(0,0,0,0)');
    gradient.addColorStop(1, `rgba(0,0,0,${intensity / 100 * 0.7})`);

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }

  /**
   * Upload cropped/processed image to Firebase Storage and get a public URL
   * Instagram API requires a publicly accessible URL, not a data URL
   */
  async uploadCroppedImage(dataUrl: string): Promise<string> {
    const tenant = this.tenantService.currentTenant();
    if (!tenant?.id) {
      throw new Error('No tenant found');
    }

    // Generate unique filename
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8);
    const filename = `instagram-${timestamp}-${random}.jpg`;
    const path = `tenants/${tenant.id}/instagram-temp/${filename}`;

    // Upload the data URL to Firebase Storage
    const storageRef = ref(this.storage, path);
    await uploadString(storageRef, dataUrl, 'data_url');

    // Get the public download URL
    const downloadUrl = await getDownloadURL(storageRef);

    return downloadUrl;
  }

  /**
   * Check if a URL is a data URL (base64 encoded)
   */
  isDataUrl(url: string): boolean {
    return url.startsWith('data:');
  }
}
