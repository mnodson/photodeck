import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore';
import { SubscriptionTier, BillingInterval, TIER_FEATURES } from '../stripe/stripe-service';
import { SAAS_DOMAIN, FIREBASE_WEB_API_KEY } from '../config';
import * as crypto from 'crypto';

/**
 * Signup metadata from Stripe checkout session
 */
export interface SignupMetadata {
  businessName: string;
  slug: string;
  ownerName: string;
  ownerEmail: string;
  tier: SubscriptionTier;
  interval: BillingInterval;
}

/**
 * Result of tenant provisioning
 */
export interface ProvisionResult {
  tenantId: string;
  userId: string;
  domain: string;
}

/**
 * Reserved slugs that cannot be used for tenant URLs
 */
const RESERVED_SLUGS = [
  'admin',
  'api',
  'app',
  'billing',
  'blog',
  'cdn',
  'contact',
  'dashboard',
  'docs',
  'documentation',
  'faq',
  'help',
  'home',
  'images',
  'login',
  'logout',
  'mail',
  'media',
  'panel',
  'photodeck',
  'platform',
  'pricing',
  'privacy',
  'register',
  'settings',
  'signup',
  'static',
  'status',
  'super-admin',
  'support',
  'terms',
  'test',
  'www',
];

/**
 * SignupService - Handles self-service tenant provisioning
 * Called from webhook after successful Stripe checkout
 */
export class SignupService {
  private db = getFirestore();
  private auth = getAuth();

  /**
   * Check if a slug is available for use
   */
  async isSlugAvailable(slug: string): Promise<{ available: boolean; reason?: string }> {
    // Validate format
    const slugRegex = /^[a-z0-9][a-z0-9-]*[a-z0-9]$|^[a-z0-9]$/;
    if (!slugRegex.test(slug)) {
      return {
        available: false,
        reason: 'Slug must contain only lowercase letters, numbers, and hyphens, and cannot start or end with a hyphen'
      };
    }

    // Check minimum length
    if (slug.length < 3) {
      return { available: false, reason: 'Slug must be at least 3 characters' };
    }

    // Check maximum length
    if (slug.length > 50) {
      return { available: false, reason: 'Slug must be 50 characters or less' };
    }

    // Check reserved slugs
    if (RESERVED_SLUGS.includes(slug.toLowerCase())) {
      return { available: false, reason: 'This URL is reserved' };
    }

    // Check if slug exists in database
    const tenantsRef = this.db.collection('tenants');
    const existingSlug = await tenantsRef.where('slug', '==', slug).limit(1).get();

    if (!existingSlug.empty) {
      return { available: false, reason: 'This URL is already taken' };
    }

    return { available: true };
  }

  /**
   * Check if an email is already registered as a tenant owner
   */
  async isEmailAvailable(email: string): Promise<{ available: boolean; reason?: string }> {
    const normalizedEmail = email.toLowerCase().trim();

    // Check if email exists as owner in tenants collection
    const tenantsRef = this.db.collection('tenants');
    const existingOwner = await tenantsRef
      .where('ownerEmail', '==', normalizedEmail)
      .limit(1)
      .get();

    if (!existingOwner.empty) {
      return { available: false, reason: 'This email is already registered' };
    }

    // Check if Firebase Auth user exists
    try {
      await this.auth.getUserByEmail(normalizedEmail);
      return { available: false, reason: 'This email is already registered' };
    } catch {
      // User doesn't exist, which is what we want
    }

    return { available: true };
  }

  /**
   * Provision a new tenant after successful Stripe checkout
   * This is the main entry point called from the webhook handler
   */
  async provisionTenantFromSignup(
    metadata: SignupMetadata,
    stripeCustomerId: string,
    subscriptionId: string
  ): Promise<ProvisionResult> {
    const { businessName, slug, ownerName, ownerEmail, tier, interval } = metadata;
    const normalizedEmail = ownerEmail.toLowerCase().trim();
    const domain = `${slug}.${SAAS_DOMAIN}`;

    console.log(`Provisioning tenant for ${businessName} (${slug})`);

    // Double-check slug availability (should be checked before checkout, but verify)
    const slugCheck = await this.isSlugAvailable(slug);
    if (!slugCheck.available) {
      throw new Error(`Slug "${slug}" is not available: ${slugCheck.reason}`);
    }

    // 1. Create Firebase Auth user with temporary password
    const tempPassword = this.generateSecurePassword();
    let userId: string;

    try {
      const userRecord = await this.auth.createUser({
        email: normalizedEmail,
        password: tempPassword,
        displayName: ownerName,
        emailVerified: false, // Will verify via password reset
      });
      userId = userRecord.uid;
      console.log(`Created Firebase Auth user: ${userId}`);
    } catch (error: unknown) {
      // If user already exists, get their UID
      if ((error as { code?: string }).code === 'auth/email-already-exists') {
        const existingUser = await this.auth.getUserByEmail(normalizedEmail);
        userId = existingUser.uid;
        console.log(`Using existing Firebase Auth user: ${userId}`);
      } else {
        throw error;
      }
    }

    // 2. Create tenant document
    const tenantData = {
      // Core identity
      slug,
      businessName,
      domain,
      userId, // Links to Firebase Auth user

      // Owner info
      ownerEmail: normalizedEmail,
      ownerName,
      contactEmail: normalizedEmail,
      adminEmails: [normalizedEmail],

      // Status
      status: 'trial' as const,
      subscriptionTier: tier,
      features: TIER_FEATURES[tier],

      // Stripe data
      stripe: {
        customerId: stripeCustomerId,
        subscriptionId,
        subscriptionStatus: 'trialing',
        billingInterval: interval,
      },
      paymentStatus: 'current' as const,

      // Usage tracking (initialized to zero)
      usage: {
        storageBytes: 0,
        galleryCount: 0,
        pageCount: 0,
      },

      // Metadata
      isPlatformTenant: false,
      galleryCategories: [],
      metadata: {
        timezone: 'America/New_York',
        language: 'en',
      },

      // Timestamps
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    };

    const tenantsRef = this.db.collection('tenants');
    const tenantDocRef = await tenantsRef.add(tenantData);
    const tenantId = tenantDocRef.id;
    console.log(`Created tenant document: ${tenantId}`);

    // 3. Create default theme
    await this.createDefaultTheme(tenantId, businessName);

    // 4. Create default pages (Home, About, Contact)
    await this.createDefaultPages(tenantId);

    // 5. Send password reset email so user can set their password
    await this.sendPasswordSetupEmail(normalizedEmail);

    console.log(`Tenant provisioning complete: ${tenantId} (${slug}.${SAAS_DOMAIN})`);

    return {
      tenantId,
      userId,
      domain,
    };
  }

