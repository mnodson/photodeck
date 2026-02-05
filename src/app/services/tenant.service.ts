import { Injectable, inject, signal, computed } from '@angular/core';
import {
  Firestore,
  collection,
  query,
  where,
  limit,
  getDocs,
  doc,
  getDoc,
  Timestamp
} from '@angular/fire/firestore';
import { toObservable } from '@angular/core/rxjs-interop';
import { Tenant } from '../models/tenant.model';
import { environment } from '../../environments/environment';

/**
 * Service for managing tenant resolution and context
 * Determines which photographer/business tenant to load based on domain, subdomain, or query params
 */
@Injectable({
  providedIn: 'root'
})
export class TenantService {
  private firestore: Firestore = inject(Firestore);

  /** Current active tenant */
  currentTenant = signal<Tenant | null>(null);

  /** Loading state during tenant resolution */
  loading = signal(true);

  /** Observable version of current tenant for reactive updates */
  currentTenant$ = toObservable(this.currentTenant);

  /** Computed signal to check if current tenant is the platform tenant */
  isPlatformTenant = computed(() => {
    const tenant = this.currentTenant();
    return tenant?.isPlatformTenant === true;
  });

  /**
   * Resolve tenant based on current context
   * Tries multiple strategies in order of priority:
   * 1. Custom domain lookup
   * 2. Subdomain extraction
   * 3. Query parameter (?tenant=slug)
   * 4. localStorage cache
   *
   * @returns Resolved tenant
   * @throws Error if no tenant found
   */
  async resolveTenant(): Promise<Tenant> {
    this.loading.set(true);

    try {
      const hostname = window.location.hostname;

      // Strategy 1: Try custom domain lookup (production)
      if (!hostname.includes('localhost') && !hostname.includes('127.0.0.1')) {
        const tenant = await this.getTenantByDomain(hostname);
        if (tenant) {
          return this.setTenant(tenant);
        }
      }

      // Strategy 2: Try subdomain extraction (e.g., tenant.yoursaas.com)
      const subdomain = this.extractSubdomain(hostname);
      if (subdomain) {
        const tenant = await this.getTenantBySlug(subdomain);
        if (tenant) {
          return this.setTenant(tenant);
        }
      }

      // Strategy 3: Try localStorage cache (set after login)
      const cachedTenantId = localStorage.getItem('tenantId');
      if (cachedTenantId) {
        const tenant = await this.getTenantById(cachedTenantId);
        if (tenant) {
          return this.setTenant(tenant);
        }
        // Invalid cached tenant - clear it
        localStorage.removeItem('tenantId');
      }

      // Strategy 4: No tenant for anonymous users on localhost
      // They'll see the platform landing page and get a tenant after login
      if (hostname.includes('localhost') || hostname.includes('127.0.0.1')) {
        console.log('[TenantService] Anonymous user on localhost - no tenant until login');
        this.loading.set(false);
        // Return a minimal platform context (not a real tenant)
        return this.setPlatformContext();
      }

      // No tenant found - throw error
      throw new Error('No tenant found for current context');
    } catch (error) {
      this.loading.set(false);
      throw error;
    }
  }

  /**
   * Get tenant by custom domain
   * @param domain Custom domain (e.g., 'johndoe.com')
   */
  private async getTenantByDomain(domain: string): Promise<Tenant | null> {
    try {
      const q = query(
        collection(this.firestore, 'tenants'),
        where('domain', '==', domain),
        where('status', 'in', ['active', 'trial']),
        limit(1)
      );

      const snapshot = await getDocs(q);

      if (snapshot.empty) {
        return null;
      }

      return this.convertTenant(snapshot.docs[0].id, snapshot.docs[0].data());
    } catch (error) {
      console.error('Error getting tenant by domain:', error);
      return null;
    }
  }

  /**
   * Get tenant by slug
   * @param slug URL-friendly identifier (e.g., 'recreate-studio')
   */
  private async getTenantBySlug(slug: string): Promise<Tenant | null> {
    try {
      const q = query(
        collection(this.firestore, 'tenants'),
        where('slug', '==', slug.toLowerCase()),
        where('status', 'in', ['active', 'trial']),
        limit(1)
      );

      const snapshot = await getDocs(q);

      if (snapshot.empty) {
        return null;
      }

      return this.convertTenant(snapshot.docs[0].id, snapshot.docs[0].data());
    } catch (error) {
      console.error('Error getting tenant by slug:', error);
      return null;
    }
  }

