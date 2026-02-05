import Stripe from 'stripe';
import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore';
import {
  STRIPE_PRICES,
  TIER_FROM_PRICE,
  APP_URL,
  TRIAL_PERIOD_DAYS,
  PAYMENT_GRACE_PERIOD_DAYS,
} from '../config';
import { SignupService, SignupMetadata } from '../signup/signup-service';

/**
 * Stripe subscription status types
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
 * Subscription tier types
 */
export type SubscriptionTier = 'basic' | 'premium' | 'enterprise';

/**
 * Billing interval types
 */
export type BillingInterval = 'month' | 'year';

/**
 * Active discount/coupon on a subscription
 */
export interface StripeDiscount {
  id: string;
  couponId: string;
  couponName: string;
  promotionCode?: string;
  percentOff?: number;
  amountOff?: number;
  currency?: string;
  duration: 'once' | 'repeating' | 'forever';
  durationInMonths?: number;
  start?: Timestamp;
  end?: Timestamp;
}

/**
 * Stripe data stored on tenant document
 */
export interface TenantStripeData {
  customerId: string;
  subscriptionId?: string;
  subscriptionStatus?: StripeSubscriptionStatus;
  currentPeriodEnd?: Timestamp;
  cancelAtPeriodEnd?: boolean;
  priceId?: string;
  billingInterval?: BillingInterval;
  paymentMethodLast4?: string;
  paymentMethodBrand?: string;
  discount?: StripeDiscount;
}

/**
 * Subscription document structure
 */
export interface SubscriptionDocument {
  id: string;
  tenantId: string;
  stripeCustomerId: string;
  status: StripeSubscriptionStatus;
  priceId: string;
  tier: SubscriptionTier;
  billingInterval: BillingInterval;
  currentPeriodStart: Timestamp;
  currentPeriodEnd: Timestamp;
  cancelAtPeriodEnd: boolean;
  canceledAt?: Timestamp | null;
  trialStart?: Timestamp | null;
  trialEnd?: Timestamp | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

/**
 * Invoice document structure
 */
export interface InvoiceDocument {
  id: string;
  tenantId: string;
  stripeCustomerId: string;
  subscriptionId: string | null;
  status: 'draft' | 'open' | 'paid' | 'void' | 'uncollectible';
  amountDue: number;
  amountPaid: number;
  currency: string;
  invoiceNumber: string | null;
  hostedInvoiceUrl: string | null;
  invoicePdf: string | null;
  periodStart: Timestamp;
  periodEnd: Timestamp;
  dueDate: Timestamp | null;
  paidAt: Timestamp | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

/**
 * Payment event for audit trail
 */
export interface PaymentEvent {
  id: string;
  tenantId: string | null;
  eventType: string;
  stripeEventId: string;
  data: Record<string, unknown>;
  processedAt: Timestamp;
  createdAt: Timestamp;
}

/**
 * Tier features mapping
 * IMPORTANT: Keep in sync with:
 * - Frontend: src/app/models/payment.model.ts (TIER_LIMITS)
 * - Frontend: src/app/models/tenant.model.ts (TIER_FEATURES)
 */
export const TIER_FEATURES: Record<SubscriptionTier, {
  maxGalleries: number;
  maxStorageGB: number;
  maxPages: number;
  customDomain: boolean;
  analyticsEnabled: boolean;
  promotionsEnabled: boolean;
  lightroomIntegration: boolean;
  instagramIntegration: boolean;
}> = {
  basic: {
    maxGalleries: 5,
    maxStorageGB: 2,
    maxPages: 3,
    customDomain: false,
    analyticsEnabled: false,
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
    promotionsEnabled: true,
    lightroomIntegration: true,
    instagramIntegration: true,
  },
};

/**
 * StripeService - Wrapper for Stripe SDK operations
 */
export class StripeService {
  private stripe: Stripe;
  private db = getFirestore();

