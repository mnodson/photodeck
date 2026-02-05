import { Timestamp } from '@angular/fire/firestore';
import { GalleryCategory, GalleryLayoutConfig } from './gallery.model';

/**
 * Stripe subscription status
 */
export type StripeSubscriptionStatus =
  | 'active'
  | 'past_due'
  | 'unpaid'
  | 'canceled'
  | 'incomplete'
  | 'incomplete_expired'
  | 'trialing'
  | 'paused';

/**
 * Payment status for tenant
 */
export type PaymentStatus = 'current' | 'past_due' | 'unpaid' | 'grace_period';

/**
 * Billing interval
 */
export type BillingInterval = 'month' | 'year';

/**
 * Active discount/coupon on a subscription
 */
export interface StripeDiscount {
  /** Discount ID from Stripe */
  id: string;

  /** Coupon ID */
  couponId: string;

  /** Coupon display name */
  couponName: string;

  /** Promotion code used (if applicable) */
  promotionCode?: string;

  /** Percentage discount (e.g., 25 for 25% off) */
  percentOff?: number;

  /** Fixed amount discount in cents */
  amountOff?: number;

  /** Currency for fixed amount discount */
  currency?: string;

  /** How long the discount lasts */
  duration: 'once' | 'repeating' | 'forever';

  /** Number of months for repeating discounts */
  durationInMonths?: number;

  /** When the discount started */
  start?: Date | Timestamp;

  /** When the discount ends (for repeating) */
  end?: Date | Timestamp;
}

/**
 * Stripe data stored on tenant
 */
export interface TenantStripeData {
  /** Stripe Customer ID */
  customerId: string;

  /** Active subscription ID */
  subscriptionId?: string;

  /** Subscription status */
  subscriptionStatus?: StripeSubscriptionStatus;

  /** Current billing period end */
  currentPeriodEnd?: Date | Timestamp;

  /** Whether subscription cancels at period end */
  cancelAtPeriodEnd?: boolean;

  /** Current price ID */
  priceId?: string;

  /** Billing interval */
  billingInterval?: BillingInterval;

  /** Last 4 digits of payment method */
  paymentMethodLast4?: string;

  /** Payment method brand */
  paymentMethodBrand?: string;

  /** Active discount/coupon on subscription */
  discount?: StripeDiscount;
}

/**
 * Domain verification status
 */
export type DomainStatus =
  | 'pending'      // Domain added, waiting for DNS verification
  | 'verifying'    // DNS records detected, SSL being provisioned
  | 'active'       // Domain fully active with SSL
  | 'failed'       // Verification failed
  | 'expired';     // SSL certificate expired

/**
 * Custom domain configuration for a tenant
 */
export interface DomainConfig {
  /** The custom domain (e.g., 'smithphotography.com') */
  hostname: string;

  /** Current verification/provisioning status */
  status: DomainStatus;

  /** Cloudflare custom hostname ID (for API operations) */
  cloudflareHostnameId?: string;

  /** Required DNS records for verification */
  verificationRecords?: {
    /** CNAME record target */
    cname?: {
      name: string;
      target: string;
    };
    /** TXT record for ownership verification */
    txt?: {
      name: string;
      value: string;
    };
  };

  /** SSL certificate status */
  ssl?: {
    status: 'pending' | 'active' | 'expired';
    expiresAt?: Date | Timestamp;
  };

  /** Error message if status is 'failed' */
  errorMessage?: string;

  /** When the domain was added */
  createdAt: Date | Timestamp;

  /** Last status update */
  updatedAt: Date | Timestamp;

  /** Last verification check */
  lastCheckedAt?: Date | Timestamp;
}

/**
 * Represents a photographer/business tenant in the multi-tenant system
 */
export interface Tenant {
  /** Firestore document ID */
  id: string;

  /** Firebase Auth UID - links tenant to their authentication user (one-to-one) */
  userId?: string;

  /** URL-friendly identifier (e.g., 'recreate-studio') */
  slug: string;

