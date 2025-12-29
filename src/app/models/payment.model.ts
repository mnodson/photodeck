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
 * Pricing configuration
 */
export const PRICING: Record<SubscriptionTier, { monthly: number; yearly: number; monthlyDisplay: string; yearlyDisplay: string }> = {
  basic: {
    monthly: 900,
    yearly: 9000,
    monthlyDisplay: '$9',
    yearlyDisplay: '$90',
  },
  premium: {
    monthly: 2900,
    yearly: 29000,
    monthlyDisplay: '$29',
    yearlyDisplay: '$290',
  },
  enterprise: {
    monthly: 9900,
    yearly: 99000,
    monthlyDisplay: '$99',
    yearlyDisplay: '$990',
  },
};

/**
 * Tier display names and descriptions
 */
export const TIER_INFO: Record<SubscriptionTier, { name: string; description: string; features: string[] }> = {
  basic: {
    name: 'Basic',
    description: 'Essential photography website with core features',
    features: [
      '5 galleries',
      '2GB storage',
      '3 custom pages',
      'Subdomain hosting',
    ],
  },
  premium: {
    name: 'Premium',
    description: 'Full-featured website with custom domain and analytics',
    features: [
      '20 galleries',
      '10GB storage',
      '10 custom pages',
      'Custom domain',
      'Analytics dashboard',
      'Promotions',
    ],
  },
  enterprise: {
    name: 'Enterprise',
    description: 'Complete platform with priority support and maximum storage',
    features: [
      'Unlimited galleries',
      '50GB storage',
      'Unlimited pages',
      'Custom domain',
      'Advanced analytics',
      'Priority support',
    ],
  },
};
