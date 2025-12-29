import { Injectable, inject, signal, computed } from '@angular/core';
import { Functions, httpsCallable } from '@angular/fire/functions';
import { TenantService } from './tenant.service';
import {
  DomainConfig,
  DomainStatus,
  AddCustomDomainResponse,
  VerifyDomainResponse,
  TIER_FEATURES,
  Tenant,
} from '../models/tenant.model';
import { Observable, from, map, catchError, of } from 'rxjs';

/**
 * Result type for domain operations
 */
export interface DomainOperationResult {
  success: boolean;
  error?: string;
  domainConfig?: DomainConfig;
}

/**
 * Service for managing tenant custom domains
 * Integrates with Firebase Cloud Functions for Cloudflare operations
 */
@Injectable({
  providedIn: 'root',
})
export class DomainManagementService {
  private functions = inject(Functions);
  private tenantService = inject(TenantService);

  /** Loading state for domain operations */
  loading = signal(false);

  /** Error message from last operation */
  error = signal<string | null>(null);

  /** Current domain config from tenant */
  domainConfig = computed(() => {
    const tenant = this.tenantService.currentTenant();
    return tenant?.customDomainConfig ?? null;
  });

  /** Whether custom domains are available for current tier */
  customDomainsAvailable = computed(() => {
    const tenant = this.tenantService.currentTenant();
    if (!tenant) return false;
    return TIER_FEATURES[tenant.subscriptionTier]?.customDomain ?? false;
  });

  /** Current domain status */
  domainStatus = computed((): DomainStatus | null => {
    return this.domainConfig()?.status ?? null;
  });

  /** Whether domain is fully active */
  isDomainActive = computed(() => {
    return this.domainStatus() === 'active';
  });

  /** Whether domain is pending or verifying */
  isDomainPending = computed(() => {
    const status = this.domainStatus();
    return status === 'pending' || status === 'verifying';
  });

  /**
   * Check if a tenant can add custom domains based on their tier
   */
  canAddCustomDomain(tenant: Tenant): boolean {
    return TIER_FEATURES[tenant.subscriptionTier]?.customDomain ?? false;
  }

  /**
   * Add a custom domain for the current tenant
   */
  addCustomDomain(hostname: string): Observable<DomainOperationResult> {
    const tenant = this.tenantService.currentTenant();
    if (!tenant) {
      return of({ success: false, error: 'No tenant context' });
    }

    return this.addCustomDomainForTenant(tenant.id, hostname);
  }

  /**
   * Add a custom domain for a specific tenant
   */
  addCustomDomainForTenant(
    tenantId: string,
    hostname: string
  ): Observable<DomainOperationResult> {
    this.loading.set(true);
    this.error.set(null);

    const addDomainFn = httpsCallable<
      { tenantId: string; hostname: string },
      AddCustomDomainResponse
    >(this.functions, 'addCustomDomain');

    return from(addDomainFn({ tenantId, hostname })).pipe(
      map((result) => {
        this.loading.set(false);

        if (result.data.success && result.data.domainConfig) {
          return {
            success: true,
            domainConfig: result.data.domainConfig,
          };
        }

        const errorMsg = result.data.error || 'Failed to add domain';
        this.error.set(errorMsg);
        return { success: false, error: errorMsg };
      }),
      catchError((err) => {
        this.loading.set(false);
        const errorMsg = this.extractErrorMessage(err);
        this.error.set(errorMsg);
        return of({ success: false, error: errorMsg });
      })
    );
  }

  /**
   * Verify/refresh domain status for current tenant
   */
  verifyDomain(): Observable<VerifyDomainResponse> {
    const tenant = this.tenantService.currentTenant();
    if (!tenant) {
      return of({ success: false, status: 'failed' as DomainStatus, error: 'No tenant context' });
    }

    return this.verifyDomainForTenant(tenant.id);
  }

  /**
   * Verify/refresh domain status for a specific tenant
   */
  verifyDomainForTenant(tenantId: string): Observable<VerifyDomainResponse> {
    this.loading.set(true);
    this.error.set(null);

    const verifyFn = httpsCallable<
      { tenantId: string },
      VerifyDomainResponse
    >(this.functions, 'verifyDomain');

    return from(verifyFn({ tenantId })).pipe(
      map((result) => {
        this.loading.set(false);
        return result.data;
      }),
      catchError((err) => {
        this.loading.set(false);
        const errorMsg = this.extractErrorMessage(err);
        this.error.set(errorMsg);
        return of({
          success: false,
          status: 'failed' as DomainStatus,
          error: errorMsg,
        });
      })
    );
  }