  /** Display name for the business */
  businessName: string;

  /** Primary custom domain (e.g., 'johndoe.com') */
  domain: string;

  /** Alternative domains/subdomains */
  subdomains?: string[];

  /** Custom domain configuration (Premium/Enterprise tier only) */
  customDomainConfig?: DomainConfig;

  /** Primary photographer/owner email */
  ownerEmail: string;

  /** Owner's full name */
  ownerName: string;

  /** Contact email (may differ from owner) */
  contactEmail: string;

  /** Contact phone number */
  contactPhone?: string;

  /** Current tenant status */
  status: 'active' | 'inactive' | 'trial' | 'suspended';

  /** Subscription tier */
  subscriptionTier: 'basic' | 'premium' | 'enterprise';

  /** Email allowlist for admin access to this tenant */
  adminEmails: string[];

  /** Reference to tenant-theme document (optional) */
  themeId?: string;

  /** Feature flags and limits */
  features?: {
    maxGalleries: number;
    maxStorageGB: number;
    maxPages?: number; // Custom page limit (defaults: basic=3, premium=10, enterprise=50)
    customDomain: boolean;
    analyticsEnabled: boolean;
    promotionsEnabled: boolean;
    instagramIntegration?: boolean; // Enterprise tier only
    superAdminAccess?: boolean; // Platform tenant only
  };

  /** Whether this is the platform tenant (shows marketing landing page) */
  isPlatformTenant?: boolean;

  /** Trial expiration date (if applicable) */
  trialExpiresAt?: Date | Timestamp;

  /** Stripe payment integration data */
  stripe?: TenantStripeData;

  /** Payment status */
  paymentStatus?: PaymentStatus;

  /** Grace period end date (when access will be suspended) */
  gracePeriodEndsAt?: Date | Timestamp;

  /** Real-time usage tracking */
  usage?: TenantUsage;

  /** Gallery categories for organizing client galleries */
  galleryCategories?: GalleryCategory[];

  /** Tenant metadata */
  metadata?: {
    timezone?: string;
    language?: string;
    businessType?: string;
  };

  /** Creation timestamp */
  createdAt: Date | Timestamp;

  /** Last update timestamp */
  updatedAt: Date | Timestamp;
}

/**
 * Theme configuration for a tenant
 */
export interface TenantTheme {
  /** Firestore document ID (usually matches tenantId) */
  id: string;

  /** Reference to parent tenant */
  tenantId: string;

  /** Selected preset theme ID (e.g., 'midnight-purple', 'clean-white') */
  presetThemeId?: string;

  /** Logo configuration */
  logo?: {
    /** Primary logo URL */
    url: string;
    /** Dark mode variant URL */
    darkUrl?: string;
    /** Logo width in pixels */
    width?: number;
    /** Logo height in pixels */
    height?: number;
  };

  /** Favicon configuration */
  favicon?: {
    /** Favicon URL */
    url: string;
    /** MIME type (e.g., 'image/png', 'image/x-icon') */
    type: string;
  };

  /** Color palette - maps to CSS variables (applies to public site only) */
  colors: {
    // Brand Colors
    /** Primary brand color (--primary-purple) */
    primaryPurple?: string;
    /** Secondary brand color (--secondary-purple) */
    secondaryPurple?: string;
    /** Light accent color (--light-purple) */
    lightPurple?: string;
    /** Muted accent color (--muted-purple) */
    mutedPurple?: string;

    // Background Colors
    /** Page background (--dark-bg) */
    darkBg?: string;
    /** Card/surface background (--dark-surface) */
    darkSurface?: string;
    /** Alternate surface background (--dark-surface-alt) */
    darkSurfaceAlt?: string;

    // Navigation Colors
    /** Navigation background (--nav-bg) */
    navBg?: string;
    /** Navigation link color (--nav-link) */
    navLink?: string;
    /** Navigation link hover color (--nav-link-hover) */
    navLinkHover?: string;
    /** Navigation active link color (--nav-link-active) */
    navLinkActive?: string;

    // Text Colors
    /** Primary text color (--text-light) */
    textLight?: string;
    /** Muted/secondary text color (--text-muted) */
    textMuted?: string;

    // Button Colors
    /** Primary button background (--btn-primary-bg) */
    btnPrimaryBg?: string;
    /** Primary button text (--btn-primary-text) */
    btnPrimaryText?: string;

    // Gradients
    /** Primary gradient (--gradient-primary) */
    gradientPrimary?: string;
    /** Text gradient (--gradient-text) */
    gradientText?: string;
  };