  constructor(secretKey: string) {
    this.stripe = new Stripe(secretKey);
  }

  // ============================================
  // Customer Management
  // ============================================

  /**
   * Create a new Stripe customer
   */
  async createCustomer(
    email: string,
    name: string,
    metadata: { tenantId: string }
  ): Promise<Stripe.Customer> {
    return this.stripe.customers.create({
      email,
      name,
      metadata,
    });
  }

  /**
   * Get or create a Stripe customer for a tenant
   */
  async getOrCreateCustomer(
    tenantId: string,
    email: string,
    name: string
  ): Promise<Stripe.Customer> {
    // Check if tenant already has a customer ID
    const tenantDoc = await this.db.collection('tenants').doc(tenantId).get();
    const tenantData = tenantDoc.data();

    if (tenantData?.stripe?.customerId) {
      // Retrieve existing customer
      try {
        const customer = await this.stripe.customers.retrieve(tenantData.stripe.customerId);
        if (!customer.deleted) {
          return customer as Stripe.Customer;
        }
      } catch {
        // Customer doesn't exist, create new one
      }
    }

    // Create new customer
    const customer = await this.createCustomer(email, name, { tenantId });

    // Store customer ID on tenant
    await this.db.collection('tenants').doc(tenantId).update({
      'stripe.customerId': customer.id,
      updatedAt: FieldValue.serverTimestamp(),
    });

    return customer;
  }

  /**
   * Update customer payment method info on tenant
   */
  async updatePaymentMethod(
    tenantId: string,
    paymentMethod: Stripe.PaymentMethod
  ): Promise<void> {
    if (paymentMethod.card) {
      await this.db.collection('tenants').doc(tenantId).update({
        'stripe.paymentMethodLast4': paymentMethod.card.last4,
        'stripe.paymentMethodBrand': paymentMethod.card.brand,
        updatedAt: FieldValue.serverTimestamp(),
      });
    }
  }

  // ============================================
  // Checkout Session Management
  // ============================================

