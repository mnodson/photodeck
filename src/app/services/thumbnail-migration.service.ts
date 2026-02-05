import { Injectable, inject } from '@angular/core';
import { Functions, httpsCallable } from '@angular/fire/functions';

export interface MigrationStatus {
  totalImages: number;
  withThumbnails: number;
  withoutThumbnails: number;
  percentComplete: number;
  message: string;
}

export interface MigrationResult {
  success: boolean;
  dryRun: boolean;
  totalFiles: number;
  totalToProcess?: number;
  imagesToProcess?: number;
  processed?: number;
  succeeded?: number;
  failed?: number;
  remaining?: number;
  sampleFiles?: string[];
  errors?: Array<{ file: string; error: string }>;
  message: string;
}

/**
 * Service for managing thumbnail migrations.
 * Only accessible to super admins.
 */
@Injectable({
  providedIn: 'root'
})
export class ThumbnailMigrationService {
  private functions = inject(Functions);

  /**
   * Get the current migration status.
   * Shows how many images have thumbnails and how many need them.
   *
   * @param prefix - Optional path prefix to check (e.g., 'tenants/abc123/')
   */
  async getStatus(prefix?: string): Promise<MigrationStatus> {
    const getThumbnailMigrationStatus = httpsCallable<
      { prefix?: string },
      MigrationStatus
    >(this.functions, 'getThumbnailMigrationStatus');

    const result = await getThumbnailMigrationStatus({ prefix });
    return result.data;
  }

  /**
   * Run a dry-run migration to see what would be processed.
   *
   * @param prefix - Optional path prefix to process
   */
  async dryRun(prefix?: string): Promise<MigrationResult> {
    const migrateThumbnails = httpsCallable<
      { prefix?: string; dryRun: boolean },
      MigrationResult
    >(this.functions, 'migrateThumbnails');

    const result = await migrateThumbnails({ prefix, dryRun: true });
    return result.data;
  }

  /**
   * Run the thumbnail migration.
   * Processes images in batches. Call multiple times to process all images.
   *
   * @param prefix - Optional path prefix to process (e.g., 'tenants/')
   * @param batchSize - Number of images to process per call (default: 100)
   */
  async migrate(prefix?: string, batchSize = 100): Promise<MigrationResult> {
    const migrateThumbnails = httpsCallable<
      { prefix?: string; dryRun: boolean; batchSize: number },
      MigrationResult
    >(this.functions, 'migrateThumbnails');

    const result = await migrateThumbnails({
      prefix,
      dryRun: false,
      batchSize,
    });
    return result.data;
  }

  /**
   * Run migration until complete.
   * Automatically calls migrate() repeatedly until all images are processed.
   *
   * @param prefix - Optional path prefix to process
   * @param batchSize - Number of images per batch
   * @param onProgress - Callback for progress updates
   */
  async migrateAll(
    prefix?: string,
    batchSize = 100,
    onProgress?: (result: MigrationResult) => void
  ): Promise<{ totalProcessed: number; totalSucceeded: number; totalFailed: number }> {
    let totalProcessed = 0;
    let totalSucceeded = 0;
    let totalFailed = 0;
    let remaining = 1; // Start with 1 to enter loop

    while (remaining > 0) {
      const result = await this.migrate(prefix, batchSize);

      totalProcessed += result.processed || 0;
      totalSucceeded += result.succeeded || 0;
      totalFailed += result.failed || 0;
      remaining = result.remaining || 0;

      if (onProgress) {
        onProgress(result);
      }

      // Small delay between batches to avoid overwhelming the server
      if (remaining > 0) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    return { totalProcessed, totalSucceeded, totalFailed };
  }
}
