import { Injectable, inject, computed } from '@angular/core';
import {
  Firestore,
  doc,
  updateDoc,
  increment,
  serverTimestamp
} from '@angular/fire/firestore';
import { TenantService } from './tenant.service';
import { TenantUsage, UsageStatus, UsageMetric, TIER_FEATURES } from '../models/tenant.model';

/**
 * Default usage values for tenants without usage data
 */
const DEFAULT_USAGE: TenantUsage = {
  storageUsedBytes: 0,
  galleriesCount: 0,
  pagesCount: 0,
  lastUpdatedAt: new Date()
};

/**
 * Service for tracking and managing tenant resource usage
 * Provides background tracking updates and reactive signals for UI
 */
@Injectable({
  providedIn: 'root'
})
export class TenantUsageService {
  private firestore = inject(Firestore);
  private tenantService = inject(TenantService);

  /**
   * Whether usage data is currently being loaded
   * Components can use this to show loading state
   */
  isLoading = computed(() => this.tenantService.loading());

  // ============================================
  // Reactive Signals for UI
  // ============================================

  /**
   * Current usage data from tenant document
   * Returns default values if no usage data exists
   */
  currentUsage = computed((): TenantUsage => {
    const tenant = this.tenantService.currentTenant();
    return tenant?.usage || DEFAULT_USAGE;
  });

  /**
   * Computed usage status with limit comparison
   * Provides percentage and status for each metric
   */
  usageStatus = computed((): UsageStatus => {
    const tenant = this.tenantService.currentTenant();
    const usage = this.currentUsage();

    if (!tenant) {
      return this.getEmptyStatus();
    }

    const limits = TIER_FEATURES[tenant.subscriptionTier];
    const storageLimitBytes = limits.maxStorageGB * 1024 * 1024 * 1024;

    return {
      storage: this.buildMetric(usage.storageUsedBytes, storageLimitBytes),
      galleries: this.buildMetric(usage.galleriesCount, limits.maxGalleries),
      pages: this.buildMetric(usage.pagesCount, limits.maxPages)
    };
  });

  /**
   * Check if any metric is in warning or critical state
   */
  hasWarnings = computed((): boolean => {
    const status = this.usageStatus();
    return (
      status.storage.status !== 'normal' ||
      status.galleries.status !== 'normal' ||
      status.pages.status !== 'normal'
    );
  });

  // ============================================
  // Background Update Methods (Atomic)
  // ============================================

  /**
   * Increment storage usage after file upload
   * @param tenantId Tenant document ID
   * @param bytesAdded Size of uploaded file(s) in bytes
   */
  async incrementStorage(tenantId: string, bytesAdded: number): Promise<void> {
    if (bytesAdded <= 0) return;

    const tenantRef = doc(this.firestore, 'tenants', tenantId);
    await updateDoc(tenantRef, {
      'usage.storageUsedBytes': increment(bytesAdded),
      'usage.lastUpdatedAt': serverTimestamp()
    });
  }

  /**
   * Decrement storage usage after file deletion
   * @param tenantId Tenant document ID
   * @param bytesRemoved Size of deleted file(s) in bytes
   */
  async decrementStorage(tenantId: string, bytesRemoved: number): Promise<void> {
    if (bytesRemoved <= 0) return;

    const tenantRef = doc(this.firestore, 'tenants', tenantId);
    await updateDoc(tenantRef, {
      'usage.storageUsedBytes': increment(-bytesRemoved),
      'usage.lastUpdatedAt': serverTimestamp()
    });
  }

  /**
   * Increment galleries count after gallery creation
   * @param tenantId Tenant document ID
   */
  async incrementGalleries(tenantId: string): Promise<void> {
    const tenantRef = doc(this.firestore, 'tenants', tenantId);
    await updateDoc(tenantRef, {
      'usage.galleriesCount': increment(1),
      'usage.lastUpdatedAt': serverTimestamp()
    });
  }

  /**
   * Decrement galleries count after gallery deletion
   * @param tenantId Tenant document ID
   */
  async decrementGalleries(tenantId: string): Promise<void> {
    const tenantRef = doc(this.firestore, 'tenants', tenantId);
    await updateDoc(tenantRef, {
      'usage.galleriesCount': increment(-1),
      'usage.lastUpdatedAt': serverTimestamp()
    });
  }

  /**
   * Increment pages count after custom page creation
   * @param tenantId Tenant document ID
   */
  async incrementPages(tenantId: string): Promise<void> {
    const tenantRef = doc(this.firestore, 'tenants', tenantId);
    await updateDoc(tenantRef, {
      'usage.pagesCount': increment(1),
      'usage.lastUpdatedAt': serverTimestamp()
    });
  }

  /**
   * Decrement pages count after custom page deletion
   * @param tenantId Tenant document ID
   */
  async decrementPages(tenantId: string): Promise<void> {
    const tenantRef = doc(this.firestore, 'tenants', tenantId);
    await updateDoc(tenantRef, {
      'usage.pagesCount': increment(-1),
      'usage.lastUpdatedAt': serverTimestamp()
    });
  }

  // ============================================
  // Utility Methods
  // ============================================

  /**
   * Format bytes to human-readable string
   * @param bytes Number of bytes
   * @returns Formatted string (e.g., "1.5 GB")
   */
  formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';
    if (bytes < 0) return '0 B';

    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    const value = bytes / Math.pow(k, i);

    return `${value.toFixed(value < 10 ? 2 : 1)} ${sizes[i]}`;
  }

  /**
   * Get storage limit for a tier in bytes
   * @param tier Subscription tier
   * @returns Storage limit in bytes
   */
  getStorageLimitBytes(tier: 'basic' | 'premium' | 'enterprise'): number {
    return TIER_FEATURES[tier].maxStorageGB * 1024 * 1024 * 1024;
  }

  // ============================================
  // Private Helper Methods
  // ============================================

  /**
   * Build a usage metric with calculated percentage and status
   */
  private buildMetric(used: number, limit: number): UsageMetric {
    const safeUsed = Math.max(0, used);
    const percentage = limit > 0 ? Math.min(100, (safeUsed / limit) * 100) : 0;

    return {
      used: safeUsed,
      limit,
      percentage,
      status: this.getStatus(percentage)
    };
  }

  /**
   * Determine status based on percentage thresholds
   * - normal: 0-74%
   * - warning: 75-89%
   * - critical: 90%+
   */
  private getStatus(percentage: number): 'normal' | 'warning' | 'critical' {
    if (percentage >= 90) return 'critical';
    if (percentage >= 75) return 'warning';
    return 'normal';
  }

  /**
   * Get empty status for when no tenant is loaded
   */
  private getEmptyStatus(): UsageStatus {
    const emptyMetric: UsageMetric = {
      used: 0,
      limit: 0,
      percentage: 0,
      status: 'normal'
    };

    return {
      storage: emptyMetric,
      galleries: emptyMetric,
      pages: emptyMetric
    };
  }
}
