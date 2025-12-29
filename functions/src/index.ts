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
} from './config';
import { CloudflareService } from './cloudflare-service';
import { StripeService, SubscriptionTier, BillingInterval } from './stripe/stripe-service';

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
export { checkDomainStatuses } from './scheduled-tasks';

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
      const subscriptions = await stripe.subscriptions.list({
        customer: tenant.stripe.customerId,
        limit: 1,
        status: 'all',
      });

      if (subscriptions.data.length === 0) {
        return {
          success: false,
          message: 'No subscriptions found for this customer',
        };
      }

      const subscription = subscriptions.data[0];

      // Get price info
      const priceId = subscription.items.data[0]?.price.id || '';
      const tier = priceId ? (
        priceId === 'price_1SjVBXIaywrfSlXn3aM5lgZf' ? 'basic' :
        priceId === 'price_1SjVBtIaywrfSlXnWvLryNda' ? 'premium' :
        priceId === 'price_1SjVCCIaywrfSlXnETi0Dw3N' ? 'enterprise' : 'basic'
      ) : 'basic';
      const interval = subscription.items.data[0]?.price.recurring?.interval || 'month';
      const sub = subscription as any;

      // Update tenant with subscription data
      await db.collection('tenants').doc(tenantId).update({
        'stripe.subscriptionId': subscription.id,
        'stripe.subscriptionStatus': subscription.status,
        'stripe.currentPeriodEnd': sub.current_period_end
          ? FieldValue.serverTimestamp() // Use server timestamp as fallback
          : FieldValue.serverTimestamp(),
        'stripe.cancelAtPeriodEnd': subscription.cancel_at_period_end,
        'stripe.priceId': priceId,
        'stripe.billingInterval': interval,
        subscriptionTier: tier,
        status: subscription.status === 'active' || subscription.status === 'trialing' ? 'active' : tenant.status,
        paymentStatus: subscription.status === 'active' || subscription.status === 'trialing' ? 'current' : tenant.paymentStatus,
        updatedAt: FieldValue.serverTimestamp(),
      });

      // Also update with correct timestamp
      if (sub.current_period_end) {
        const { Timestamp } = await import('firebase-admin/firestore');
        await db.collection('tenants').doc(tenantId).update({
          'stripe.currentPeriodEnd': Timestamp.fromMillis(sub.current_period_end * 1000),
        });
      }

      return {
        success: true,
        subscriptionId: subscription.id,
        status: subscription.status,
        tier,
        message: `Subscription synced: ${subscription.status}`,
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
 * Scheduled function to check payment grace periods
 * Runs daily to suspend accounts with expired grace periods
 */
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