  /** Typography configuration */
  fonts?: {
    /** Primary font (body text) */
    primary?: {
      /** Font family name */
      family: string;
      /** Google Fonts import URL */
      googleFontsUrl?: string;
      /** Font weights to load */
      weights?: number[];
    };
    /** Decorative font (headings, special text) */
    decorative?: {
      /** Font family name */
      family: string;
      /** Google Fonts import URL */
      googleFontsUrl?: string;
      /** Font weights to load */
      weights?: number[];
    };
  };

  /** Custom CSS to inject */
  customCss?: string;

  /** Layout preferences */
  layout?: {
    /** Navigation style variant */
    navigationStyle?: 'default' | 'minimal' | 'sidebar';
    /** Hero image URL for home page */
    heroImageUrl?: string;
  };

  /** Portfolio gallery layout preferences */
  portfolioLayout?: GalleryLayoutConfig;

  /** SEO metadata */
  seo?: {
    /** Site title for <title> tag */
    title: string;
    /** Meta description */
    description: string;
    /** Meta keywords */
    keywords?: string[];
    /** Open Graph image URL */
    ogImage?: string;
  };

  /** Social media links */
  social?: {
    instagram?: string;
    facebook?: string;
    pinterest?: string;
    twitter?: string;
    website?: string;
  };

  /** Creation timestamp */
  createdAt: Date | Timestamp;

  /** Last update timestamp */
  updatedAt: Date | Timestamp;
}

/**
 * User role enumeration
 */
export enum UserRole {
  /** Platform super administrator */
  SUPER_ADMIN = 'super-admin',
  /** Tenant administrator (photographer) */
  TENANT_ADMIN = 'tenant-admin',
  /** Tenant user (future: staff, editors) */
  TENANT_USER = 'tenant-user'
}

/**
 * User profile with role and tenant context
 */
export interface UserProfile {
  /** Firebase Auth UID */
  uid: string;

  /** User email */
  email: string;

  /** User role */
  role: UserRole;

  /** Tenant ID (null for super admins) */
  tenantId?: string;

  /** Multiple tenant access (future multi-tenant support) */
  tenantIds?: string[];

  /** Additional permissions */
  permissions?: string[];
}

/**
 * Super admin user in super-admins collection
 */
export interface SuperAdmin {
  /** Firestore document ID (usually Firebase Auth UID) */
  id: string;

  /** Admin email address */
  email: string;

  /** Admin full name */
  name: string;

  /** Admin permissions */
  permissions: {
    canCreateTenants: boolean;
    canDeleteTenants: boolean;
    canViewAllAnalytics: boolean;
    canManageBilling: boolean;
  };

  /** Creation timestamp */
  createdAt: Date | Timestamp;
}

/**
 * Tenant statistics (for admin dashboards)
 */
export interface TenantStats {
  /** Total number of galleries */
  totalGalleries: number;

  /** Active galleries count */
  activeGalleries: number;

  /** Total gallery views */
  totalViews: number;

  /** Total contact messages */
  totalMessages: number;

  /** Unread messages count */
  unreadMessages: number;

  /** Total portfolio images */
  totalImages: number;

  /** Active promotions count */
  activePromotions: number;

  /** Storage usage in bytes */
  storageUsedBytes?: number;
}

/**
 * Real-time usage tracking stored on tenant document
 */