  /**
   * Get tenant by Firestore document ID
   * @param id Firestore document ID
   */
  private async getTenantById(id: string): Promise<Tenant | null> {
    try {
      const docRef = doc(this.firestore, 'tenants', id);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        return null;
      }

      const tenant = this.convertTenant(docSnap.id, docSnap.data());

      // Verify tenant is still active
      if (tenant.status !== 'active' && tenant.status !== 'trial') {
        return null;
      }

      return tenant;
    } catch (error) {
      console.error('Error getting tenant by ID:', error);
      return null;
    }
  }

  /**
   * Public method to get tenant subscription tier by ID
   * Used by shared gallery to determine branding display
   * @param id Tenant Firestore document ID
   * @returns Subscription tier or null if not found
   */
  async getSubscriptionTier(id: string): Promise<'basic' | 'premium' | 'enterprise' | null> {
    try {
      const docRef = doc(this.firestore, 'tenants', id);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        return null;
      }

      return docSnap.data()['subscriptionTier'] || 'basic';
    } catch (error) {
      console.error('Error getting tenant subscription tier:', error);
      return null;
    }
  }

  /**
   * Extract subdomain from hostname
   * Examples:
   * - tenant.yoursaas.com → 'tenant'
   * - www.yoursaas.com → null
   * - yoursaas.com → null
   * - localhost → null
   *
   * @param hostname Current hostname
   * @returns Subdomain or null
   */
  private extractSubdomain(hostname: string): string | null {
    // Skip localhost and IP addresses
    if (
      hostname.includes('localhost') ||
      hostname.includes('127.0.0.1') ||
      /^\d+\.\d+\.\d+\.\d+$/.test(hostname)
    ) {
      return null;
    }

    const parts = hostname.split('.');

    // Need at least 3 parts for subdomain (e.g., tenant.yoursaas.com)
    if (parts.length < 3) {
      return null;
    }

    // Skip 'www' subdomain
    const subdomain = parts[0];
    if (subdomain === 'www') {
      return null;
    }

    return subdomain;
  }

  /**
   * Set current tenant and cache in localStorage
   * @param tenant Tenant to set as current
   */
  private setTenant(tenant: Tenant): Tenant {
    this.currentTenant.set(tenant);
    localStorage.setItem('tenantId', tenant.id);
    this.loading.set(false);
    return tenant;
  }

  /**
   * Set platform context for anonymous users (no real tenant)
   * Used on localhost before login - shows platform landing page
   */
  private setPlatformContext(): Tenant {
    const platformTenant: Tenant = {
      id: 'platform',
      slug: 'platform',
      businessName: 'PhotoDeck',
      domain: 'photodeck.us',
      ownerEmail: 'platform@photodeck.us',
      ownerName: 'PhotoDeck Platform',
      contactEmail: 'support@photodeck.us',
      status: 'active',
      subscriptionTier: 'enterprise',
      isPlatformTenant: true,
      adminEmails: [],
      createdAt: new Date(),
      updatedAt: new Date()
    };

    this.currentTenant.set(platformTenant);
    // Don't cache in localStorage - this is just for anonymous viewing
    this.loading.set(false);

    console.log('[TenantService] Platform context set for anonymous user');
    return platformTenant;
  }

  /**
   * Convert Firestore document data to Tenant interface
   * Handles Timestamp conversion
   */
  private convertTenant(id: string, data: any): Tenant {
    return {
      id,
      slug: data.slug,
      businessName: data.businessName,
      domain: data.domain,
      subdomains: data.subdomains || [],
      ownerEmail: data.ownerEmail,
      ownerName: data.ownerName,
      contactEmail: data.contactEmail,
      contactPhone: data.contactPhone,
      status: data.status,
      subscriptionTier: data.subscriptionTier,
      adminEmails: data.adminEmails || [],
      themeId: data.themeId,
      features: data.features,
      isPlatformTenant: data.isPlatformTenant || false,
      trialExpiresAt: data.trialExpiresAt instanceof Timestamp
        ? data.trialExpiresAt.toDate()
        : data.trialExpiresAt,
      metadata: data.metadata,
      createdAt: data.createdAt instanceof Timestamp
        ? data.createdAt.toDate()
        : data.createdAt,
      updatedAt: data.updatedAt instanceof Timestamp
        ? data.updatedAt.toDate()
        : data.updatedAt,
      // Stripe subscription data
      stripe: data.stripe ? {
        customerId: data.stripe.customerId,
        subscriptionId: data.stripe.subscriptionId,
        subscriptionStatus: data.stripe.subscriptionStatus,
        currentPeriodEnd: data.stripe.currentPeriodEnd instanceof Timestamp
          ? data.stripe.currentPeriodEnd.toDate()
          : data.stripe.currentPeriodEnd,
        cancelAtPeriodEnd: data.stripe.cancelAtPeriodEnd,
        priceId: data.stripe.priceId,
        billingInterval: data.stripe.billingInterval,
        paymentMethodLast4: data.stripe.paymentMethodLast4,
        paymentMethodBrand: data.stripe.paymentMethodBrand,
        discount: data.stripe.discount ? {
          id: data.stripe.discount.id,
          couponId: data.stripe.discount.couponId,
          couponName: data.stripe.discount.couponName,
          promotionCode: data.stripe.discount.promotionCode,
          percentOff: data.stripe.discount.percentOff,
          amountOff: data.stripe.discount.amountOff,
          currency: data.stripe.discount.currency,
          duration: data.stripe.discount.duration,
          durationInMonths: data.stripe.discount.durationInMonths,
          start: data.stripe.discount.start instanceof Timestamp
            ? data.stripe.discount.start.toDate()
            : data.stripe.discount.start,
          end: data.stripe.discount.end instanceof Timestamp
            ? data.stripe.discount.end.toDate()
            : data.stripe.discount.end,
        } : undefined,
      } : undefined,
      paymentStatus: data.paymentStatus,
      gracePeriodEndsAt: data.gracePeriodEndsAt instanceof Timestamp
        ? data.gracePeriodEndsAt.toDate()
        : data.gracePeriodEndsAt,
      // Usage tracking data
      usage: data.usage ? {
        storageUsedBytes: data.usage.storageUsedBytes || 0,
        galleriesCount: data.usage.galleriesCount || 0,
        pagesCount: data.usage.pagesCount || 0,
        lastUpdatedAt: data.usage.lastUpdatedAt instanceof Timestamp
          ? data.usage.lastUpdatedAt.toDate()
          : data.usage.lastUpdatedAt,
        lastReconciledAt: data.usage.lastReconciledAt instanceof Timestamp
          ? data.usage.lastReconciledAt.toDate()
          : data.usage.lastReconciledAt,
      } : undefined,
      // Gallery categories
      galleryCategories: data.galleryCategories?.map((cat: any) => ({
        id: cat.id,
        name: cat.name,
        order: cat.order ?? 0,
        isDefault: cat.isDefault ?? false,
        isActive: cat.isActive ?? true,
      })) || undefined,
    };
  }

  /**
   * Refresh current tenant data from Firestore
   * Useful after subscription changes or other updates
   */
  async refreshTenant(): Promise<Tenant | null> {
    const currentId = this.currentTenant()?.id;
    if (!currentId) {
      return null;
    }

    this.loading.set(true);

    try {
      const docRef = doc(this.firestore, 'tenants', currentId);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        this.loading.set(false);
        return null;
      }

      const rawData = docSnap.data();
      console.log('[TenantService] Raw Firestore data stripe:', rawData['stripe']);

      const tenant = this.convertTenant(docSnap.id, rawData);
      this.currentTenant.set(tenant);
      this.loading.set(false);

      console.log('[TenantService] Tenant refreshed:', {
        id: tenant.id,
        subscriptionStatus: tenant.stripe?.subscriptionStatus,
        status: tenant.status,
        hasDiscount: !!tenant.stripe?.discount,
        discount: tenant.stripe?.discount,
      });

      return tenant;
    } catch (error) {
      console.error('Error refreshing tenant:', error);
      this.loading.set(false);
      return null;
    }
  }

  /**
   * Clear current tenant (useful for testing or tenant switching)
   */
  clearTenant(): void {
    this.currentTenant.set(null);
    localStorage.removeItem('tenantId');
    this.loading.set(false);
  }

  /**
   * Load and set tenant by ID (used by auth service after login)
   * Properly converts all fields including usage and gallery categories
   */
  async loadAndSetTenantById(tenantId: string): Promise<Tenant | null> {
    this.loading.set(true);

    try {
      const docRef = doc(this.firestore, 'tenants', tenantId);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        this.loading.set(false);
        return null;
      }

      const tenant = this.convertTenant(docSnap.id, docSnap.data());

      // Verify tenant is still active
      if (tenant.status !== 'active' && tenant.status !== 'trial') {
        console.warn('[TenantService] Tenant status is:', tenant.status, '- access denied');
        this.loading.set(false);
        return null;
      }

      return this.setTenant(tenant);
    } catch (error) {
      console.error('[TenantService] loadAndSetTenantById error:', error);
      this.loading.set(false);
      return null;
    }
  }

  /**
   * Check if a tenant is currently loaded
   */
  hasTenant(): boolean {
    return this.currentTenant() !== null;
  }

  /**
   * Get current tenant ID (shorthand)
   */
  getCurrentTenantId(): string | null {
    return this.currentTenant()?.id || null;
  }
}
