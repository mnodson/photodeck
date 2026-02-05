/**
 * Instagram connection status
 */
export interface InstagramConnection {
  connected: boolean;
  username?: string;
  pageName?: string;
  connectedAt?: string;
  tokenExpiresAt?: string;
}

/**
 * Instagram post
 */
export interface InstagramPost {
  id: string;
  mediaId: string;
  imageUrl: string;
  /** Fallback URL from the original portfolio image (Instagram CDN URLs expire) */
  fallbackImageUrl?: string;
  /** Original portfolio image URL stored with the post */
  originalImageUrl?: string;
  /** Reference to the original portfolio image */
  portfolioImageId?: string;
  caption: string;
  permalink: string;
  postedAt: string;
  stats: InstagramPostStats | null;
  /** True if the post was deleted on Instagram but still exists in our records */
  deletedOnInstagram?: boolean;
  /** When the deletion was detected */
  deletedDetectedAt?: string;
}

/**
 * Instagram post statistics
 */
export interface InstagramPostStats {
  likes: number;
  comments: number;
  reach?: number;
  impressions?: number;
  lastUpdated?: string;
}

/**
 * Portfolio image ready for Instagram sharing
 */
export interface InstagramShareImage {
  id: string;
  url: string;
  filename: string;
  caption?: string;
}

/**
 * Hashtag group for quick insertion
 */
export interface HashtagGroup {
  id: string;
  name: string;
  hashtags: string[];
  createdAt?: string;
}

/**
 * Image filter settings
 */
export interface ImageFilterSettings {
  brightness: number;    // 0-200, default 100
  contrast: number;      // 0-200, default 100
  saturation: number;    // 0-200, default 100
  warmth: number;        // -100 to 100, default 0
  fade: number;          // 0-100, default 0
  vignette: number;      // 0-100, default 0
}

/**
 * Predefined filter presets
 */
export interface FilterPreset {
  name: string;
  settings: ImageFilterSettings;
  thumbnail?: string;
}

/**
 * Crop aspect ratio options
 */
export type CropAspectRatio = 'square' | 'portrait' | 'landscape' | 'free';

/**
 * Crop settings
 */
export interface CropSettings {
  aspectRatio: CropAspectRatio;
  x: number;
  y: number;
  width: number;
  height: number;
}
