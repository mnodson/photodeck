import { onCall, onRequest, HttpsError } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import {
  cloudflareApiToken,
  cloudflareZoneId,
  SAAS_DOMAIN,
  FIREBASE_HOSTING_SITE_ID,
  stripeSecretKey,
  stripeWebhookSecret,
  STRIPE_PRICES,
  TRIAL_PERIOD_DAYS,
  APP_URL,
} from './config';
import { CloudflareService } from './cloudflare-service';
import { StripeService, SubscriptionTier, BillingInterval } from './stripe/stripe-service';
import { SignupService } from './signup/signup-service';

// Initialize Firebase Admin
initializeApp();

const db = getFirestore();

/**
 * Subscription tiers that allow custom domains
 */
const CUSTOM_DOMAIN_TIERS = ['premium', 'enterprise'];

/**
 * Validate hostname format
 */
function isValidHostname(hostname: string): boolean {
  const hostnameRegex =
    /^(?!:\/\/)([a-zA-Z0-9-_]+\.)*[a-zA-Z0-9][a-zA-Z0-9-_]+\.[a-zA-Z]{2,11}$/;
  return hostnameRegex.test(hostname);
}

/**
 * Check if user has access to the tenant
 */
async function validateTenantAccess(
  tenantId: string,
  userEmail: string
): Promise<{
  valid: boolean;
  tenant?: FirebaseFirestore.DocumentData;
  error?: string;
}> {
  const tenantDoc = await db.collection('tenants').doc(tenantId).get();

  if (!tenantDoc.exists) {
    return { valid: false, error: 'Tenant not found' };
  }

  const tenant = tenantDoc.data()!;

  // Check if user is owner or admin
  const isOwner = tenant.ownerEmail === userEmail;
  const isAdmin = tenant.adminEmails?.includes(userEmail);

  // Check super admin status
  const superAdminDoc = await db
    .collection('super-admins')
    .where('email', '==', userEmail)
    .limit(1)
    .get();
  const isSuperAdmin = !superAdminDoc.empty;

  if (!isOwner && !isAdmin && !isSuperAdmin) {
    return { valid: false, error: 'Access denied to this tenant' };
  }

  return { valid: true, tenant };
}

/**
 * Add a custom domain for a tenant
 * Only available for Premium and Enterprise tiers
 */