  /**
   * Create a checkout session for subscription
   */
  async createCheckoutSession(
    tenantId: string,
    tier: SubscriptionTier,
    interval: BillingInterval,
    customerId: string,
    successUrl?: string,
    cancelUrl?: string
  ): Promise<Stripe.Checkout.Session> {
    const priceId = STRIPE_PRICES[tier][interval === 'month' ? 'monthly' : 'yearly'];

    const session = await this.stripe.checkout.sessions.create({
      mode: 'subscription',
      customer: customerId,
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      subscription_data: {
        trial_period_days: TRIAL_PERIOD_DAYS,
        metadata: {
          tenantId,
          tier,
        },
      },
      success_url: successUrl || `${APP_URL}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: cancelUrl || `${APP_URL}/billing/canceled`,
      metadata: {
        tenantId,
        tier,
        interval,
      },
    });

    return session;
  }

  /**
   * Create a checkout session for changing subscription (upgrade/downgrade)
   */
  async createChangeSubscriptionSession(
    tenantId: string,
    newTier: SubscriptionTier,
    interval: BillingInterval,
    customerId: string,
    currentSubscriptionId: string
  ): Promise<Stripe.Checkout.Session> {
    const priceId = STRIPE_PRICES[newTier][interval === 'month' ? 'monthly' : 'yearly'];

    // Cancel the current subscription at period end
    await this.stripe.subscriptions.update(currentSubscriptionId, {
      cancel_at_period_end: true,
    });

    // Create new subscription starting at current period end
    const session = await this.stripe.checkout.sessions.create({
      mode: 'subscription',
      customer: customerId,
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      subscription_data: {
        metadata: {
          tenantId,
          tier: newTier,
        },
      },
      success_url: `${APP_URL}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${APP_URL}/billing/canceled`,
      metadata: {
        tenantId,
        tier: newTier,
        interval,
        isUpgrade: 'true',
      },
    });

    return session;
  }

  // ============================================
  // Billing Portal
  // ============================================

  /**
   * Create a billing portal session
   */
  async createBillingPortalSession(
    customerId: string,
    returnUrl?: string
  ): Promise<Stripe.BillingPortal.Session> {
    return this.stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl || `${APP_URL}/billing-admin`,
    });
  }

  // ============================================
  // Subscription Management
  // ============================================

  /**
   * Get subscription by ID with expanded discount data
   */
  async getSubscription(subscriptionId: string): Promise<Stripe.Subscription> {
    return this.stripe.subscriptions.retrieve(subscriptionId, {
      expand: ['discounts'],
    });
  }

  /**
   * Cancel subscription at period end
   */
  async cancelSubscription(subscriptionId: string): Promise<Stripe.Subscription> {
    return this.stripe.subscriptions.update(subscriptionId, {
      cancel_at_period_end: true,
    });
  }

  /**
   * Cancel subscription immediately
   */
  async cancelSubscriptionImmediately(subscriptionId: string): Promise<Stripe.Subscription> {
    return this.stripe.subscriptions.cancel(subscriptionId);
  }

  /**
   * Reactivate a subscription that was set to cancel at period end
   */
  async reactivateSubscription(subscriptionId: string): Promise<Stripe.Subscription> {
    return this.stripe.subscriptions.update(subscriptionId, {
      cancel_at_period_end: false,
    });
  }

  /**
   * Update subscription tier (proration)
   */
  async updateSubscriptionTier(
    subscriptionId: string,
    newTier: SubscriptionTier,
    interval: BillingInterval
  ): Promise<Stripe.Subscription> {
    const subscription = await this.getSubscription(subscriptionId);
    const priceId = STRIPE_PRICES[newTier][interval === 'month' ? 'monthly' : 'yearly'];

    return this.stripe.subscriptions.update(subscriptionId, {
      items: [
        {
          id: subscription.items.data[0].id,
          price: priceId,
        },
      ],
      proration_behavior: 'create_prorations',
      metadata: {
        tier: newTier,
      },
    });
  }

  // ============================================
  // Invoice Management
  // ============================================

  /**
   * List invoices for a customer
   */
  async listInvoices(
    customerId: string,
    limit: number = 10
  ): Promise<Stripe.Invoice[]> {
    const invoices = await this.stripe.invoices.list({
      customer: customerId,
      limit,
    });
    return invoices.data;
  }

  // ============================================
  // Webhook Event Processing
  // ============================================

  /**
   * Construct event from webhook payload
   */
  constructWebhookEvent(
    payload: string | Buffer,
    signature: string,
    webhookSecret: string
  ): Stripe.Event {
    return this.stripe.webhooks.constructEvent(payload, signature, webhookSecret);
  }

  /**
   * Check if event has already been processed (idempotency)
   */
  async isEventProcessed(eventId: string): Promise<boolean> {
    const eventDoc = await this.db.collection('paymentEvents').doc(eventId).get();
    return eventDoc.exists;
  }

  /**
   * Record processed event
   */
  async recordEvent(
    event: Stripe.Event,
    tenantId?: string
  ): Promise<void> {
    const eventDoc: PaymentEvent = {
      id: event.id,
      tenantId: tenantId || null,
      eventType: event.type,
      stripeEventId: event.id,
      data: event.data.object as unknown as Record<string, unknown>,
      processedAt: Timestamp.now(),
      createdAt: Timestamp.fromMillis(event.created * 1000),
    };

    await this.db.collection('paymentEvents').doc(event.id).set(eventDoc);
  }

  /**
   * Handle checkout.session.completed event
   */
  async handleCheckoutCompleted(session: Stripe.Checkout.Session): Promise<void> {
    // Check if this is a signup flow (new tenant creation)
    if (session.metadata?.signupFlow === 'true') {
      await this.handleSignupCheckoutCompleted(session);
      return;
    }

    // Existing tenant subscription flow
    const tenantId = session.metadata?.tenantId;
    if (!tenantId) {
      console.error('No tenantId in checkout session metadata');
      return;
    }

    console.log(`Processing checkout.session.completed for tenant: ${tenantId}`);

    // Update tenant with subscription info
    if (session.subscription) {
      const subscription = await this.getSubscription(session.subscription as string);
      console.log(`Syncing subscription ${subscription.id} with status: ${subscription.status}`);
      await this.syncSubscriptionToTenant(tenantId, subscription);
      await this.saveSubscriptionDocument(tenantId, subscription);
    }

    // Update tenant status to active
    await this.db.collection('tenants').doc(tenantId).update({
      status: 'active',
      paymentStatus: 'current',
      updatedAt: FieldValue.serverTimestamp(),
    });

    console.log(`Checkout completed for tenant ${tenantId}`);
  }

  /**
   * Handle checkout.session.completed for new signup flow
   * Creates the tenant, user, and all defaults after payment
   */
  private async handleSignupCheckoutCompleted(session: Stripe.Checkout.Session): Promise<void> {
    console.log('Processing signup checkout session:', session.id);

    // Extract signup metadata
    const metadata = session.metadata;
    if (!metadata) {
      console.error('No metadata in signup checkout session');
      return;
    }

    const signupData: SignupMetadata = {
      businessName: metadata.businessName || '',
      slug: metadata.slug || '',
      ownerName: metadata.ownerName || '',
      ownerEmail: metadata.ownerEmail || '',
      tier: (metadata.tier || 'basic') as SubscriptionTier,
      interval: (metadata.interval || 'month') as BillingInterval,
    };

    // Validate required fields
    if (!signupData.businessName || !signupData.slug || !signupData.ownerEmail) {
      console.error('Missing required signup metadata:', signupData);
      return;
    }

    // Get Stripe customer ID from the session
    const stripeCustomerId = session.customer as string;
    const subscriptionId = session.subscription as string;

    if (!stripeCustomerId || !subscriptionId) {
      console.error('Missing customer or subscription ID in checkout session');
      return;
    }

    try {
      // Provision the tenant
      const signupService = new SignupService();
      const { tenantId, userId, domain } = await signupService.provisionTenantFromSignup(
        signupData,
        stripeCustomerId,
        subscriptionId
      );

      console.log(`Tenant provisioned: ${tenantId} (${domain}) for user ${userId}`);

      // Update Stripe customer metadata with tenantId
      await this.stripe.customers.update(stripeCustomerId, {
        metadata: { tenantId },
      });

      // Update subscription metadata with tenantId
      await this.stripe.subscriptions.update(subscriptionId, {
        metadata: {
          tenantId,
          tier: signupData.tier,
        },
      });

      // Sync subscription data to tenant
      const subscription = await this.getSubscription(subscriptionId);
      await this.syncSubscriptionToTenant(tenantId, subscription);
      await this.saveSubscriptionDocument(tenantId, subscription);

      console.log(`Signup checkout completed for ${signupData.slug}: tenant ${tenantId}`);
    } catch (error) {
      console.error('Error provisioning tenant from signup:', error);
      // Note: Stripe checkout was successful, so the customer exists
      // The tenant creation failed - this needs manual intervention
      // Consider sending an alert to super admins
      throw error;
    }
  }

  /**
   * Handle customer.subscription.created event
   */
  async handleSubscriptionCreated(subscription: Stripe.Subscription): Promise<void> {
    let tenantId = subscription.metadata?.tenantId;

    // Fallback: look up tenant by customer ID if metadata is missing
    if (!tenantId) {
      console.log('No tenantId in subscription metadata, looking up by customer ID');
      const tenantsQuery = await this.db
        .collection('tenants')
        .where('stripe.customerId', '==', subscription.customer)
        .limit(1)
        .get();

      if (tenantsQuery.empty) {
        console.error('No tenant found for subscription customer:', subscription.customer);
        return;
      }

      tenantId = tenantsQuery.docs[0].id;
      console.log(`Found tenant ${tenantId} by customer ID`);
    }

    console.log(`Processing subscription.created for tenant: ${tenantId}, status: ${subscription.status}`);
    await this.syncSubscriptionToTenant(tenantId, subscription);
    await this.saveSubscriptionDocument(tenantId, subscription);
    console.log(`Subscription created for tenant ${tenantId}`);
  }

  /**
   * Handle customer.subscription.updated event
   */
  async handleSubscriptionUpdated(subscription: Stripe.Subscription): Promise<void> {
    const tenantId = subscription.metadata?.tenantId;
    if (!tenantId) {
      // Try to find tenant by customer ID
      const tenantsQuery = await this.db
        .collection('tenants')
        .where('stripe.customerId', '==', subscription.customer)
        .limit(1)
        .get();

      if (tenantsQuery.empty) {
        console.error('No tenant found for subscription');
        return;
      }

      const foundTenantId = tenantsQuery.docs[0].id;
      await this.syncSubscriptionToTenant(foundTenantId, subscription);
      await this.saveSubscriptionDocument(foundTenantId, subscription);
      return;
    }

    await this.syncSubscriptionToTenant(tenantId, subscription);
    await this.saveSubscriptionDocument(tenantId, subscription);
  }

  /**
   * Handle customer.subscription.deleted event
   */
  async handleSubscriptionDeleted(subscription: Stripe.Subscription): Promise<void> {
    const tenantId = subscription.metadata?.tenantId;
    if (!tenantId) {
      const tenantsQuery = await this.db
        .collection('tenants')
        .where('stripe.subscriptionId', '==', subscription.id)
        .limit(1)
        .get();

      if (!tenantsQuery.empty) {
        const foundTenantId = tenantsQuery.docs[0].id;
        await this.handleTenantSubscriptionCanceled(foundTenantId, subscription);
      }
      return;
    }

    await this.handleTenantSubscriptionCanceled(tenantId, subscription);
  }

  /**
   * Handle invoice.payment_succeeded event
   */
  async handleInvoicePaymentSucceeded(invoice: Stripe.Invoice): Promise<void> {
    const subscriptionId = (invoice as any).subscription;
    if (!subscriptionId) return;

    const subscription = await this.getSubscription(subscriptionId as string);
    const tenantId = subscription.metadata?.tenantId;

    if (!tenantId) {
      const tenantsQuery = await this.db
        .collection('tenants')
        .where('stripe.customerId', '==', invoice.customer)
        .limit(1)
        .get();

      if (!tenantsQuery.empty) {
        const foundTenantId = tenantsQuery.docs[0].id;
        await this.markPaymentCurrent(foundTenantId);
        await this.saveInvoiceDocument(foundTenantId, invoice);
      }
      return;
    }

    await this.markPaymentCurrent(tenantId);
    await this.saveInvoiceDocument(tenantId, invoice);
  }

  /**
   * Handle invoice.payment_failed event
   */
  async handleInvoicePaymentFailed(invoice: Stripe.Invoice): Promise<void> {
    const subscriptionId = (invoice as any).subscription;
    if (!subscriptionId) return;

    const subscription = await this.getSubscription(subscriptionId as string);
    const tenantId = subscription.metadata?.tenantId;

    if (!tenantId) {
      const tenantsQuery = await this.db
        .collection('tenants')
        .where('stripe.customerId', '==', invoice.customer)
        .limit(1)
        .get();

      if (!tenantsQuery.empty) {
        const foundTenantId = tenantsQuery.docs[0].id;
        await this.startGracePeriod(foundTenantId);
        await this.saveInvoiceDocument(foundTenantId, invoice);
      }
      return;
    }

    await this.startGracePeriod(tenantId);
    await this.saveInvoiceDocument(tenantId, invoice);
  }

  /**
   * Handle invoice.finalized event
   */
  async handleInvoiceFinalized(invoice: Stripe.Invoice): Promise<void> {
    if (!invoice.customer) return;

    const tenantsQuery = await this.db
      .collection('tenants')
      .where('stripe.customerId', '==', invoice.customer)
      .limit(1)
      .get();

    if (!tenantsQuery.empty) {
      const tenantId = tenantsQuery.docs[0].id;
      await this.saveInvoiceDocument(tenantId, invoice);
    }
  }

  // ============================================
  // Helper Methods
  // ============================================

  /**
   * Extract discount data from a Stripe subscription
   * Note: This is now an async method to fetch coupon details
   */
  private async extractDiscountData(subscription: Stripe.Subscription): Promise<StripeDiscount | null> {
    const sub = subscription as any;

    // Check for discounts array (new Stripe API format)
    if (sub.discounts && Array.isArray(sub.discounts) && sub.discounts.length > 0) {
      const discount = sub.discounts[0];

      // Skip if discount is just a string ID (not expanded)
      if (typeof discount === 'string') {
        console.log('Discount is a string ID, cannot extract without fetching');
        return null;
      }

      // New format: discount has source.coupon with coupon ID
      if (discount.source?.coupon) {
        const couponId = discount.source.coupon;
        console.log('Fetching coupon from discount source:', couponId);

        try {
          const coupon = await this.stripe.coupons.retrieve(couponId);

          const discountData: StripeDiscount = {
            id: discount.id,
            couponId: coupon.id,
            couponName: coupon.name || coupon.id,
            duration: coupon.duration as 'once' | 'repeating' | 'forever',
          };

          if (coupon.percent_off !== null && coupon.percent_off !== undefined) {
            discountData.percentOff = coupon.percent_off;
          }
          if (coupon.amount_off !== null && coupon.amount_off !== undefined) {
            discountData.amountOff = coupon.amount_off;
            discountData.currency = coupon.currency || 'usd';
          }
          if (coupon.duration === 'repeating' && coupon.duration_in_months) {
            discountData.durationInMonths = coupon.duration_in_months;
          }
          if (discount.promotion_code) {
            discountData.promotionCode = typeof discount.promotion_code === 'string'
              ? discount.promotion_code
              : discount.promotion_code.code;
          }
          if (discount.start) {
            discountData.start = Timestamp.fromMillis(discount.start * 1000);
          }
          if (discount.end) {
            discountData.end = Timestamp.fromMillis(discount.end * 1000);
          }

          return discountData;
        } catch (err) {
          console.error('Error fetching coupon:', err);
          return null;
        }
      }

      // Old format: discount has coupon object directly
      const coupon = discount.coupon;
      if (coupon) {
        const discountData: StripeDiscount = {
          id: discount.id,
          couponId: coupon.id,
          couponName: coupon.name || coupon.id,
          duration: coupon.duration as 'once' | 'repeating' | 'forever',
        };

        if (coupon.percent_off) {
          discountData.percentOff = coupon.percent_off;
        } else if (coupon.amount_off) {
          discountData.amountOff = coupon.amount_off;
          discountData.currency = coupon.currency || 'usd';
        }
        if (coupon.duration === 'repeating' && coupon.duration_in_months) {
          discountData.durationInMonths = coupon.duration_in_months;
        }
        if (discount.promotion_code) {
          discountData.promotionCode = typeof discount.promotion_code === 'string'
            ? discount.promotion_code
            : discount.promotion_code.code;
        }
        if (discount.start) {
          discountData.start = Timestamp.fromMillis(discount.start * 1000);
        }
        if (discount.end) {
          discountData.end = Timestamp.fromMillis(discount.end * 1000);
        }

        return discountData;
      }
    }

    return null;
  }

  /**
   * Sync subscription data to tenant document
   */
  private async syncSubscriptionToTenant(
    tenantId: string,
    subscription: Stripe.Subscription
  ): Promise<void> {
    const sub = subscription as any;
    const priceId = subscription.items.data[0]?.price.id || '';
    const tier = priceId ? (TIER_FROM_PRICE[priceId] || 'basic') : 'basic';
    const interval = (subscription.items.data[0]?.price.recurring?.interval || 'month') as BillingInterval;

    // Ensure we have valid timestamp data
    const currentPeriodEnd = sub.current_period_end
      ? Timestamp.fromMillis(sub.current_period_end * 1000)
      : Timestamp.now();

    // Extract discount data
    const discountData = await this.extractDiscountData(subscription);

    const updateData: Record<string, unknown> = {
      'stripe.subscriptionId': subscription.id,
      'stripe.subscriptionStatus': subscription.status,
      'stripe.currentPeriodEnd': currentPeriodEnd,
      'stripe.cancelAtPeriodEnd': subscription.cancel_at_period_end || false,
      'stripe.priceId': priceId,
      'stripe.billingInterval': interval,
      subscriptionTier: tier,
      features: TIER_FEATURES[tier],
      updatedAt: FieldValue.serverTimestamp(),
    };

    // Add or remove discount data
    if (discountData) {
      updateData['stripe.discount'] = discountData;
      console.log(`Subscription ${subscription.id} has discount:`, discountData);
    } else {
      updateData['stripe.discount'] = FieldValue.delete();
    }

    console.log(`Syncing subscription to tenant ${tenantId}:`, {
      subscriptionId: subscription.id,
      status: subscription.status,
      tier,
      interval,
      priceId,
      hasDiscount: !!discountData,
    });

    // Update payment status based on subscription status
    if (subscription.status === 'active' || subscription.status === 'trialing') {
      updateData.paymentStatus = 'current';
      updateData.gracePeriodEndsAt = FieldValue.delete();
    } else if (subscription.status === 'past_due') {
      updateData.paymentStatus = 'past_due';
    } else if (subscription.status === 'unpaid') {
      updateData.paymentStatus = 'unpaid';
    }

    await this.db.collection('tenants').doc(tenantId).update(updateData);
  }

  /**
   * Save subscription document to Firestore
   */
  private async saveSubscriptionDocument(
    tenantId: string,
    subscription: Stripe.Subscription
  ): Promise<void> {
    const sub = subscription as any;
    const priceId = subscription.items.data[0]?.price.id || '';
    const tier = TIER_FROM_PRICE[priceId] || 'basic';
    const interval = (subscription.items.data[0]?.price.recurring?.interval || 'month') as BillingInterval;

    const nowSeconds = Math.floor(Date.now() / 1000);
    const subscriptionDoc: SubscriptionDocument = {
      id: subscription.id,
      tenantId,
      stripeCustomerId: subscription.customer as string,
      status: subscription.status as StripeSubscriptionStatus,
      priceId,
      tier,
      billingInterval: interval,
      currentPeriodStart: Timestamp.fromMillis((sub.current_period_start || nowSeconds) * 1000),
      currentPeriodEnd: Timestamp.fromMillis((sub.current_period_end || nowSeconds) * 1000),
      cancelAtPeriodEnd: subscription.cancel_at_period_end,
      canceledAt: subscription.canceled_at
        ? Timestamp.fromMillis(subscription.canceled_at * 1000)
        : null,
      trialStart: subscription.trial_start
        ? Timestamp.fromMillis(subscription.trial_start * 1000)
        : null,
      trialEnd: subscription.trial_end
        ? Timestamp.fromMillis(subscription.trial_end * 1000)
        : null,
      createdAt: Timestamp.fromMillis((subscription.created || nowSeconds) * 1000),
      updatedAt: Timestamp.now(),
    };

    await this.db.collection('subscriptions').doc(subscription.id).set(subscriptionDoc);
  }

  /**
   * Save invoice document to Firestore
   */
  private async saveInvoiceDocument(
    tenantId: string,
    invoice: Stripe.Invoice
  ): Promise<void> {
    const inv = invoice as any;
    const invoiceDoc: InvoiceDocument = {
      id: invoice.id,
      tenantId,
      stripeCustomerId: invoice.customer as string,
      subscriptionId: inv.subscription ? String(inv.subscription) : null,
      status: (invoice.status || 'draft') as InvoiceDocument['status'],
      amountDue: invoice.amount_due || 0,
      amountPaid: invoice.amount_paid || 0,
      currency: invoice.currency || 'usd',
      invoiceNumber: invoice.number || null,
      hostedInvoiceUrl: invoice.hosted_invoice_url || null,
      invoicePdf: invoice.invoice_pdf || null,
      periodStart: Timestamp.fromMillis((invoice.period_start || Math.floor(Date.now() / 1000)) * 1000),
      periodEnd: Timestamp.fromMillis((invoice.period_end || Math.floor(Date.now() / 1000)) * 1000),
      dueDate: invoice.due_date ? Timestamp.fromMillis(invoice.due_date * 1000) : null,
      paidAt: invoice.status_transitions?.paid_at
        ? Timestamp.fromMillis(invoice.status_transitions.paid_at * 1000)
        : null,
      createdAt: Timestamp.fromMillis((invoice.created || Math.floor(Date.now() / 1000)) * 1000),
      updatedAt: Timestamp.now(),
    };

    await this.db.collection('invoices').doc(invoice.id).set(invoiceDoc);
  }

  /**
   * Handle tenant subscription cancellation
   */
  private async handleTenantSubscriptionCanceled(
    tenantId: string,
    subscription: Stripe.Subscription
  ): Promise<void> {
    await this.db.collection('tenants').doc(tenantId).update({
      'stripe.subscriptionStatus': 'canceled',
      'stripe.cancelAtPeriodEnd': false,
      status: 'inactive',
      updatedAt: FieldValue.serverTimestamp(),
    });

    await this.saveSubscriptionDocument(tenantId, subscription);
  }

  /**
   * Mark tenant payment as current
   */
  private async markPaymentCurrent(tenantId: string): Promise<void> {
    await this.db.collection('tenants').doc(tenantId).update({
      paymentStatus: 'current',
      gracePeriodEndsAt: FieldValue.delete(),
      status: 'active',
      updatedAt: FieldValue.serverTimestamp(),
    });
  }

  /**
   * Start grace period for failed payment
   */
  private async startGracePeriod(tenantId: string): Promise<void> {
    const gracePeriodEnd = new Date();
    gracePeriodEnd.setDate(gracePeriodEnd.getDate() + PAYMENT_GRACE_PERIOD_DAYS);

    await this.db.collection('tenants').doc(tenantId).update({
      paymentStatus: 'grace_period',
      gracePeriodEndsAt: Timestamp.fromDate(gracePeriodEnd),
      updatedAt: FieldValue.serverTimestamp(),
    });
  }

  /**
   * Check and suspend expired grace periods
   */
  async checkAndSuspendExpiredGracePeriods(): Promise<number> {
    const now = Timestamp.now();
    const tenantsQuery = await this.db
      .collection('tenants')
      .where('paymentStatus', '==', 'grace_period')
      .where('gracePeriodEndsAt', '<=', now)
      .get();

    let suspendedCount = 0;

    for (const doc of tenantsQuery.docs) {
      await doc.ref.update({
        status: 'suspended',
        paymentStatus: 'unpaid',
        updatedAt: FieldValue.serverTimestamp(),
      });
      suspendedCount++;
      console.log(`Suspended tenant ${doc.id} due to expired grace period`);
    }

    return suspendedCount;
  }
}
