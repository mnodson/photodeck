import { Component, inject, computed, ChangeDetectorRef, effect } from '@angular/core';
import { DatePipe } from '@angular/common';
import { TenantService } from '../services/tenant.service';
import { TenantUsageService } from '../services/tenant-usage.service';
import { UsageProgressBarComponent } from './usage-progress-bar.component';

/**
 * Card component displaying resource usage summary
 * Shows storage, galleries, and pages usage with progress bars
 */
@Component({
  selector: 'app-usage-summary-card',
  imports: [DatePipe, UsageProgressBarComponent],
  template: `
    <div class="usage-card">
      <div class="usage-card-header">
        <div class="header-left">
          <h3>Resource Usage</h3>
          @if (currentTier()) {
            <span class="tier-badge" [class]="'tier-' + currentTier()">
              {{ currentTier() }} Plan
            </span>
          }
        </div>
        @if (hasWarnings()) {
          <span class="warning-badge">Limits Approaching</span>
        }
      </div>

      @if (isLoading()) {
        <div class="usage-loading">
          <div class="loading-spinner"></div>
          <p>Loading usage data...</p>
        </div>
      } @else if (hasTenant()) {
        <div class="usage-metrics">
          <app-usage-progress-bar
            label="Storage"
            [used]="storageUsed()"
            [limit]="storageLimit()"
            [status]="storageStatus()"
            [formatFn]="formatBytes" />

          <app-usage-progress-bar
            label="Galleries"
            [used]="galleriesUsed()"
            [limit]="galleriesLimit()"
            [status]="galleriesStatus()" />

          <app-usage-progress-bar
            label="Custom Pages"
            [used]="pagesUsed()"
            [limit]="pagesLimit()"
            [status]="pagesStatus()" />
        </div>

        @if (lastUpdated()) {
          <div class="usage-footer">
            <span class="last-updated">Last updated: {{ lastUpdated() | date:'short' }}</span>
          </div>
        }
      } @else {
        <div class="usage-loading">
          <p>No usage data available</p>
        </div>
      }
    </div>
  `,
  styles: [`
    .usage-card {
      background: rgba(30, 20, 40, 0.6);
      backdrop-filter: blur(10px);
      border-radius: 16px;
      padding: 1.5rem;
      border: 1px solid rgba(192, 132, 252, 0.2);
      min-height: 200px;
    }

    .usage-card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1.5rem;
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: 0.75rem;

      h3 {
        margin: 0;
        color: var(--text-light, #e6d7ff);
        font-weight: 500;
        font-size: 1.1rem;
      }
    }

    .tier-badge {
      padding: 0.25rem 0.75rem;
      border-radius: 12px;
      font-size: 0.75rem;
      font-weight: 600;
      text-transform: capitalize;
    }

    .tier-basic {
      background: rgba(148, 163, 184, 0.2);
      color: #94a3b8;
    }

    .tier-premium {
      background: rgba(192, 132, 252, 0.2);
      color: #c084fc;
    }

    .tier-enterprise {
      background: rgba(251, 191, 36, 0.2);
      color: #fbbf24;
    }

    .warning-badge {
      background: rgba(245, 158, 11, 0.2);
      color: #f59e0b;
      padding: 0.25rem 0.75rem;
      border-radius: 12px;
      font-size: 0.75rem;
      font-weight: 600;
    }

    .usage-metrics {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .usage-footer {
      margin-top: 1rem;
      padding-top: 0.75rem;
      border-top: 1px solid rgba(255, 255, 255, 0.1);
    }

    .last-updated {
      font-size: 0.75rem;
      color: var(--text-muted, #b8a9d1);
    }

    .usage-loading {
      padding: 1.5rem;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.75rem;

      .loading-spinner {
        width: 24px;
        height: 24px;
        border: 2px solid rgba(192, 132, 252, 0.2);
        border-top-color: #c084fc;
        border-radius: 50%;
        animation: spin 1s linear infinite;
      }

      p {
        margin: 0;
        color: var(--text-muted, #b8a9d1);
        font-size: 0.9rem;
      }
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  `]
})
export class UsageSummaryCardComponent {
  private tenantService = inject(TenantService);
  private usageService = inject(TenantUsageService);
  private cdr = inject(ChangeDetectorRef);

  // Direct service signal access for template
  isLoading = computed(() => this.tenantService.loading());
  hasTenant = computed(() => {
    const tenant = this.tenantService.currentTenant();
    const loading = this.tenantService.loading();
    return !loading && tenant !== null;
  });
  currentTier = computed(() => this.tenantService.currentTenant()?.subscriptionTier);
  hasWarnings = computed(() => this.usageService.hasWarnings());

  // Usage metric computed signals - directly from service
  storageUsed = computed(() => this.usageService.usageStatus().storage.used);
  storageLimit = computed(() => this.usageService.usageStatus().storage.limit);
  storageStatus = computed(() => this.usageService.usageStatus().storage.status);

  galleriesUsed = computed(() => this.usageService.usageStatus().galleries.used);
  galleriesLimit = computed(() => this.usageService.usageStatus().galleries.limit);
  galleriesStatus = computed(() => this.usageService.usageStatus().galleries.status);

  pagesUsed = computed(() => this.usageService.usageStatus().pages.used);
  pagesLimit = computed(() => this.usageService.usageStatus().pages.limit);
  pagesStatus = computed(() => this.usageService.usageStatus().pages.status);

  lastUpdated = computed(() => {
    const usage = this.usageService.currentUsage();
    const timestamp = usage?.lastUpdatedAt || usage?.lastReconciledAt;
    if (!timestamp) return null;

    if (typeof (timestamp as any).toDate === 'function') {
      return (timestamp as any).toDate();
    } else if (timestamp instanceof Date) {
      return timestamp;
    }
    return null;
  });

  constructor() {
    // Effect to force change detection when tenant or usage data changes
    effect(() => {
      // Read signals to track them (triggers re-evaluation when they change)
      this.tenantService.currentTenant();
      this.usageService.currentUsage();
      this.usageService.usageStatus();

      // Force change detection update
      this.cdr.markForCheck();
    });
  }

  /** Format bytes to human-readable string */
  formatBytes = (bytes: number): string => {
    return this.usageService.formatBytes(bytes);
  };
}