  /**
   * Generate a cryptographically secure random password
   */
  private generateSecurePassword(): string {
    return crypto.randomBytes(32).toString('base64');
  }

  /**
   * Create default theme for the tenant
   */
  private async createDefaultTheme(tenantId: string, businessName: string): Promise<void> {
    const themeRef = this.db.collection('tenant-themes').doc(tenantId);
    await themeRef.set({
      tenantId,
      presetThemeId: 'midnight-purple', // Default theme
      colors: {},
      seo: {
        title: businessName,
        description: '',
      },
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    });
    console.log(`Created default theme for tenant: ${tenantId}`);
  }

  /**
   * Create default core pages for the tenant (Home, About, Contact)
   */
  private async createDefaultPages(tenantId: string): Promise<void> {
    const pageLayoutsRef = this.db.collection('page-layouts');
    const now = Timestamp.now();

    const defaultPages = [
      {
        tenantId,
        pageType: 'home',
        pageSlug: 'home',
        pageName: 'Home',
        isCorePage: true,
        isActive: true,
        status: 'published',
        version: 1,
        publishedVersion: 1,
        settings: {
          contentWidth: '1200px',
          verticalAlignment: 'start',
        },
        sections: [],
        createdAt: now,
        updatedAt: now,
        publishedAt: now,
      },
      {
        tenantId,
        pageType: 'about',
        pageSlug: 'about',
        pageName: 'About',
        isCorePage: true,
        isActive: true,
        status: 'published',
        version: 1,
        publishedVersion: 1,
        settings: {
          contentWidth: '900px',
          verticalAlignment: 'start',
        },
        sections: [],
        createdAt: now,
        updatedAt: now,
        publishedAt: now,
      },
      {
        tenantId,
        pageType: 'contact',
        pageSlug: 'contact',
        pageName: 'Contact',
        isCorePage: true,
        isActive: true,
        status: 'published',
        version: 1,
        publishedVersion: 1,
        settings: {
          contentWidth: '900px',
          verticalAlignment: 'start',
        },
        sections: [],
        createdAt: now,
        updatedAt: now,
        publishedAt: now,
      },
    ];

    for (const page of defaultPages) {
      await pageLayoutsRef.add(page);
    }

    console.log(`Created ${defaultPages.length} default pages for tenant: ${tenantId}`);
  }

  /**
   * Send password setup email via Firebase Auth REST API
   * This uses Firebase's built-in email templates (customizable in Firebase Console)
   */
  private async sendPasswordSetupEmail(email: string): Promise<void> {
    try {
      // Use Firebase Auth REST API to send password reset email
      // This triggers Firebase's built-in email with customizable templates
      const response = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${FIREBASE_WEB_API_KEY}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            requestType: 'PASSWORD_RESET',
            email: email,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || 'Failed to send password reset email');
      }

      console.log(`Password reset email sent to ${email} via Firebase Auth`);

    } catch (error) {
      console.error('Error sending password setup email:', error);
      // Don't throw - tenant is created, user can use "forgot password" if needed
    }
  }

  /**
   * Generate slug suggestions when the requested slug is taken
   */
  async generateSlugSuggestions(baseSlug: string): Promise<string[]> {
    const suggestions: string[] = [];
    const suffixes = ['studio', 'photo', 'pics', 'images', 'gallery'];

    // Try adding common suffixes
    for (const suffix of suffixes) {
      const suggestion = `${baseSlug}-${suffix}`;
      const check = await this.isSlugAvailable(suggestion);
      if (check.available) {
        suggestions.push(suggestion);
        if (suggestions.length >= 3) break;
      }
    }

    // If still need more, try numbers
    if (suggestions.length < 3) {
      for (let i = 1; i <= 10 && suggestions.length < 3; i++) {
        const suggestion = `${baseSlug}${i}`;
        const check = await this.isSlugAvailable(suggestion);
        if (check.available) {
          suggestions.push(suggestion);
        }
      }
    }

    return suggestions;
  }
}