export const addCustomDomain = onCall(
  {
    secrets: [cloudflareApiToken, cloudflareZoneId],
    enforceAppCheck: false, // Set to true in production with App Check
  },
  async (request) => {
    // Verify authentication
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { tenantId, hostname } = request.data as {
      tenantId: string;
      hostname: string;
    };

    // Validate input
    if (!tenantId || !hostname) {
      throw new HttpsError(
        'invalid-argument',
        'tenantId and hostname are required'
      );
    }

    // Validate hostname format
    const normalizedHostname = hostname.toLowerCase().trim();
    if (!isValidHostname(normalizedHostname)) {
      throw new HttpsError('invalid-argument', 'Invalid hostname format');
    }

    // Prevent adding subdomains of our own SaaS domain
    if (normalizedHostname.endsWith(`.${SAAS_DOMAIN}`)) {
      throw new HttpsError(
        'invalid-argument',
        `Cannot add subdomains of ${SAAS_DOMAIN}. Use the basic tier subdomain instead.`
      );
    }

    // Validate tenant access
    const userEmail = request.auth.token.email;
    if (!userEmail) {
      throw new HttpsError('unauthenticated', 'User email not found');
    }

    const { valid, tenant, error } = await validateTenantAccess(
      tenantId,
      userEmail
    );
    if (!valid || !tenant) {
      throw new HttpsError('permission-denied', error || 'Access denied');
    }

    // Check subscription tier
    if (!CUSTOM_DOMAIN_TIERS.includes(tenant.subscriptionTier)) {
      throw new HttpsError(
        'failed-precondition',
        `Custom domains are only available for Premium and Enterprise tiers. Current tier: ${tenant.subscriptionTier}`
      );
    }

    // Check if tenant already has a custom domain configured
    if (tenant.customDomainConfig?.hostname) {
      throw new HttpsError(
        'already-exists',
        `Tenant already has a custom domain configured: ${tenant.customDomainConfig.hostname}. Remove it first before adding a new one.`
      );
    }

    // Check if hostname is already in use by another tenant
    const existingTenant = await db
      .collection('tenants')
      .where('customDomainConfig.hostname', '==', normalizedHostname)
      .limit(1)
      .get();

    if (!existingTenant.empty) {
      throw new HttpsError(
        'already-exists',
        'This domain is already in use by another tenant'
      );
    }

    try {
      // Initialize Cloudflare service
      const cloudflare = new CloudflareService(
        cloudflareApiToken.value(),
        cloudflareZoneId.value()
      );

      // Check if hostname already exists in Cloudflare
      const existingHostname =
        await cloudflare.findCustomHostnameByName(normalizedHostname);

      if (existingHostname) {
        // If it exists and is active, it might be from another account
        if (
          existingHostname.status === 'active' ||
          existingHostname.status === 'pending'
        ) {
          throw new HttpsError(
            'already-exists',
            'This domain is already configured in Cloudflare'
          );
        }
        // If deleted or moved, we can re-add it
        await cloudflare.deleteCustomHostname(existingHostname.id);
      }

      // Add custom hostname to Cloudflare
      const cfHostname =
        await cloudflare.addCustomHostname(normalizedHostname);

      // Build verification records
      const verificationRecords: {
        cname?: { name: string; target: string };
        txt?: { name: string; value: string };
      } = {
        cname: {
          name: normalizedHostname,
          target: `${SAAS_DOMAIN}`,
        },
      };

      // Add TXT verification if provided by Cloudflare
      if (cfHostname.ownership_verification) {
        verificationRecords.txt = {
          name: cfHostname.ownership_verification.name,
          value: cfHostname.ownership_verification.value,
        };
      }

      // Create domain config
      const domainConfig = {
        hostname: normalizedHostname,
        status: CloudflareService.mapToDomainStatus(cfHostname),
        cloudflareHostnameId: cfHostname.id,
        verificationRecords,
        ssl: {
          status: CloudflareService.mapToSslStatus(cfHostname.ssl.status),
        },
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      };

      // Update tenant with domain config
      await db.collection('tenants').doc(tenantId).update({
        customDomainConfig: domainConfig,
        updatedAt: FieldValue.serverTimestamp(),
      });

      return {
        success: true,
        domainConfig: {
          ...domainConfig,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      };
    } catch (err) {
      console.error('Error adding custom domain:', err);

      if (err instanceof HttpsError) {
        throw err;
      }

      throw new HttpsError(
        'internal',
        `Failed to add custom domain: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    }
  }
);

/**
 * Check/refresh domain verification status
 */
export const verifyDomain = onCall(
  {
    secrets: [cloudflareApiToken, cloudflareZoneId],
    enforceAppCheck: false,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { tenantId } = request.data as { tenantId: string };

    if (!tenantId) {
      throw new HttpsError('invalid-argument', 'tenantId is required');
    }

    const userEmail = request.auth.token.email;
    if (!userEmail) {
      throw new HttpsError('unauthenticated', 'User email not found');
    }

    const { valid, tenant, error } = await validateTenantAccess(
      tenantId,
      userEmail
    );
    if (!valid || !tenant) {
      throw new HttpsError('permission-denied', error || 'Access denied');
    }

    if (!tenant.customDomainConfig?.cloudflareHostnameId) {
      throw new HttpsError(
        'not-found',
        'No custom domain configured for this tenant'
      );
    }

    try {
      const cloudflare = new CloudflareService(
        cloudflareApiToken.value(),
        cloudflareZoneId.value()
      );

      // Get current status from Cloudflare
      const cfHostname = await cloudflare.getCustomHostname(
        tenant.customDomainConfig.cloudflareHostnameId
      );

      const newStatus = CloudflareService.mapToDomainStatus(cfHostname);
      const newSslStatus = CloudflareService.mapToSslStatus(
        cfHostname.ssl.status
      );

      // Update tenant with new status
      await db.collection('tenants').doc(tenantId).update({
        'customDomainConfig.status': newStatus,
        'customDomainConfig.ssl.status': newSslStatus,
        'customDomainConfig.lastCheckedAt': FieldValue.serverTimestamp(),
        'customDomainConfig.updatedAt': FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      // If domain is now active, also update the main domain field
      if (newStatus === 'active') {
        await db.collection('tenants').doc(tenantId).update({
          domain: tenant.customDomainConfig.hostname,
        });
      }

      return {
        success: true,
        status: newStatus,
        ssl: {
          status: newSslStatus,
        },
      };
    } catch (err) {
      console.error('Error verifying domain:', err);

      if (err instanceof HttpsError) {
        throw err;
      }

      throw new HttpsError(
        'internal',
        `Failed to verify domain: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    }
  }
);

/**
 * Remove a custom domain from a tenant
 */
export const removeCustomDomain = onCall(
  {
    secrets: [cloudflareApiToken, cloudflareZoneId],
    enforceAppCheck: false,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { tenantId } = request.data as { tenantId: string };

    if (!tenantId) {
      throw new HttpsError('invalid-argument', 'tenantId is required');
    }

    const userEmail = request.auth.token.email;
    if (!userEmail) {
      throw new HttpsError('unauthenticated', 'User email not found');
    }

    const { valid, tenant, error } = await validateTenantAccess(
      tenantId,
      userEmail
    );
    if (!valid || !tenant) {
      throw new HttpsError('permission-denied', error || 'Access denied');
    }

    if (!tenant.customDomainConfig?.cloudflareHostnameId) {
      throw new HttpsError(
        'not-found',
        'No custom domain configured for this tenant'
      );
    }

    try {
      const cloudflare = new CloudflareService(
        cloudflareApiToken.value(),
        cloudflareZoneId.value()
      );

      // Delete from Cloudflare
      await cloudflare.deleteCustomHostname(
        tenant.customDomainConfig.cloudflareHostnameId
      );

      // Remove domain config from tenant
      await db.collection('tenants').doc(tenantId).update({
        customDomainConfig: FieldValue.delete(),
        // Reset domain to slug-based subdomain
        domain: `${tenant.slug}.${SAAS_DOMAIN}`,
        updatedAt: FieldValue.serverTimestamp(),
      });

      return {
        success: true,
      };
    } catch (err) {
      console.error('Error removing custom domain:', err);

      if (err instanceof HttpsError) {
        throw err;
      }

      throw new HttpsError(
        'internal',
        `Failed to remove custom domain: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    }
  }
);

/**
 * Create subdomain DNS record in Cloudflare
 * Called during tenant creation to set up the subdomain routing
 */
export const createSubdomainDns = onCall(
  {
    secrets: [cloudflareApiToken, cloudflareZoneId],
    enforceAppCheck: false,
  },
  async (request) => {
    // Verify authentication
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { tenantId, slug } = request.data as {
      tenantId: string;
      slug: string;
    };

    // Validate input
    if (!tenantId || !slug) {
      throw new HttpsError(
        'invalid-argument',
        'tenantId and slug are required'
      );
    }

    // Validate slug format
    const slugRegex = /^[a-z0-9-]+$/;
    if (!slugRegex.test(slug)) {
      throw new HttpsError(
        'invalid-argument',
        'Invalid slug format. Use lowercase letters, numbers, and hyphens only.'
      );
    }

    const userEmail = request.auth.token.email;
    if (!userEmail) {
      throw new HttpsError('unauthenticated', 'User email not found');
    }

    // Check if user is super admin (only super admins can create tenants)
    const superAdminDoc = await db
      .collection('super-admins')
      .where('email', '==', userEmail)
      .limit(1)
      .get();

    if (superAdminDoc.empty) {
      throw new HttpsError(
        'permission-denied',
        'Only super admins can create subdomain DNS records'
      );
    }

    try {
      // Initialize Cloudflare service
      const cloudflare = new CloudflareService(
        cloudflareApiToken.value(),
        cloudflareZoneId.value()
      );

      // Create the subdomain DNS records (A record + TXT for hosting verification)
      const dnsRecord = await cloudflare.createSubdomainRecord(slug, true, FIREBASE_HOSTING_SITE_ID);

      console.log(`Created DNS records for ${slug}.${SAAS_DOMAIN}:`, dnsRecord);

      // Update tenant with DNS record info
      await db.collection('tenants').doc(tenantId).update({
        subdomainDnsRecord: {
          id: dnsRecord.id,
          name: dnsRecord.name,
          type: dnsRecord.type,
          content: dnsRecord.content,
          proxied: dnsRecord.proxied,
          createdAt: FieldValue.serverTimestamp(),
        },
        updatedAt: FieldValue.serverTimestamp(),
      });

      return {
        success: true,
        dnsRecord: {
          id: dnsRecord.id,
          name: dnsRecord.name,
          type: dnsRecord.type,
          content: dnsRecord.content,
          proxied: dnsRecord.proxied,
        },
      };
    } catch (err) {
      console.error('Error creating subdomain DNS record:', err);

      if (err instanceof HttpsError) {
        throw err;
      }

      throw new HttpsError(
        'internal',
        `Failed to create subdomain DNS: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    }
  }
);

/**
 * Delete subdomain DNS record from Cloudflare
 * Called when deleting a tenant
 */
export const deleteSubdomainDns = onCall(
  {
    secrets: [cloudflareApiToken, cloudflareZoneId],
    enforceAppCheck: false,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { slug } = request.data as { slug: string };

    if (!slug) {
      throw new HttpsError('invalid-argument', 'slug is required');
    }

    const userEmail = request.auth.token.email;
    if (!userEmail) {
      throw new HttpsError('unauthenticated', 'User email not found');
    }

    // Check if user is super admin
    const superAdminDoc = await db
      .collection('super-admins')
      .where('email', '==', userEmail)
      .limit(1)
      .get();

    if (superAdminDoc.empty) {
      throw new HttpsError(
        'permission-denied',
        'Only super admins can delete subdomain DNS records'
      );
    }

    try {
      const cloudflare = new CloudflareService(
        cloudflareApiToken.value(),
        cloudflareZoneId.value()
      );

      const deleted = await cloudflare.deleteSubdomainRecord(slug);

      return {
        success: true,
        deleted,
      };
    } catch (err) {
      console.error('Error deleting subdomain DNS record:', err);

      if (err instanceof HttpsError) {
        throw err;
      }

      throw new HttpsError(
        'internal',
        `Failed to delete subdomain DNS: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    }
  }
);

/**
 * Scheduled function to check and update domain statuses
 * Runs every hour to update SSL status for pending domains
 */
export { checkDomainStatuses, reconcileTenantUsage } from './scheduled-tasks';

// ============================================
// Stripe Payment Functions
// ============================================

/**
 * Create a Stripe Checkout session for subscription
 */
export const createCheckoutSession = onCall(
  {
    secrets: [stripeSecretKey],
    enforceAppCheck: false,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { tenantId, tier, interval, returnUrl } = request.data as {
      tenantId: string;
      tier: SubscriptionTier;
      interval: BillingInterval;
      returnUrl?: string;
    };

    if (!tenantId || !tier || !interval) {
      throw new HttpsError(
        'invalid-argument',
        'tenantId, tier, and interval are required'
      );
    }

    // Validate tier
    if (!['basic', 'premium', 'enterprise'].includes(tier)) {
      throw new HttpsError('invalid-argument', 'Invalid tier');
    }

    // Validate interval
    if (!['month', 'year'].includes(interval)) {
      throw new HttpsError('invalid-argument', 'Invalid interval');
    }

    const userEmail = request.auth.token.email;
    if (!userEmail) {
      throw new HttpsError('unauthenticated', 'User email not found');
    }

    const { valid, tenant, error } = await validateTenantAccess(
      tenantId,
      userEmail
    );
    if (!valid || !tenant) {
      throw new HttpsError('permission-denied', error || 'Access denied');
    }

    try {
      const stripeService = new StripeService(stripeSecretKey.value());

      // Get or create Stripe customer
      const customer = await stripeService.getOrCreateCustomer(
        tenantId,
        tenant.ownerEmail,
        tenant.businessName
      );

      // Build URLs using tenant domain or provided returnUrl
      const baseUrl = returnUrl || `https://${tenant.domain || `${tenant.slug}.${SAAS_DOMAIN}`}`;
      const successUrl = `${baseUrl}/billing/success?session_id={CHECKOUT_SESSION_ID}`;
      const cancelUrl = `${baseUrl}/billing/canceled`;

      // Check if tenant already has an active subscription
      if (tenant.stripe?.subscriptionId && tenant.stripe?.subscriptionStatus === 'active') {
        // Create change subscription session
        const session = await stripeService.createChangeSubscriptionSession(
          tenantId,
          tier,
          interval,
          customer.id,
          tenant.stripe.subscriptionId
        );
        return { url: session.url };
      }

      // Create new subscription checkout session
      const session = await stripeService.createCheckoutSession(
        tenantId,
        tier,
        interval,
        customer.id,
        successUrl,
        cancelUrl
      );

      return { url: session.url };
    } catch (err) {
      console.error('Error creating checkout session:', err);
      throw new HttpsError(
        'internal',
        `Failed to create checkout session: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    }
  }
);

/**
 * Create a Stripe Billing Portal session
 */
export const createBillingPortalSession = onCall(
  {
    secrets: [stripeSecretKey],
    enforceAppCheck: false,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { tenantId, returnUrl } = request.data as { tenantId: string; returnUrl?: string };

    if (!tenantId) {
      throw new HttpsError('invalid-argument', 'tenantId is required');
    }

    const userEmail = request.auth.token.email;
    if (!userEmail) {
      throw new HttpsError('unauthenticated', 'User email not found');
    }

    const { valid, tenant, error } = await validateTenantAccess(
      tenantId,
      userEmail
    );
    if (!valid || !tenant) {
      throw new HttpsError('permission-denied', error || 'Access denied');
    }

    if (!tenant.stripe?.customerId) {
      throw new HttpsError(
        'failed-precondition',
        'No Stripe customer found for this tenant'
      );
    }

    try {
      const stripeService = new StripeService(stripeSecretKey.value());

      // Build return URL using tenant domain
      const portalReturnUrl = returnUrl || `https://${tenant.domain || `${tenant.slug}.${SAAS_DOMAIN}`}/billing`;

      const session = await stripeService.createBillingPortalSession(
        tenant.stripe.customerId,
        portalReturnUrl
      );
      return { url: session.url };
    } catch (err) {
      console.error('Error creating billing portal session:', err);
      throw new HttpsError(
        'internal',
        `Failed to create billing portal session: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    }
  }
);

/**
 * Get subscription details for a tenant
 */
export const getSubscriptionDetails = onCall(
  {
    secrets: [stripeSecretKey],
    enforceAppCheck: false,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { tenantId } = request.data as { tenantId: string };

    if (!tenantId) {
      throw new HttpsError('invalid-argument', 'tenantId is required');
    }

    const userEmail = request.auth.token.email;
    if (!userEmail) {
      throw new HttpsError('unauthenticated', 'User email not found');
    }

    const { valid, tenant, error } = await validateTenantAccess(
      tenantId,
      userEmail
    );
    if (!valid || !tenant) {
      throw new HttpsError('permission-denied', error || 'Access denied');
    }

    return {
      stripe: tenant.stripe || null,
      subscriptionTier: tenant.subscriptionTier,
      status: tenant.status,
      paymentStatus: tenant.paymentStatus || 'current',
      gracePeriodEndsAt: tenant.gracePeriodEndsAt || null,
    };
  }
);

/**
 * Cancel subscription at period end
 */
export const cancelSubscription = onCall(
  {
    secrets: [stripeSecretKey],
    enforceAppCheck: false,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { tenantId, immediate } = request.data as {
      tenantId: string;
      immediate?: boolean;
    };

    if (!tenantId) {
      throw new HttpsError('invalid-argument', 'tenantId is required');
    }

    const userEmail = request.auth.token.email;
    if (!userEmail) {
      throw new HttpsError('unauthenticated', 'User email not found');
    }

    const { valid, tenant, error } = await validateTenantAccess(
      tenantId,
      userEmail
    );
    if (!valid || !tenant) {
      throw new HttpsError('permission-denied', error || 'Access denied');
    }

    if (!tenant.stripe?.subscriptionId) {
      throw new HttpsError(
        'failed-precondition',
        'No active subscription found'
      );
    }

    try {
      const stripeService = new StripeService(stripeSecretKey.value());

      if (immediate) {
        await stripeService.cancelSubscriptionImmediately(
          tenant.stripe.subscriptionId
        );
      } else {
        await stripeService.cancelSubscription(tenant.stripe.subscriptionId);
      }

      // Update tenant
      await db.collection('tenants').doc(tenantId).update({
        'stripe.cancelAtPeriodEnd': !immediate,
        ...(immediate && {
          'stripe.subscriptionStatus': 'canceled',
          status: 'inactive',
        }),
        updatedAt: FieldValue.serverTimestamp(),
      });

      return { success: true };
    } catch (err) {
      console.error('Error canceling subscription:', err);
      throw new HttpsError(
        'internal',
        `Failed to cancel subscription: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    }
  }
);

/**
 * Reactivate a subscription that was set to cancel
 */
export const reactivateSubscription = onCall(
  {
    secrets: [stripeSecretKey],
    enforceAppCheck: false,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { tenantId } = request.data as { tenantId: string };

    if (!tenantId) {
      throw new HttpsError('invalid-argument', 'tenantId is required');
    }

    const userEmail = request.auth.token.email;
    if (!userEmail) {
      throw new HttpsError('unauthenticated', 'User email not found');
    }

    const { valid, tenant, error } = await validateTenantAccess(
      tenantId,
      userEmail
    );
    if (!valid || !tenant) {
      throw new HttpsError('permission-denied', error || 'Access denied');
    }

    if (!tenant.stripe?.subscriptionId) {
      throw new HttpsError(
        'failed-precondition',
        'No subscription found'
      );
    }

    if (!tenant.stripe?.cancelAtPeriodEnd) {
      throw new HttpsError(
        'failed-precondition',
        'Subscription is not set to cancel'
      );
    }

    try {
      const stripeService = new StripeService(stripeSecretKey.value());
      await stripeService.reactivateSubscription(tenant.stripe.subscriptionId);

      // Update tenant
      await db.collection('tenants').doc(tenantId).update({
        'stripe.cancelAtPeriodEnd': false,
        updatedAt: FieldValue.serverTimestamp(),
      });

      return { success: true };
    } catch (err) {
      console.error('Error reactivating subscription:', err);
      throw new HttpsError(
        'internal',
        `Failed to reactivate subscription: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    }
  }
);

/**
 * Get invoices for a tenant
 */
export const getInvoices = onCall(
  {
    secrets: [stripeSecretKey],
    enforceAppCheck: false,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { tenantId, limit } = request.data as {
      tenantId: string;
      limit?: number;
    };

    if (!tenantId) {
      throw new HttpsError('invalid-argument', 'tenantId is required');
    }

    const userEmail = request.auth.token.email;
    if (!userEmail) {
      throw new HttpsError('unauthenticated', 'User email not found');
    }

    const { valid, tenant, error } = await validateTenantAccess(
      tenantId,
      userEmail
    );
    if (!valid || !tenant) {
      throw new HttpsError('permission-denied', error || 'Access denied');
    }

    // Query invoices from Firestore
    const invoicesQuery = await db
      .collection('invoices')
      .where('tenantId', '==', tenantId)
      .orderBy('createdAt', 'desc')
      .limit(limit || 10)
      .get();

    const invoices = invoicesQuery.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    return { invoices };
  }
);

/**
 * Stripe webhook handler
 */
export const stripeWebhook = onRequest(
  {
    secrets: [stripeSecretKey, stripeWebhookSecret],
  },
  async (request, response) => {
    const signature = request.headers['stripe-signature'];

    if (!signature) {
      response.status(400).send('Missing stripe-signature header');
      return;
    }

    try {
      const stripeService = new StripeService(stripeSecretKey.value());
      const event = stripeService.constructWebhookEvent(
        request.rawBody,
        signature as string,
        stripeWebhookSecret.value()
      );

      // Check for idempotency
      if (await stripeService.isEventProcessed(event.id)) {
        console.log(`Event ${event.id} already processed, skipping`);
        response.status(200).send('Event already processed');
        return;
      }

      console.log(`Processing Stripe event: ${event.type}`);

      // Handle different event types
      switch (event.type) {
        case 'checkout.session.completed':
          await stripeService.handleCheckoutCompleted(
            event.data.object as any
          );
          break;

        case 'customer.subscription.created':
          await stripeService.handleSubscriptionCreated(
            event.data.object as any
          );
          break;

        case 'customer.subscription.updated':
          await stripeService.handleSubscriptionUpdated(
            event.data.object as any
          );
          break;

        case 'customer.subscription.deleted':
          await stripeService.handleSubscriptionDeleted(
            event.data.object as any
          );
          break;

        case 'invoice.payment_succeeded':
          await stripeService.handleInvoicePaymentSucceeded(
            event.data.object as any
          );
          break;

        case 'invoice.payment_failed':
          await stripeService.handleInvoicePaymentFailed(
            event.data.object as any
          );
          break;

        case 'invoice.finalized':
          await stripeService.handleInvoiceFinalized(
            event.data.object as any
          );
          break;

        default:
          console.log(`Unhandled event type: ${event.type}`);
      }

      // Record event for idempotency
      await stripeService.recordEvent(event);

      response.status(200).send('Webhook processed');
    } catch (err) {
      console.error('Webhook error:', err);
      response.status(400).send(`Webhook Error: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  }
);

/**
 * Manually sync a tenant's subscription status from Stripe
 * Use this to fix tenants where webhook processing failed
 */
export const syncSubscriptionFromStripe = onCall(
  {
    secrets: [stripeSecretKey],
    enforceAppCheck: false,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { tenantId } = request.data as { tenantId: string };

    if (!tenantId) {
      throw new HttpsError('invalid-argument', 'tenantId is required');
    }

    const userEmail = request.auth.token.email;
    if (!userEmail) {
      throw new HttpsError('unauthenticated', 'User email not found');
    }

    // Check if user is super admin
    const superAdminDoc = await db
      .collection('super-admins')
      .where('email', '==', userEmail)
      .limit(1)
      .get();

    if (superAdminDoc.empty) {
      throw new HttpsError(
        'permission-denied',
        'Only super admins can manually sync subscriptions'
      );
    }

    // Get tenant
    const tenantDoc = await db.collection('tenants').doc(tenantId).get();
    if (!tenantDoc.exists) {
      throw new HttpsError('not-found', 'Tenant not found');
    }

    const tenant = tenantDoc.data()!;

    if (!tenant.stripe?.customerId) {
      throw new HttpsError(
        'failed-precondition',
        'Tenant has no Stripe customer ID'
      );
    }

    try {
      // List subscriptions for this customer
      const stripe = new (await import('stripe')).default(stripeSecretKey.value());
      const subscriptionsList = await stripe.subscriptions.list({
        customer: tenant.stripe.customerId,
        limit: 1,
        status: 'all',
      });

      if (subscriptionsList.data.length === 0) {
        return {
          success: false,
          message: 'No subscriptions found for this customer',
        };
      }

      // Retrieve the subscription with expanded discount data
      // Note: Stripe API uses 'discounts' array - expand it to get full discount objects
      const subscription = await stripe.subscriptions.retrieve(
        subscriptionsList.data[0].id,
        {
          expand: ['discounts'],
        }
      );

      // Get price info
      const priceId = subscription.items.data[0]?.price.id || '';
      const tier = priceId ? (
        priceId === 'price_1SjVBXIaywrfSlXn3aM5lgZf' ? 'basic' :
        priceId === 'price_1SjVBtIaywrfSlXnWvLryNda' ? 'premium' :
        priceId === 'price_1SjVCCIaywrfSlXnETi0Dw3N' ? 'enterprise' : 'basic'
      ) : 'basic';
      const interval = subscription.items.data[0]?.price.recurring?.interval || 'month';
      const sub = subscription as any;

      // Extract discount data if present
      const { Timestamp } = await import('firebase-admin/firestore');
      let discountData: any = null;

      // Check for discounts array (newer Stripe API) - take the first one
      if (sub.discounts && Array.isArray(sub.discounts) && sub.discounts.length > 0) {
        const discount = sub.discounts[0];

        // Skip if discount is just a string ID (not expanded)
        if (typeof discount !== 'string' && discount?.source?.coupon) {
          // Discount structure has source.coupon containing the coupon ID
          const couponId = discount.source.coupon;

          // Fetch the full coupon object
          const coupon = await stripe.coupons.retrieve(couponId);

          discountData = {
            id: discount.id,
            couponId: coupon.id,
            couponName: coupon.name || coupon.id,
            duration: coupon.duration,
          };

          // Handle percent_off (can be 0-100)
          if (coupon.percent_off !== null && coupon.percent_off !== undefined) {
            discountData.percentOff = coupon.percent_off;
          }
          // Handle amount_off
          if (coupon.amount_off !== null && coupon.amount_off !== undefined) {
            discountData.amountOff = coupon.amount_off;
            discountData.currency = coupon.currency || 'usd';
          }
          // Handle duration_in_months for repeating
          if (coupon.duration === 'repeating' && coupon.duration_in_months) {
            discountData.durationInMonths = coupon.duration_in_months;
          }
          // Handle promotion code
          if (discount.promotion_code) {
            discountData.promotionCode = typeof discount.promotion_code === 'string'
              ? discount.promotion_code
              : discount.promotion_code.code;
          }
          // Handle timestamps
          if (discount.start) {
            discountData.start = Timestamp.fromMillis(discount.start * 1000);
          }
          if (discount.end) {
            discountData.end = Timestamp.fromMillis(discount.end * 1000);
          }
        }
      }

      // Build update data
      const updateData: Record<string, unknown> = {
        'stripe.subscriptionId': subscription.id,
        'stripe.subscriptionStatus': subscription.status,
        'stripe.cancelAtPeriodEnd': subscription.cancel_at_period_end,
        'stripe.priceId': priceId,
        'stripe.billingInterval': interval,
        subscriptionTier: tier,
        status: subscription.status === 'active' || subscription.status === 'trialing' ? 'active' : tenant.status,
        paymentStatus: subscription.status === 'active' || subscription.status === 'trialing' ? 'current' : tenant.paymentStatus,
        updatedAt: FieldValue.serverTimestamp(),
      };

      // Add or remove discount
      if (discountData) {
        updateData['stripe.discount'] = discountData;
      } else {
        updateData['stripe.discount'] = FieldValue.delete();
      }

      // Add current period end
      if (sub.current_period_end) {
        updateData['stripe.currentPeriodEnd'] = Timestamp.fromMillis(sub.current_period_end * 1000);
      }

      // Update tenant with subscription data
      await db.collection('tenants').doc(tenantId).update(updateData);

      return {
        success: true,
        subscriptionId: subscription.id,
        status: subscription.status,
        tier,
        hasDiscount: !!discountData,
        discount: discountData ? {
          couponName: discountData.couponName,
          percentOff: discountData.percentOff,
          amountOff: discountData.amountOff,
          duration: discountData.duration,
        } : null,
        message: `Subscription synced: ${subscription.status}${discountData ? ` with discount: ${discountData.couponName}` : ''}`,
      };
    } catch (err) {
      console.error('Error syncing subscription:', err);
      throw new HttpsError(
        'internal',
        `Failed to sync subscription: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    }
  }
);

/**
 * Manually sync invoices from Stripe for a tenant
 * Use this to populate invoices when webhook processing failed
 */
export const syncInvoicesFromStripe = onCall(
  {
    secrets: [stripeSecretKey],
    enforceAppCheck: false,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { tenantId } = request.data as { tenantId: string };

    if (!tenantId) {
      throw new HttpsError('invalid-argument', 'tenantId is required');
    }

    const userEmail = request.auth.token.email;
    if (!userEmail) {
      throw new HttpsError('unauthenticated', 'User email not found');
    }

    // Validate access (tenant admin or super admin)
    const { valid, tenant, error } = await validateTenantAccess(
      tenantId,
      userEmail
    );
    if (!valid || !tenant) {
      throw new HttpsError('permission-denied', error || 'Access denied');
    }

    if (!tenant.stripe?.customerId) {
      throw new HttpsError(
        'failed-precondition',
        'Tenant has no Stripe customer ID'
      );
    }

    try {
      const stripe = new (await import('stripe')).default(stripeSecretKey.value());
      const { Timestamp } = await import('firebase-admin/firestore');

      // Fetch invoices from Stripe
      const invoices = await stripe.invoices.list({
        customer: tenant.stripe.customerId,
        limit: 100,
      });

      let savedCount = 0;

      for (const invoice of invoices.data) {
        const nowSeconds = Math.floor(Date.now() / 1000);
        const inv = invoice as any;

        const invoiceDoc = {
          id: invoice.id,
          tenantId,
          stripeCustomerId: invoice.customer as string,
          subscriptionId: inv.subscription ? String(inv.subscription) : null,
          status: invoice.status || 'draft',
          amountDue: invoice.amount_due || 0,
          amountPaid: invoice.amount_paid || 0,
          currency: invoice.currency || 'usd',
          invoiceNumber: invoice.number || null,
          hostedInvoiceUrl: invoice.hosted_invoice_url || null,
          invoicePdf: invoice.invoice_pdf || null,
          periodStart: Timestamp.fromMillis((invoice.period_start || nowSeconds) * 1000),
          periodEnd: Timestamp.fromMillis((invoice.period_end || nowSeconds) * 1000),
          dueDate: invoice.due_date ? Timestamp.fromMillis(invoice.due_date * 1000) : null,
          paidAt: invoice.status_transitions?.paid_at
            ? Timestamp.fromMillis(invoice.status_transitions.paid_at * 1000)
            : null,
          createdAt: Timestamp.fromMillis((invoice.created || nowSeconds) * 1000),
          updatedAt: Timestamp.now(),
        };

        await db.collection('invoices').doc(invoice.id).set(invoiceDoc);
        savedCount++;
      }

      return {
        success: true,
        invoiceCount: savedCount,
        message: `Synced ${savedCount} invoices from Stripe`,
      };
    } catch (err) {
      console.error('Error syncing invoices:', err);
      throw new HttpsError(
        'internal',
        `Failed to sync invoices: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    }
  }
);

/**
 * Get aggregated revenue analytics for super-admin dashboard
 * Provides MRR, historical revenue, and projections
 */
export const getRevenueAnalytics = onCall(
  {
    enforceAppCheck: false,
    cors: true,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'User must be authenticated');
    }

    const userEmail = request.auth.token.email;
    if (!userEmail) {
      throw new HttpsError('unauthenticated', 'User email not found');
    }

    // Verify super-admin access
    const superAdminDoc = await db
      .collection('super-admins')
      .where('email', '==', userEmail)
      .limit(1)
      .get();

    if (superAdminDoc.empty) {
      throw new HttpsError(
        'permission-denied',
        'Only super admins can access revenue analytics'
      );
    }

    const { dateRange } = request.data as { dateRange: 'last6months' | 'last12months' };
    const months = dateRange === 'last12months' ? 12 : 6;

    try {
      const { Timestamp } = await import('firebase-admin/firestore');

      // Calculate date range
      const now = new Date();
      const startDate = new Date(now.getFullYear(), now.getMonth() - months, 1);

      // Pricing in cents
      const TIER_PRICING: Record<string, { monthly: number; yearly: number }> = {
        basic: { monthly: 900, yearly: 9000 },
        premium: { monthly: 2900, yearly: 29000 },
        enterprise: { monthly: 9900, yearly: 99000 },
      };

      // Query paid invoices in date range
      const invoicesQuery = await db
        .collection('invoices')
        .where('status', '==', 'paid')
        .where('createdAt', '>=', Timestamp.fromDate(startDate))
        .orderBy('createdAt', 'asc')
        .get();

      // Aggregate revenue by month
      const monthlyRevenueMap: Map<string, {
        total: number;
        byTier: { basic: number; premium: number; enterprise: number };
        invoiceCount: number;
        discountAmount: number;
      }> = new Map();

      // Initialize all months in range
      for (let i = 0; i < months; i++) {
        const monthDate = new Date(now.getFullYear(), now.getMonth() - months + 1 + i, 1);
        const monthKey = monthDate.toISOString().slice(0, 7); // "2025-01"
        monthlyRevenueMap.set(monthKey, {
          total: 0,
          byTier: { basic: 0, premium: 0, enterprise: 0 },
          invoiceCount: 0,
          discountAmount: 0,
        });
      }

      // Process invoices
      for (const doc of invoicesQuery.docs) {
        const invoice = doc.data();
        const createdAt = invoice.createdAt?.toDate?.() || new Date(invoice.createdAt._seconds * 1000);
        const monthKey = createdAt.toISOString().slice(0, 7);

        if (monthlyRevenueMap.has(monthKey)) {
          const monthData = monthlyRevenueMap.get(monthKey)!;
          const amount = invoice.amountPaid || 0;
          monthData.total += amount;
          monthData.invoiceCount++;

          // Determine tier from amount (approximate)
          if (amount <= 1000) {
            monthData.byTier.basic += amount;
          } else if (amount <= 3500) {
            monthData.byTier.premium += amount;
          } else {
            monthData.byTier.enterprise += amount;
          }
        }
      }

      // Query active subscriptions for MRR calculation
      const subscriptionsQuery = await db
        .collection('subscriptions')
        .where('status', 'in', ['active', 'trialing'])
        .get();

      const currentMrr = {
        total: 0,
        byTier: {
          basic: { count: 0, revenue: 0 },
          premium: { count: 0, revenue: 0 },
          enterprise: { count: 0, revenue: 0 },
        },
      };

      for (const doc of subscriptionsQuery.docs) {
        const sub = doc.data();
        const tier = (sub.tier || 'basic') as 'basic' | 'premium' | 'enterprise';
        const interval = sub.billingInterval || 'month';
        const pricing = TIER_PRICING[tier];

        let monthlyRevenue = pricing.monthly;
        if (interval === 'year') {
          monthlyRevenue = Math.round(pricing.yearly / 12);
        }

        currentMrr.total += monthlyRevenue;
        currentMrr.byTier[tier].count++;
        currentMrr.byTier[tier].revenue += monthlyRevenue;
      }

      // Calculate summary metrics
      const monthlyRevenue = Array.from(monthlyRevenueMap.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([month, data]) => ({ month, ...data }));

      const totalRevenue = monthlyRevenue.reduce((sum, m) => sum + m.total, 0);
      const averageMonthlyRevenue = months > 0 ? Math.round(totalRevenue / months) : 0;

      // Calculate growth rate (compare last 2 months with MRR)
      let mrrGrowthRate = 0;
      if (monthlyRevenue.length >= 2) {
        const lastMonth = monthlyRevenue[monthlyRevenue.length - 1]?.total || 0;
        const prevMonth = monthlyRevenue[monthlyRevenue.length - 2]?.total || 0;
        if (prevMonth > 0) {
          mrrGrowthRate = Math.round(((lastMonth - prevMonth) / prevMonth) * 100);
        }
      }

      // Count churned subscriptions (canceled in period)
      const canceledQuery = await db
        .collection('subscriptions')
        .where('status', '==', 'canceled')
        .where('canceledAt', '>=', Timestamp.fromDate(startDate))
        .get();

      const churnedSubscriptions = canceledQuery.size;
      const activeSubscriptions = subscriptionsQuery.size;
      const totalAtStart = activeSubscriptions + churnedSubscriptions;
      const churnRate = totalAtStart > 0 ? Math.round((churnedSubscriptions / totalAtStart) * 100) : 0;

      // Calculate discount summary
      const activeTenantsQuery = await db
        .collection('tenants')
        .where('status', 'in', ['active', 'trial'])
        .get();

      interface DiscountInfo {
        id: string;
        couponId: string;
        couponName: string;
        promotionCode?: string;
        percentOff?: number;
        amountOff?: number;
        currency?: string;
        duration: 'once' | 'repeating' | 'forever';
        durationInMonths?: number;
        tenantId: string;
        tenantName: string;
        subscriptionId: string;
        appliedAt: string;
      }

      const activeDiscounts: DiscountInfo[] = [];
      let totalDiscountAmount = 0;
      let mrrWithoutDiscounts = 0;

      for (const tenantDoc of activeTenantsQuery.docs) {
        const tenant = tenantDoc.data();
        const stripeData = tenant.stripe;

        if (!stripeData) continue;

        // Calculate this tenant's base MRR (without discount)
        const tier = tenant.subscriptionTier || 'basic';
        const interval = stripeData.billingInterval || 'month';
        const basePricing = TIER_PRICING[tier];
        let baseMonthlyAmount = basePricing?.monthly || 0;
        if (interval === 'year' && basePricing) {
          baseMonthlyAmount = Math.round(basePricing.yearly / 12);
        }

        mrrWithoutDiscounts += baseMonthlyAmount;

        // Check for active discount
        if (stripeData.discount) {
          const discount = stripeData.discount;
          let discountedAmount = 0;

          if (discount.percentOff) {
            discountedAmount = Math.round(baseMonthlyAmount * (discount.percentOff / 100));
          } else if (discount.amountOff) {
            // amountOff is in cents, need to convert to monthly equivalent if yearly
            discountedAmount = interval === 'year'
              ? Math.round(discount.amountOff / 12)
              : discount.amountOff;
          }

          totalDiscountAmount += discountedAmount;

          activeDiscounts.push({
            id: discount.id,
            couponId: discount.couponId,
            couponName: discount.couponName,
            promotionCode: discount.promotionCode,
            percentOff: discount.percentOff,
            amountOff: discount.amountOff,
            currency: discount.currency,
            duration: discount.duration,
            durationInMonths: discount.durationInMonths,
            tenantId: tenantDoc.id,
            tenantName: tenant.businessName || tenant.slug,
            subscriptionId: stripeData.subscriptionId || '',
            appliedAt: discount.start?.toDate?.()?.toISOString() || new Date().toISOString(),
          });
        }
      }

      // Calculate actual MRR (after discounts)
      const actualMrr = mrrWithoutDiscounts - totalDiscountAmount;

      // Add current month's discount amount to monthly data
      const currentMonthKey = now.toISOString().slice(0, 7);
      if (monthlyRevenueMap.has(currentMonthKey)) {
        const currentMonthData = monthlyRevenueMap.get(currentMonthKey)!;
        currentMonthData.discountAmount = totalDiscountAmount;
      }

      const discountSummary = {
        totalDiscountsApplied: activeDiscounts.length,
        totalDiscountAmount,
        mrrWithoutDiscounts,
        actualMrr,
        activeDiscounts,
        discountsByType: {
          percentage: activeDiscounts.filter(d => d.percentOff).length,
          fixedAmount: activeDiscounts.filter(d => d.amountOff).length,
        },
      };

      // Generate projections (next 6 months based on current MRR)
      // Account for discounts in projections
      const projectedRevenue: Array<{
        month: string;
        projected: number;
        byTier: { basic: number; premium: number; enterprise: number };
        discountAmount: number;
      }> = [];

      for (let i = 1; i <= 6; i++) {
        const futureDate = new Date(now.getFullYear(), now.getMonth() + i, 1);

        // Calculate expected discount for this month
        // For 'forever' discounts, keep full amount
        // For 'repeating' discounts, check if they'll still be active
        // For 'once' discounts, they only apply to first invoice so ignore in projections
        let projectedDiscountAmount = 0;

        for (const discount of activeDiscounts) {
          // Skip one-time discounts for future projections (already applied)
          if (discount.duration === 'once') continue;

          // For forever discounts, include full amount
          if (discount.duration === 'forever') {
            // Find the tenant's monthly discount value
            const tenantDoc = activeTenantsQuery.docs.find(d => d.id === discount.tenantId);
            if (tenantDoc) {
              const tenant = tenantDoc.data();
              const tier = tenant.subscriptionTier || 'basic';
              const interval = tenant.stripe?.billingInterval || 'month';
              const basePricing = TIER_PRICING[tier];
              let baseMonthlyAmount = basePricing?.monthly || 0;
              if (interval === 'year' && basePricing) {
                baseMonthlyAmount = Math.round(basePricing.yearly / 12);
              }

              if (discount.percentOff) {
                projectedDiscountAmount += Math.round(baseMonthlyAmount * (discount.percentOff / 100));
              } else if (discount.amountOff) {
                projectedDiscountAmount += interval === 'year'
                  ? Math.round(discount.amountOff / 12)
                  : discount.amountOff;
              }
            }
            continue;
          }

          // For repeating discounts, check if still active in this month
          if (discount.duration === 'repeating' && discount.durationInMonths) {
            const appliedAt = new Date(discount.appliedAt);
            const monthsActive = (futureDate.getFullYear() - appliedAt.getFullYear()) * 12 +
              (futureDate.getMonth() - appliedAt.getMonth());

            // If still within duration period
            if (monthsActive < discount.durationInMonths) {
              const tenantDoc = activeTenantsQuery.docs.find(d => d.id === discount.tenantId);
              if (tenantDoc) {
                const tenant = tenantDoc.data();
                const tier = tenant.subscriptionTier || 'basic';
                const interval = tenant.stripe?.billingInterval || 'month';
                const basePricing = TIER_PRICING[tier];
                let baseMonthlyAmount = basePricing?.monthly || 0;
                if (interval === 'year' && basePricing) {
                  baseMonthlyAmount = Math.round(basePricing.yearly / 12);
                }

                if (discount.percentOff) {
                  projectedDiscountAmount += Math.round(baseMonthlyAmount * (discount.percentOff / 100));
                } else if (discount.amountOff) {
                  projectedDiscountAmount += interval === 'year'
                    ? Math.round(discount.amountOff / 12)
                    : discount.amountOff;
                }
              }
            }
          }
        }

        // Projected revenue is MRR without discounts minus projected discounts
        const projectedTotal = mrrWithoutDiscounts - projectedDiscountAmount;

        projectedRevenue.push({
          month: futureDate.toISOString().slice(0, 7),
          projected: projectedTotal,
          discountAmount: projectedDiscountAmount,
          byTier: {
            basic: currentMrr.byTier.basic.revenue,
            premium: currentMrr.byTier.premium.revenue,
            enterprise: currentMrr.byTier.enterprise.revenue,
          },
        });
      }

      return {
        monthlyRevenue,
        currentMrr: {
          ...currentMrr,
          // Override total with actual MRR (after discounts)
          total: actualMrr,
          potentialTotal: mrrWithoutDiscounts,
          discountAmount: totalDiscountAmount,
        },
        projectedRevenue,
        summary: {
          totalRevenue,
          averageMonthlyRevenue,
          mrrGrowthRate,
          // ARR based on actual MRR (after discounts)
          arrProjected: actualMrr * 12,
          arrPotential: mrrWithoutDiscounts * 12,
          activeSubscriptions,
          churnedSubscriptions,
          churnRate,
        },
        discounts: discountSummary,
      };
    } catch (err) {
      console.error('Error getting revenue analytics:', err);
      throw new HttpsError(
        'internal',
        `Failed to get revenue analytics: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    }
  }
);

// ============================================
// Self-Service Signup Functions
// ============================================

/**
 * Check if a slug is available for signup
 * Public endpoint (no auth required)
 */
export const checkSlugAvailability = onRequest(
  {
    cors: ['https://photodeck.us', 'http://localhost:4200'],
  },
  async (request, response) => {
    // Only allow POST
    if (request.method !== 'POST') {
      response.status(405).send('Method not allowed');
      return;
    }

    try {
      const { slug } = request.body as { slug?: string };

      if (!slug || typeof slug !== 'string') {
        response.status(400).json({
          error: 'slug is required',
        });
        return;
      }

      const normalizedSlug = slug.toLowerCase().trim();
      const signupService = new SignupService();

      const result = await signupService.isSlugAvailable(normalizedSlug);

      if (result.available) {
        response.json({ available: true });
      } else {
        // Generate suggestions if slug is taken
        const suggestions = await signupService.generateSlugSuggestions(normalizedSlug);
        response.json({
          available: false,
          reason: result.reason,
          suggestions,
        });
      }
    } catch (err) {
      console.error('Error checking slug availability:', err);
      response.status(500).json({
        error: 'Failed to check slug availability',
      });
    }
  }
);

/**
 * Create a Stripe Checkout session for new signup
 * Public endpoint (no auth required) - user isn't logged in yet
 */
export const createSignupCheckoutSession = onRequest(
  {
    secrets: [stripeSecretKey],
    cors: ['https://photodeck.us', 'http://localhost:4200'],
  },
  async (request, response) => {
    // Only allow POST
    if (request.method !== 'POST') {
      response.status(405).send('Method not allowed');
      return;
    }

    try {
      const {
        businessName,
        slug,
        ownerName,
        ownerEmail,
        tier,
        interval,
      } = request.body as {
        businessName?: string;
        slug?: string;
        ownerName?: string;
        ownerEmail?: string;
        tier?: SubscriptionTier;
        interval?: BillingInterval;
      };

      // Validate required fields
      if (!businessName || !slug || !ownerName || !ownerEmail || !tier) {
        response.status(400).json({
          error: 'Missing required fields: businessName, slug, ownerName, ownerEmail, tier',
        });
        return;
      }

      // Validate tier
      if (!['basic', 'premium', 'enterprise'].includes(tier)) {
        response.status(400).json({ error: 'Invalid tier' });
        return;
      }

      // Normalize inputs
      const normalizedSlug = slug.toLowerCase().trim();
      const normalizedEmail = ownerEmail.toLowerCase().trim();
      const billingInterval: BillingInterval = interval || 'month';

      // Validate slug format and availability
      const signupService = new SignupService();
      const slugCheck = await signupService.isSlugAvailable(normalizedSlug);
      if (!slugCheck.available) {
        response.status(400).json({
          error: slugCheck.reason || 'Slug is not available',
          code: 'SLUG_UNAVAILABLE',
        });
        return;
      }

      // Check if email is already registered
      const emailCheck = await signupService.isEmailAvailable(normalizedEmail);
      if (!emailCheck.available) {
        response.status(400).json({
          error: emailCheck.reason || 'Email is already registered',
          code: 'EMAIL_ALREADY_REGISTERED',
        });
        return;
      }

      // Create Stripe instance
      const Stripe = (await import('stripe')).default;
      const stripe = new Stripe(stripeSecretKey.value());

      // Get price ID for the selected tier
      const priceId = STRIPE_PRICES[tier][billingInterval === 'month' ? 'monthly' : 'yearly'];

      // Create Stripe Checkout session
      const session = await stripe.checkout.sessions.create({
        mode: 'subscription',
        customer_email: normalizedEmail, // Pre-fill email
        line_items: [
          {
            price: priceId,
            quantity: 1,
          },
        ],
        subscription_data: {
          trial_period_days: TRIAL_PERIOD_DAYS,
          metadata: {
            // These will be copied to the subscription
            signupFlow: 'true',
            businessName,
            slug: normalizedSlug,
            ownerName,
            ownerEmail: normalizedEmail,
            tier,
            interval: billingInterval,
          },
        },
        metadata: {
          // Session-level metadata
          signupFlow: 'true',
          businessName,
          slug: normalizedSlug,
          ownerName,
          ownerEmail: normalizedEmail,
          tier,
          interval: billingInterval,
        },
        success_url: `${APP_URL}/signup/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${APP_URL}/signup/canceled`,
        allow_promotion_codes: true, // Allow discount codes at checkout
      });

      console.log(`Created signup checkout session for ${normalizedSlug}: ${session.id}`);

      response.json({ url: session.url });
    } catch (err) {
      console.error('Error creating signup checkout session:', err);
      response.status(500).json({
        error: `Failed to create checkout session: ${err instanceof Error ? err.message : 'Unknown error'}`,
      });
    }
  }
);

/**
 * Scheduled function to check payment grace periods
 * Runs daily to suspend accounts with expired grace periods
 */
// ============================================
// Instagram Functions
// ============================================
export {
  instagramInitiateOAuth,
  instagramOAuthCallback,
  instagramDisconnect,
  instagramGetConnection,
  instagramCreatePost,
  instagramCreateCarouselPost,
  instagramGetPosts,
  instagramRefreshPostStats,
  instagramScheduledTokenRefresh,
  instagramScheduledStatsSync,
  instagramScheduledDeletedPostCheck,
  instagramRemoveDeletedPost,
} from './instagram';

// ============================================
// Image Processing Functions
// ============================================
export { generateThumbnail, deleteThumbnail } from './generate-thumbnail';
export { migrateThumbnails, getThumbnailMigrationStatus } from './migrate-thumbnails';

// ============================================
// Lightroom Integration Functions
// ============================================
export {
  createApiToken,
  listApiTokens,
  revokeApiToken,
  lightroomListGalleries,
  lightroomUploadImage,
  lightroomCreateGallery,
  lightroomVerifyToken,
  lightroomListPortfolioCategories,
  lightroomUploadPortfolioImage,
} from './lightroom';

export const checkPaymentGracePeriods = onSchedule(
  {
    schedule: 'every 24 hours',
    secrets: [stripeSecretKey],
  },
  async () => {
    console.log('Running payment grace period check...');

    try {
      const stripeService = new StripeService(stripeSecretKey.value());
      const suspendedCount = await stripeService.checkAndSuspendExpiredGracePeriods();
      console.log(`Suspended ${suspendedCount} tenants due to expired grace periods`);
    } catch (err) {
      console.error('Error checking grace periods:', err);
    }
  }
);

