/**
 * Asset Model
 * Represents media assets (images, videos, files) in the asset library
 */

export type AssetType = 'image' | 'video' | 'document' | 'other';

export interface Asset {
  id: string;
  name: string;
  type: AssetType;
  url: string;
  thumbnailUrl?: string;
  size: number; // in bytes
  mimeType: string;
  width?: number; // for images/videos
  height?: number; // for images/videos
  uploadedAt: Date;
  uploadedBy: string; // user ID
  tags?: string[];
  description?: string;
}

/**
 * Determine asset type from MIME type
 */
export function getAssetTypeFromMimeType(mimeType: string): AssetType {
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('video/')) return 'video';
  if (mimeType.startsWith('application/pdf') ||
      mimeType.startsWith('application/msword') ||
      mimeType.startsWith('application/vnd.')) return 'document';
  return 'other';
}

/**
 * Format file size for display
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}
