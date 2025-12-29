import { defineSecret } from 'firebase-functions/params';

/**
 * Cloudflare API configuration
 * These secrets should be set via Firebase CLI:
 * firebase functions:secrets:set CLOUDFLARE_API_TOKEN
 * firebase functions:secrets:set CLOUDFLARE_ZONE_ID
 */
export const cloudflareApiToken = defineSecret('CLOUDFLARE_API_TOKEN');
export const cloudflareZoneId = defineSecret('CLOUDFLARE_ZONE_ID');

/**
 * Your main domain that tenants will CNAME to
 * This is configured in Cloudflare for SaaS as the fallback origin
 * Must be a subdomain within your zone (Cloudflare requirement)
 */
export const FALLBACK_ORIGIN = 'origin.photodeck.us';

/**
 * Your SaaS domain for subdomains (Basic tier)
 * e.g., tenant.photodeck.us
 */
export const SAAS_DOMAIN = 'photodeck.us';

/**
 * Cloudflare API base URL
 */
export const CLOUDFLARE_API_BASE = 'https://api.cloudflare.com/client/v4';

/**
 * Firebase Hosting IP address
 * This is the IP that Firebase Hosting uses for custom domains
 */
export const FIREBASE_HOSTING_IP = '199.36.158.100';

/**
 * Firebase Hosting Site ID
 * Used for TXT record verification (hosting-site=<site-id>)
 */
export const FIREBASE_HOSTING_SITE_ID = 'photodeck-881c2';

// ============================================
// Stripe Configuration
// ============================================

/**
 * Stripe API secrets
 * Set via Firebase CLI:
 * firebase functions:secrets:set STRIPE_SECRET_KEY
 * firebase functions:secrets:set STRIPE_WEBHOOK_SECRET
 */
export const stripeSecretKey = defineSecret('STRIPE_SECRET_KEY');
export const stripeWebhookSecret = defineSecret('STRIPE_WEBHOOK_SECRET');

/**
 * Stripe Price IDs for each tier and billing interval
 */
export const STRIPE_PRICES = {
  basic: {
    monthly: 'price_1SjVBXIaywrfSlXn3aM5lgZf',
    yearly: 'price_1SjVBXIaywrfSlXn3aM5lgZf', // TODO: Add yearly price when created
  },
  premium: {
    monthly: 'price_1SjVBtIaywrfSlXnWvLryNda',
    yearly: 'price_1SjVBtIaywrfSlXnWvLryNda', // TODO: Add yearly price when created
  },
  enterprise: {
    monthly: 'price_1SjVCCIaywrfSlXnETi0Dw3N',
    yearly: 'price_1SjVCCIaywrfSlXnETi0Dw3N', // TODO: Add yearly price when created
  },
} as const;

/**
 * Mapping from Stripe Price ID to subscription tier
 */
export const TIER_FROM_PRICE: Record<string, 'basic' | 'premium' | 'enterprise'> = {
  'price_1SjVBXIaywrfSlXn3aM5lgZf': 'basic',
  'price_1SjVBtIaywrfSlXnWvLryNda': 'premium',
  'price_1SjVCCIaywrfSlXnETi0Dw3N': 'enterprise',
};

/**
 * Pricing information (in cents for Stripe, display in dollars)
 */
export const PRICING = {
  basic: { monthly: 900, yearly: 9000 },       // $9/mo, $90/yr
  premium: { monthly: 2900, yearly: 29000 },   // $29/mo, $290/yr
  enterprise: { monthly: 9900, yearly: 99000 }, // $99/mo, $990/yr
} as const;

/**
 * Trial period in days
 */
export const TRIAL_PERIOD_DAYS = 14;

/**
 * Grace period in days before suspension for failed payments
 */
export const PAYMENT_GRACE_PERIOD_DAYS = 7;

/**
 * App URLs for Stripe redirects
 */
export const APP_URL = 'https://photodeck.us';