export interface TenantUsage {
  /** Total storage used in bytes */
  storageUsedBytes: number;

  /** Number of active galleries */
  galleriesCount: number;

  /** Number of custom pages */
  pagesCount: number;

  /** Last time usage was updated */
  lastUpdatedAt: Date | Timestamp;

  /** Last time a full reconciliation was performed */
  lastReconciledAt?: Date | Timestamp;
}

/**
 * Single usage metric with limit comparison
 */
export interface UsageMetric {
  /** Current usage value */
  used: number;

  /** Maximum allowed (from tier) */
  limit: number;

  /** Percentage used (0-100) */
  percentage: number;

  /** Status based on percentage thresholds */
  status: 'normal' | 'warning' | 'critical';
}

/**
 * Computed usage status for all tracked metrics
 */
export interface UsageStatus {
  storage: UsageMetric;
  galleries: UsageMetric;
  pages: UsageMetric;
}

/**
 * Data transfer object for creating a new tenant
 */
export interface CreateTenantRequest {
  userId?: string; // Firebase Auth UID (created during tenant creation)
  slug: string;
  businessName: string;
  domain: string;
  ownerEmail: string;
  ownerName: string;
  contactEmail: string;
  contactPhone?: string;
  status: 'active' | 'trial';
  subscriptionTier: 'basic' | 'premium' | 'enterprise';
  adminEmails: string[];
}

/**
 * Data transfer object for updating tenant theme
 */
export interface UpdateThemeRequest {
  colors?: Partial<TenantTheme['colors']>;
  fonts?: Partial<TenantTheme['fonts']>;
  customCss?: string;
  seo?: Partial<TenantTheme['seo']>;
  social?: Partial<TenantTheme['social']>;
}

/**
 * Request to add a custom domain for a tenant
 */
export interface AddCustomDomainRequest {
  tenantId: string;
  hostname: string;
}

/**
 * Response from adding a custom domain
 */
export interface AddCustomDomainResponse {
  success: boolean;
  domainConfig?: DomainConfig;
  error?: string;
}

/**
 * Request to verify/check domain status
 */
export interface VerifyDomainRequest {
  tenantId: string;
  hostname: string;
}

/**
 * Response from domain verification check
 */
export interface VerifyDomainResponse {
  success: boolean;
  status: DomainStatus;
  ssl?: {
    status: 'pending' | 'active' | 'expired';
  };
  error?: string;
}

/**
 * Request to remove a custom domain
 */
export interface RemoveCustomDomainRequest {
  tenantId: string;
  hostname: string;
}

/**
 * Feature limits by subscription tier
 * IMPORTANT: Keep in sync with payment.model.ts TIER_LIMITS
 */
export const TIER_FEATURES: Record<Tenant['subscriptionTier'], {
  maxGalleries: number;
  maxStorageGB: number;
  maxPages: number;
  customDomain: boolean;
  analyticsEnabled: boolean;
  analyticsPro: boolean;
  promotionsEnabled: boolean;
  lightroomIntegration: boolean;
  instagramIntegration: boolean;
}> = {
  basic: {
    maxGalleries: 5,
    maxStorageGB: 2,
    maxPages: 3,
    customDomain: false,
    analyticsEnabled: true,
    analyticsPro: false,
    promotionsEnabled: false,
    lightroomIntegration: false,
    instagramIntegration: false,
  },
  premium: {
    maxGalleries: 25,
    maxStorageGB: 15,
    maxPages: 15,
    customDomain: true,
    analyticsEnabled: true,
    analyticsPro: true,
    promotionsEnabled: true,
    lightroomIntegration: true,
    instagramIntegration: false,
  },
  enterprise: {
    maxGalleries: 100,
    maxStorageGB: 50,
    maxPages: 50,
    customDomain: true,
    analyticsEnabled: true,
    analyticsPro: true,
    promotionsEnabled: true,
    lightroomIntegration: true,
    instagramIntegration: true,
  },
};
