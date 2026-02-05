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
    yearly: 'price_1SjVBXIaywrfSlXn3aM5lgZf',
  },
  premium: {
    monthly: 'price_1SuFG6IaywrfSlXnWYQl0kJy',
    yearly: 'price_1SuFG6IaywrfSlXnWYQl0kJy',
  },
  enterprise: {
    monthly: 'price_1SuFF3IaywrfSlXnQ4a7WKCc',
    yearly: 'price_1SuFF3IaywrfSlXnQ4a7WKCc',
  },
} as const;

/**
 * Mapping from Stripe Price ID to subscription tier
 */
export const TIER_FROM_PRICE: Record<string, 'basic' | 'premium' | 'enterprise'> = {
  'price_1SjVBXIaywrfSlXn3aM5lgZf': 'basic',
  'price_1SuFG6IaywrfSlXnWYQl0kJy': 'premium',
  'price_1SuFF3IaywrfSlXnQ4a7WKCc': 'enterprise',
};

/**
 * Pricing information (in cents for Stripe)
 * IMPORTANT: Keep in sync with frontend payment.model.ts
 */
export const PRICING = {
  basic: { monthly: 900, yearly: 8600 },       // $9/mo, $86/yr (20% savings)
  premium: { monthly: 1900, yearly: 18200 },   // $19/mo, $182/yr (20% savings)
  enterprise: { monthly: 2900, yearly: 27800 }, // $29/mo, $278/yr (20% savings)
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

/**
 * Firebase Web API Key
 * Used for calling Firebase Auth REST API (e.g., sending password reset emails)
 * This is the same key used in your Firebase web app config
 * Find it in Firebase Console > Project Settings > General > Web API Key
 */
export const FIREBASE_WEB_API_KEY = 'AIzaSyDP6PQ_aQtE9M_zB2n-TiU6HY2mfKxm5BU';

// ============================================
// Instagram/Facebook Configuration
// ============================================

/**
 * Facebook App secrets for Instagram integration
 * Set via Firebase CLI:
 * firebase functions:secrets:set FACEBOOK_APP_ID
 * firebase functions:secrets:set FACEBOOK_APP_SECRET
 */
export const facebookAppId = defineSecret('FACEBOOK_APP_ID');
export const facebookAppSecret = defineSecret('FACEBOOK_APP_SECRET');

/**
 * Instagram OAuth scopes
 * - instagram_basic: Access profile info
 * - instagram_content_publish: Post to Instagram
 */
export const INSTAGRAM_SCOPES = [
  'instagram_basic',
  'instagram_content_publish',
  'pages_show_list',
  'pages_read_engagement',
];

/**
 * Instagram OAuth redirect URI
 */
export const INSTAGRAM_REDIRECT_URI = 'https://us-central1-photodeck-881c2.cloudfunctions.net/instagramOAuthCallback';
