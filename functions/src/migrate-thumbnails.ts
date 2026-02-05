import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { getStorage } from 'firebase-admin/storage';
import { getFirestore } from 'firebase-admin/firestore';
import * as path from 'path';
import sharp from 'sharp';

/**
 * Thumbnail configuration (same as generate-thumbnail.ts)
 */
const THUMBNAIL_CONFIG = {
  maxWidth: 400,
  maxHeight: 400,
  quality: 80,
  suffix: '_thumb',
};

/**
 * Supported image formats
 */
const SUPPORTED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.heic', '.heif'];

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
 */
function getThumbnailPath(originalPath: string): string {
  const ext = path.extname(originalPath);
  const dir = path.dirname(originalPath);
  const baseName = path.basename(originalPath, ext);
  return path.join(dir, `${baseName}${THUMBNAIL_CONFIG.suffix}${ext}`);
}

/**
 * Check if file is a supported image
 */
function isSupportedImage(filePath: string): boolean {
  const ext = path.extname(filePath).toLowerCase();
  return SUPPORTED_EXTENSIONS.includes(ext);
}

/**
 * Get content type from extension
 */
function getContentType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  const types: Record<string, string> = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.heic': 'image/heic',
    '.heif': 'image/heif',
  };
  return types[ext] || 'application/octet-stream';
}

/**
 * Generate a single thumbnail
 */
async function generateSingleThumbnail(
  bucket: ReturnType<typeof getStorage>['bucket'] extends (name?: string) => infer R ? R : never,
  filePath: string
): Promise<{ success: boolean; error?: string }> {
  const thumbnailPath = getThumbnailPath(filePath);
  const contentType = getContentType(filePath);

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
      transformer = transformer.gif();
    } else if (contentType === 'image/heic' || contentType === 'image/heif') {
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
          migratedAt: new Date().toISOString(),
        },
      },
    });

    // Make the thumbnail publicly accessible
    await thumbnailFile.makePublic();

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Migration function to generate thumbnails for existing images.
 *
 * Call this function to process all images that don't have thumbnails.
 * Can optionally specify a prefix to only process certain paths.
 *
 * @example
 * // Process all images
 * await migrateThumbnails({})
 *
 * // Process only tenant images
 * await migrateThumbnails({ prefix: 'tenants/' })
 *
 * // Process specific tenant
 * await migrateThumbnails({ prefix: 'tenants/abc123/' })
 *
 * // Dry run to see what would be processed
 * await migrateThumbnails({ dryRun: true })
 */
