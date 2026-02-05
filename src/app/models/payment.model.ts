import { Timestamp } from '@angular/fire/firestore';
import { StripeSubscriptionStatus, BillingInterval } from './tenant.model';

/**
 * Subscription tier types
 */
export type SubscriptionTier = 'basic' | 'premium' | 'enterprise';

/**
 * Invoice status
 */
export type InvoiceStatus = 'draft' | 'open' | 'paid' | 'void' | 'uncollectible';

/**
 * Invoice document from Firestore
 */
export interface Invoice {
  id: string;
  tenantId: string;
  stripeCustomerId: string;
  subscriptionId?: string;
  status: InvoiceStatus;
  amountDue: number;
  amountPaid: number;
  currency: string;
  invoiceNumber?: string;
  hostedInvoiceUrl?: string;
  invoicePdf?: string;
  periodStart: Date | Timestamp;
  periodEnd: Date | Timestamp;
  dueDate?: Date | Timestamp;
  paidAt?: Date | Timestamp;
  createdAt: Date | Timestamp;
  updatedAt: Date | Timestamp;
}

/**
 * Subscription document from Firestore
 */
export interface Subscription {
  id: string;
  tenantId: string;
  stripeCustomerId: string;
  status: StripeSubscriptionStatus;
  priceId: string;
  tier: SubscriptionTier;
  billingInterval: BillingInterval;
  currentPeriodStart: Date | Timestamp;
  currentPeriodEnd: Date | Timestamp;
  cancelAtPeriodEnd: boolean;
  canceledAt?: Date | Timestamp;
  trialStart?: Date | Timestamp;
  trialEnd?: Date | Timestamp;
  createdAt: Date | Timestamp;
  updatedAt: Date | Timestamp;
}

/**
 * Active discount on a subscription
 */
export interface ActiveDiscount {
  id: string;
  couponId: string;
  couponName: string;
  promotionCode?: string;
  percentOff?: number;
  amountOff?: number;
  currency?: string;
  duration: 'once' | 'repeating' | 'forever';
  durationInMonths?: number;
  start?: Date | Timestamp;
  end?: Date | Timestamp;
}

/**
 * Subscription details response from Cloud Function
 */
export interface SubscriptionDetails {
  stripe: {
    customerId?: string;
    subscriptionId?: string;
    subscriptionStatus?: StripeSubscriptionStatus;
    currentPeriodEnd?: Date | Timestamp;
    cancelAtPeriodEnd?: boolean;
    priceId?: string;
    billingInterval?: BillingInterval;
    paymentMethodLast4?: string;
    paymentMethodBrand?: string;
    discount?: ActiveDiscount;
  } | null;
  subscriptionTier: SubscriptionTier;
  status: 'active' | 'inactive' | 'trial' | 'suspended';
  paymentStatus: 'current' | 'past_due' | 'unpaid' | 'grace_period';
  gracePeriodEndsAt: Date | Timestamp | null;
}

/**
 * Checkout request parameters
 */
export interface CheckoutRequest {
  tenantId: string;
  tier: SubscriptionTier;
  interval: BillingInterval;
}

/**
 * Checkout response
 */
export interface CheckoutResponse {
  url: string;
}

/**
 * Billing portal response
 */
export interface BillingPortalResponse {
  url: string;
}

/**
 * Cancel subscription request
 */
export interface CancelSubscriptionRequest {
  tenantId: string;
  immediate?: boolean;
}

/**
 * Invoices response
 */
export interface InvoicesResponse {
  invoices: Invoice[];
}

/**
 * =============================================================================
 * PRICING & TIER CONFIGURATION - SINGLE SOURCE OF TRUTH
 * =============================================================================
 * All pricing and feature information should be defined here.
 * Other components should import from this file to ensure consistency.
 * =============================================================================
 */

/**
 * Pricing configuration (amounts in cents for Stripe)
 */
export const PRICING: Record<SubscriptionTier, { monthly: number; yearly: number; monthlyDisplay: string; yearlyDisplay: string }> = {
  basic: {
    monthly: 900,       // $9/month
    yearly: 8600,       // $86/year (~$7.17/mo, 20% savings)
    monthlyDisplay: '$9',
    yearlyDisplay: '$86',
  },
  premium: {
    monthly: 1900,      // $19/month
    yearly: 18200,      // $182/year (~$15.17/mo, 20% savings)
    monthlyDisplay: '$19',
    yearlyDisplay: '$182',
  },
  enterprise: {
    monthly: 2900,      // $29/month
    yearly: 27800,      // $278/year (~$23.17/mo, 20% savings)
    monthlyDisplay: '$29',
    yearlyDisplay: '$278',
  },
};

/**
 * Tier limits configuration
 */
export const TIER_LIMITS: Record<SubscriptionTier, {
  galleries: number;
  storage: number;      // in GB
  pages: number;
  hasCustomDomain: boolean;
  hasAnalytics: boolean;
  hasAdvancedAnalytics: boolean;
  hasPromotions: boolean;
  hasLightroom: boolean;
  hasInstagram: boolean;
  hasPrioritySupport: boolean;
}> = {
  basic: {
    galleries: 5,
    storage: 2,
    pages: 3,
    hasCustomDomain: false,
    hasAnalytics: false,
    hasAdvancedAnalytics: false,
    hasPromotions: false,
    hasLightroom: false,
    hasInstagram: false,
    hasPrioritySupport: false,
  },
  premium: {
    galleries: 25,
    storage: 15,
    pages: 15,
    hasCustomDomain: true,
    hasAnalytics: true,
    hasAdvancedAnalytics: false,
    hasPromotions: true,
    hasLightroom: true,
    hasInstagram: false,
    hasPrioritySupport: false,
  },
  enterprise: {
    galleries: 100,
    storage: 50,
    pages: 50,
    hasCustomDomain: true,
    hasAnalytics: true,
    hasAdvancedAnalytics: true,
    hasPromotions: true,
    hasLightroom: true,
    hasInstagram: true,
    hasPrioritySupport: true,
  },
};

/**
 * Tier display names, descriptions, and feature lists for UI
 */
export const TIER_INFO: Record<SubscriptionTier, { name: string; description: string; features: string[] }> = {
  basic: {
    name: 'Basic',
    description: 'Essential photography website with core features',
    features: [
      `${TIER_LIMITS.basic.galleries} galleries`,
      `${TIER_LIMITS.basic.storage}GB storage`,
      `${TIER_LIMITS.basic.pages} custom pages`,
      'Subdomain hosting',
    ],
  },
  premium: {
    name: 'Premium',
    description: 'Professional website with custom domain and analytics',
    features: [
      `${TIER_LIMITS.premium.galleries} galleries`,
      `${TIER_LIMITS.premium.storage}GB storage`,
      `${TIER_LIMITS.premium.pages} custom pages`,
      'Custom domain',
      'Analytics dashboard',
      'Promotions',
      'Lightroom integration',
    ],
  },
  enterprise: {
    name: 'Enterprise',
    description: 'Complete platform with priority support and advanced features',
    features: [
      `${TIER_LIMITS.enterprise.galleries} galleries`,
      `${TIER_LIMITS.enterprise.storage}GB storage`,
      `${TIER_LIMITS.enterprise.pages} custom pages`,
      'Custom domain',
      'Advanced analytics',
      'Lightroom integration',
      'Instagram integration',
      'Priority support',
    ],
  },
};
