/**
 * Thumbnail URL utilities
 *
 * These utilities work with the automatic thumbnail generation
 * Cloud Function that creates thumbnails with the _thumb suffix.
 *
 * Pattern:
 *   Original:  path/to/image.jpg
 *   Thumbnail: path/to/image_thumb.jpg
 */

const THUMBNAIL_SUFFIX = '_thumb';

/**
 * Get the thumbnail URL for any image URL stored in Firebase Storage.
 * Returns the thumbnail URL if the image follows the standard pattern,
 * or the original URL if it can't be transformed.
 *
 * @param imageUrl - The original image URL
 * @returns The thumbnail URL
 *
 * @example
 * ```ts
 * // Firebase Storage URL
 * getThumbnailUrl('https://firebasestorage.googleapis.com/.../photo.jpg')
 * // Returns: 'https://firebasestorage.googleapis.com/.../photo_thumb.jpg'
 *
 * // Already a thumbnail
 * getThumbnailUrl('https://firebasestorage.googleapis.com/.../photo_thumb.jpg')
 * // Returns: 'https://firebasestorage.googleapis.com/.../photo_thumb.jpg' (unchanged)
 * ```
 */
export function getThumbnailUrl(imageUrl: string): string {
  if (!imageUrl) return '';

  // Only transform Firebase Storage URLs (both old and new formats)
  const isFirebaseStorage = imageUrl.includes('firebasestorage.googleapis.com') ||
                            imageUrl.includes('firebasestorage.app');
  if (!isFirebaseStorage) {
    return imageUrl;
  }

  // Don't transform if already a thumbnail
  if (isThumbnailUrl(imageUrl)) {
    return imageUrl;
  }

  // Parse the URL to handle query parameters correctly
  try {
    const url = new URL(imageUrl);
    const pathname = url.pathname;

    // Find the last segment (filename)
    const lastSlashIndex = pathname.lastIndexOf('/');
    if (lastSlashIndex === -1) return imageUrl;

    const filename = pathname.substring(lastSlashIndex + 1);

    // URL-decode the filename to handle %2F encoded paths
    const decodedFilename = decodeURIComponent(filename);

    // Find the extension
    const extIndex = decodedFilename.lastIndexOf('.');
    if (extIndex === -1) return imageUrl;

    const baseName = decodedFilename.substring(0, extIndex);
    const extension = decodedFilename.substring(extIndex);

    // Create thumbnail filename
    const thumbnailFilename = `${baseName}${THUMBNAIL_SUFFIX}${extension}`;

    // Re-encode and replace in pathname
    // Keep %2F encoded - Firebase Storage URLs require the path after /o/ to be URL-encoded
    const newPathname = pathname.substring(0, lastSlashIndex + 1) +
      encodeURIComponent(thumbnailFilename);

    url.pathname = newPathname;
    return url.toString();

  } catch {
    // If URL parsing fails, try simple string replacement
    return simpleThumbTransform(imageUrl);
  }
}

/**
 * Simple string-based thumbnail URL transformation.
 * Used as fallback when URL parsing fails.
 */
function simpleThumbTransform(imageUrl: string): string {
  // Match common image extensions
  const extensionMatch = imageUrl.match(/(\.(jpg|jpeg|png|gif|webp|heic|heif))(\?|$)/i);
  if (!extensionMatch) return imageUrl;

  const extension = extensionMatch[1];
  const afterExtension = extensionMatch[3];
  const beforeExtension = imageUrl.substring(0, imageUrl.lastIndexOf(extension));

  return `${beforeExtension}${THUMBNAIL_SUFFIX}${extension}${afterExtension === '?' ? imageUrl.substring(imageUrl.lastIndexOf('?')) : ''}`;
}

/**
 * Check if a URL is already a thumbnail URL.
 *
 * @param imageUrl - The URL to check
 * @returns True if this is a thumbnail URL
 */
export function isThumbnailUrl(imageUrl: string): boolean {
  if (!imageUrl) return false;

  // Check for _thumb before the extension
  return /_thumb\.(jpg|jpeg|png|gif|webp|heic|heif)/i.test(imageUrl);
}

/**
 * Get the original image URL from a thumbnail URL.
 * Returns the original URL if already an original.
 *
 * @param thumbnailUrl - The thumbnail URL
 * @returns The original image URL
 */
export function getOriginalUrl(thumbnailUrl: string): string {
  if (!thumbnailUrl || !isThumbnailUrl(thumbnailUrl)) {
    return thumbnailUrl;
  }

  return thumbnailUrl.replace(/_thumb\.(jpg|jpeg|png|gif|webp|heic|heif)/i, '.$1');
}

/**
 * Preload a thumbnail image.
 * Useful for ensuring thumbnails are loaded before displaying.
 *
 * @param imageUrl - The original image URL
 * @returns Promise that resolves when the thumbnail is loaded
 */
export function preloadThumbnail(imageUrl: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const thumbnailUrl = getThumbnailUrl(imageUrl);
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = () => reject(new Error(`Failed to load thumbnail: ${thumbnailUrl}`));
    img.src = thumbnailUrl;
  });
}

/**
 * Check if a thumbnail exists for an image.
 * Makes a HEAD request to verify the thumbnail URL is accessible.
 *
 * @param imageUrl - The original image URL
 * @returns Promise that resolves to true if thumbnail exists
 */
export async function thumbnailExists(imageUrl: string): Promise<boolean> {
  const thumbnailUrl = getThumbnailUrl(imageUrl);

  try {
    const response = await fetch(thumbnailUrl, { method: 'HEAD' });
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Get the best available image URL (thumbnail if exists, otherwise original).
 * Checks if thumbnail exists before returning it.
 *
 * @param imageUrl - The original image URL
 * @param preferThumbnail - Whether to prefer thumbnail (default: true)
 * @returns Promise that resolves to the best available URL
 */
export async function getBestImageUrl(
  imageUrl: string,
  preferThumbnail = true
): Promise<string> {
  if (!preferThumbnail) {
    return imageUrl;
  }

  const exists = await thumbnailExists(imageUrl);
  return exists ? getThumbnailUrl(imageUrl) : imageUrl;
}