export const migrateThumbnails = onCall(
  {
    region: 'us-central1',
    memory: '1GiB',
    timeoutSeconds: 540, // 9 minutes (max for callable)
    enforceAppCheck: false,
  },
  async (request) => {
    // Verify authentication
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'User must be authenticated');
    }

    const userEmail = request.auth.token.email;
    if (!userEmail) {
      throw new HttpsError('unauthenticated', 'User email not found');
    }

    // Check if user is super admin
    const db = getFirestore();
    const superAdminDoc = await db
      .collection('super-admins')
      .where('email', '==', userEmail)
      .limit(1)
      .get();

    if (superAdminDoc.empty) {
      throw new HttpsError(
        'permission-denied',
        'Only super admins can run thumbnail migration'
      );
    }

    const { prefix, dryRun, batchSize } = request.data as {
      prefix?: string;
      dryRun?: boolean;
      batchSize?: number;
    };

    const maxBatchSize = batchSize || 100;
    const bucket = getStorage().bucket();

    console.log(`Starting thumbnail migration...`);
    console.log(`Prefix: ${prefix || '(all files)'}`);
    console.log(`Dry run: ${dryRun || false}`);
    console.log(`Batch size: ${maxBatchSize}`);

    try {
      // List all files in the bucket (or with prefix)
      const [files] = await bucket.getFiles({
        prefix: prefix || '',
        maxResults: 10000, // Reasonable limit
      });

      console.log(`Found ${files.length} total files`);

      // Filter to only images that need thumbnails
      const imagesToProcess: string[] = [];
      const existingThumbnails = new Set<string>();

      // First pass: identify existing thumbnails
      for (const file of files) {
        if (isThumbnail(file.name)) {
          existingThumbnails.add(file.name);
        }
      }

      // Second pass: find images without thumbnails
      for (const file of files) {
        const filePath = file.name;

        // Skip non-images
        if (!isSupportedImage(filePath)) continue;

        // Skip thumbnails
        if (isThumbnail(filePath)) continue;

        // Skip excluded directories
        const skipPaths = ['exports/', 'temp/', 'backups/'];
        if (skipPaths.some(skipPath => filePath.includes(skipPath))) continue;

        // Check if thumbnail already exists
        const thumbnailPath = getThumbnailPath(filePath);
        if (existingThumbnails.has(thumbnailPath)) continue;

        imagesToProcess.push(filePath);
      }

      console.log(`Found ${imagesToProcess.length} images without thumbnails`);

      if (dryRun) {
        return {
          success: true,
          dryRun: true,
          totalFiles: files.length,
          imagesToProcess: imagesToProcess.length,
          sampleFiles: imagesToProcess.slice(0, 20),
          message: `Would process ${imagesToProcess.length} images`,
        };
      }

      // Process images in batches
      const results = {
        processed: 0,
        succeeded: 0,
        failed: 0,
        errors: [] as { file: string; error: string }[],
      };

      const batch = imagesToProcess.slice(0, maxBatchSize);
      console.log(`Processing batch of ${batch.length} images...`);

      for (const filePath of batch) {
        console.log(`Processing: ${filePath}`);
        const result = await generateSingleThumbnail(bucket, filePath);
        results.processed++;

        if (result.success) {
          results.succeeded++;
          console.log(`✓ Generated thumbnail for: ${filePath}`);
        } else {
          results.failed++;
          results.errors.push({ file: filePath, error: result.error || 'Unknown error' });
          console.error(`✗ Failed to generate thumbnail for: ${filePath} - ${result.error}`);
        }
      }

      const remaining = imagesToProcess.length - batch.length;

      return {
        success: true,
        dryRun: false,
        totalFiles: files.length,
        totalToProcess: imagesToProcess.length,
        processed: results.processed,
        succeeded: results.succeeded,
        failed: results.failed,
        remaining,
        errors: results.errors.slice(0, 10), // Return first 10 errors
        message: remaining > 0
          ? `Processed ${results.processed} images. ${remaining} remaining - run again to continue.`
          : `Migration complete! Processed ${results.processed} images.`,
      };

    } catch (error) {
      console.error('Migration error:', error);
      throw new HttpsError(
        'internal',
        `Migration failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }
);

/**
 * Get migration status - shows how many images need thumbnails
 */
export const getThumbnailMigrationStatus = onCall(
  {
    region: 'us-central1',
    timeoutSeconds: 120,
    enforceAppCheck: false,
  },
  async (request) => {
    // Verify authentication
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'User must be authenticated');
    }

    const userEmail = request.auth.token.email;
    if (!userEmail) {
      throw new HttpsError('unauthenticated', 'User email not found');
    }

    // Check if user is super admin
    const db = getFirestore();
    const superAdminDoc = await db
      .collection('super-admins')
      .where('email', '==', userEmail)
      .limit(1)
      .get();

    if (superAdminDoc.empty) {
      throw new HttpsError(
        'permission-denied',
        'Only super admins can check migration status'
      );
    }

    const { prefix } = request.data as { prefix?: string };
    const bucket = getStorage().bucket();

    try {
      const [files] = await bucket.getFiles({
        prefix: prefix || '',
        maxResults: 10000,
      });

      let totalImages = 0;
      let withThumbnails = 0;
      let withoutThumbnails = 0;
      const existingThumbnails = new Set<string>();

      // First pass: identify existing thumbnails
      for (const file of files) {
        if (isThumbnail(file.name)) {
          existingThumbnails.add(file.name);
        }
      }

      // Second pass: count images
      for (const file of files) {
        const filePath = file.name;

        if (!isSupportedImage(filePath)) continue;
        if (isThumbnail(filePath)) continue;

        const skipPaths = ['exports/', 'temp/', 'backups/'];
        if (skipPaths.some(skipPath => filePath.includes(skipPath))) continue;

        totalImages++;

        const thumbnailPath = getThumbnailPath(filePath);
        if (existingThumbnails.has(thumbnailPath)) {
          withThumbnails++;
        } else {
          withoutThumbnails++;
        }
      }

      return {
        totalImages,
        withThumbnails,
        withoutThumbnails,
        percentComplete: totalImages > 0
          ? Math.round((withThumbnails / totalImages) * 100)
          : 100,
        message: withoutThumbnails === 0
          ? 'All images have thumbnails!'
          : `${withoutThumbnails} images need thumbnails`,
      };

    } catch (error) {
      throw new HttpsError(
        'internal',
        `Failed to get status: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }
);