  /**
   * Remove custom domain from current tenant
   */
  removeCustomDomain(): Observable<{ success: boolean; error?: string }> {
    const tenant = this.tenantService.currentTenant();
    if (!tenant) {
      return of({ success: false, error: 'No tenant context' });
    }

    return this.removeCustomDomainForTenant(tenant.id);
  }

  /**
   * Remove custom domain from a specific tenant
   */
  removeCustomDomainForTenant(
    tenantId: string
  ): Observable<{ success: boolean; error?: string }> {
    this.loading.set(true);
    this.error.set(null);

    const removeFn = httpsCallable<
      { tenantId: string },
      { success: boolean }
    >(this.functions, 'removeCustomDomain');

    return from(removeFn({ tenantId })).pipe(
      map((result) => {
        this.loading.set(false);
        return result.data;
      }),
      catchError((err) => {
        this.loading.set(false);
        const errorMsg = this.extractErrorMessage(err);
        this.error.set(errorMsg);
        return of({ success: false, error: errorMsg });
      })
    );
  }

  /**
   * Get display-friendly status text
   */
  getStatusDisplayText(status: DomainStatus): string {
    switch (status) {
      case 'pending':
        return 'Pending DNS verification';
      case 'verifying':
        return 'Verifying & provisioning SSL';
      case 'active':
        return 'Active';
      case 'failed':
        return 'Verification failed';
      case 'expired':
        return 'SSL certificate expired';
      default:
        return 'Unknown';
    }
  }

  /**
   * Get status badge CSS class
   */
  getStatusBadgeClass(status: DomainStatus): string {
    switch (status) {
      case 'active':
        return 'badge-success';
      case 'pending':
      case 'verifying':
        return 'badge-warning';
      case 'failed':
      case 'expired':
        return 'badge-error';
      default:
        return 'badge-neutral';
    }
  }

  /**
   * Create subdomain DNS record in Cloudflare
   * Called during tenant creation
   */
  createSubdomainDns(
    tenantId: string,
    slug: string
  ): Observable<{ success: boolean; dnsRecord?: any; error?: string }> {
    this.loading.set(true);
    this.error.set(null);

    const createDnsFn = httpsCallable<
      { tenantId: string; slug: string },
      { success: boolean; dnsRecord?: any; error?: string }
    >(this.functions, 'createSubdomainDns');

    return from(createDnsFn({ tenantId, slug })).pipe(
      map((result) => {
        this.loading.set(false);
        return result.data;
      }),
      catchError((err) => {
        this.loading.set(false);
        const errorMsg = this.extractErrorMessage(err);
        this.error.set(errorMsg);
        return of({ success: false, error: errorMsg });
      })
    );
  }

  /**
   * Delete subdomain DNS record from Cloudflare
   * Called when deleting a tenant
   */
  deleteSubdomainDns(
    slug: string
  ): Observable<{ success: boolean; deleted?: boolean; error?: string }> {
    this.loading.set(true);
    this.error.set(null);

    const deleteDnsFn = httpsCallable<
      { slug: string },
      { success: boolean; deleted?: boolean; error?: string }
    >(this.functions, 'deleteSubdomainDns');

    return from(deleteDnsFn({ slug })).pipe(
      map((result) => {
        this.loading.set(false);
        return result.data;
      }),
      catchError((err) => {
        this.loading.set(false);
        const errorMsg = this.extractErrorMessage(err);
        this.error.set(errorMsg);
        return of({ success: false, error: errorMsg });
      })
    );
  }

  /**
   * Extract user-friendly error message from Firebase error
   */
  private extractErrorMessage(error: unknown): string {
    if (error && typeof error === 'object') {
      const firebaseError = error as { code?: string; message?: string };

      // Handle Firebase callable function errors
      if (firebaseError.message) {
        // Remove "Firebase: " prefix if present
        return firebaseError.message.replace(/^Firebase:\s*/i, '');
      }

      if (firebaseError.code) {
        switch (firebaseError.code) {
          case 'functions/unauthenticated':
            return 'You must be logged in to perform this action';
          case 'functions/permission-denied':
            return 'You do not have permission to manage this domain';
          case 'functions/invalid-argument':
            return 'Invalid domain format';
          case 'functions/already-exists':
            return 'This domain is already in use';
          case 'functions/not-found':
            return 'Domain configuration not found';
          case 'functions/failed-precondition':
            return 'Custom domains require a Premium or Enterprise subscription';
          default:
            return `Error: ${firebaseError.code}`;
        }
      }
    }

    return 'An unexpected error occurred';
  }
}
