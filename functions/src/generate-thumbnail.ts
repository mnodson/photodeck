import { onObjectFinalized, onObjectDeleted } from 'firebase-functions/v2/storage';
import { getStorage } from 'firebase-admin/storage';
import * as path from 'path';
import sharp from 'sharp';

/**
 * Thumbnail configuration
 */
const THUMBNAIL_CONFIG = {
  maxWidth: 400,
  maxHeight: 400,
  quality: 80,
  suffix: '_thumb',
};

/**
 * Supported image formats for thumbnail generation
 */
const SUPPORTED_FORMATS = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/heic',
  'image/heif',
];

/**
 * Check if a file path is already a thumbnail
 */
function isThumbnail(filePath: string): boolean {
  const ext = path.extname(filePath);
  const baseName = path.basename(filePath, ext);
  return baseName.endsWith(THUMBNAIL_CONFIG.suffix);
}

/**
 * Generate the thumbnail path from the original path
 * Pattern: path/to/image.jpg -> path/to/image_thumb.jpg
 */
export function getThumbnailPath(originalPath: string): string {
  const ext = path.extname(originalPath);
  const dir = path.dirname(originalPath);
  const baseName = path.basename(originalPath, ext);
  return path.join(dir, `${baseName}${THUMBNAIL_CONFIG.suffix}${ext}`);
}

/**
 * Cloud Function: Generate thumbnail when an image is uploaded
 *
 * Triggers on any image upload to Firebase Storage and creates
 * a corresponding thumbnail with the _thumb suffix.
 *
 * Original: tenants/abc/galleries/xyz/images/photo.jpg
 * Thumbnail: tenants/abc/galleries/xyz/images/photo_thumb.jpg
 */
export const generateThumbnail = onObjectFinalized(
  {
    // Run in the same region as storage bucket for performance
    region: 'us-central1',
    // Allocate more memory for image processing
    memory: '512MiB',
    timeoutSeconds: 120,
  },
  async (event) => {
    const filePath = event.data.name;
    const contentType = event.data.contentType;
    const bucket = getStorage().bucket(event.data.bucket);

    // Skip if not an image
    if (!contentType || !SUPPORTED_FORMATS.includes(contentType)) {
      console.log(`Skipping non-image file: ${filePath} (${contentType})`);
      return;
    }

    // Skip if this is already a thumbnail
    if (isThumbnail(filePath)) {
      console.log(`Skipping thumbnail file: ${filePath}`);
      return;
    }

    // Skip files in certain directories that don't need thumbnails
    const skipPaths = ['exports/', 'temp/', 'backups/'];
    if (skipPaths.some(skipPath => filePath.includes(skipPath))) {
      console.log(`Skipping file in excluded directory: ${filePath}`);
      return;
    }

    const thumbnailPath = getThumbnailPath(filePath);

    console.log(`Generating thumbnail for: ${filePath}`);
    console.log(`Thumbnail path: ${thumbnailPath}`);

    try {
      // Download the original image
      const originalFile = bucket.file(filePath);
      const [originalBuffer] = await originalFile.download();

      // Generate thumbnail using sharp
      let transformer = sharp(originalBuffer)
        .resize(THUMBNAIL_CONFIG.maxWidth, THUMBNAIL_CONFIG.maxHeight, {
          fit: 'inside',
          withoutEnlargement: true,
        });

      // Set output format based on content type
      let outputContentType = contentType;

      if (contentType === 'image/jpeg') {
        transformer = transformer.jpeg({ quality: THUMBNAIL_CONFIG.quality });
      } else if (contentType === 'image/png') {
        transformer = transformer.png({ quality: THUMBNAIL_CONFIG.quality });
      } else if (contentType === 'image/webp') {
        transformer = transformer.webp({ quality: THUMBNAIL_CONFIG.quality });
      } else if (contentType === 'image/gif') {
        // GIF - just resize, keep format
        transformer = transformer.gif();
      } else if (contentType === 'image/heic' || contentType === 'image/heif') {
        // Convert HEIC/HEIF to JPEG for broader compatibility
        transformer = transformer.jpeg({ quality: THUMBNAIL_CONFIG.quality });
        outputContentType = 'image/jpeg';
      }

      const thumbnailBuffer = await transformer.toBuffer();

      // Upload the thumbnail
      const thumbnailFile = bucket.file(thumbnailPath);
      await thumbnailFile.save(thumbnailBuffer, {
        metadata: {
          contentType: outputContentType,
          metadata: {
            originalPath: filePath,
            generatedAt: new Date().toISOString(),
            thumbnailWidth: String(THUMBNAIL_CONFIG.maxWidth),
            thumbnailHeight: String(THUMBNAIL_CONFIG.maxHeight),
          },
        },
      });

      // Make the thumbnail publicly accessible (same as original)
      await thumbnailFile.makePublic();

      console.log(`Successfully generated thumbnail: ${thumbnailPath}`);

      // Get thumbnail metadata for logging
      const [metadata] = await thumbnailFile.getMetadata();
      console.log(`Thumbnail size: ${metadata.size} bytes`);

    } catch (error) {
      console.error(`Error generating thumbnail for ${filePath}:`, error);
      // Don't throw - we don't want to retry failed thumbnails endlessly
      // The original image is still available
    }
  }
);

/**
 * Cloud Function: Delete thumbnail when original image is deleted
 *
 * Cleans up the corresponding thumbnail when an image is deleted.
 */
export const deleteThumbnail = onObjectDeleted(
  {
    region: 'us-central1',
  },
  async (event) => {
    const filePath = event.data.name;
    const contentType = event.data.contentType;
    const bucket = getStorage().bucket(event.data.bucket);

    // Skip if not an image
    if (!contentType || !SUPPORTED_FORMATS.includes(contentType)) {
      return;
    }

    // Skip if this is a thumbnail being deleted (don't recurse)
    if (isThumbnail(filePath)) {
      return;
    }

    const thumbnailPath = getThumbnailPath(filePath);

    try {
      const thumbnailFile = bucket.file(thumbnailPath);
      const [exists] = await thumbnailFile.exists();

      if (exists) {
        await thumbnailFile.delete();
        console.log(`Deleted thumbnail: ${thumbnailPath}`);
      }
    } catch (error) {
      console.error(`Error deleting thumbnail for ${filePath}:`, error);
      // Don't throw - orphaned thumbnails aren't critical
    }
  }
);
