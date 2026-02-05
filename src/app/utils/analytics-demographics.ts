import { DeviceType, ReferrerType, AnalyticsEventMetadata } from '../models/analytics-pro.model';

/**
 * Analytics Demographics Utility
 * Captures device, browser, and referrer information for analytics events
 */

/**
 * Get device type based on viewport width
 */
export function getDeviceType(): DeviceType {
  if (typeof window === 'undefined') return 'desktop';

  const width = window.innerWidth;
  if (width < 768) return 'mobile';
  if (width < 1024) return 'tablet';
  return 'desktop';
}

/**
 * Get browser name from user agent
 */
export function getBrowserName(): string {
  if (typeof navigator === 'undefined') return 'unknown';

  const ua = navigator.userAgent;

  // Check for common browsers in order of specificity
  if (ua.includes('Firefox/')) return 'Firefox';
  if (ua.includes('Edg/')) return 'Edge';
  if (ua.includes('OPR/') || ua.includes('Opera/')) return 'Opera';
  if (ua.includes('Chrome/') && !ua.includes('Chromium/')) return 'Chrome';
  if (ua.includes('Safari/') && !ua.includes('Chrome/')) return 'Safari';
  if (ua.includes('MSIE') || ua.includes('Trident/')) return 'Internet Explorer';

  return 'Other';
}

/**
 * Classify referrer URL into a category
 */
export function classifyReferrer(referrer: string | undefined): ReferrerType {
  if (!referrer || referrer === '') return 'direct';

  const referrerLower = referrer.toLowerCase();

  // Search engines (organic)
  const searchEngines = [
    'google.com',
    'bing.com',
    'yahoo.com',
    'duckduckgo.com',
    'baidu.com',
    'yandex.',
    'ecosia.org',
    'ask.com',
  ];

  for (const engine of searchEngines) {
    if (referrerLower.includes(engine)) {
      return 'organic';
    }
  }

  // Social media
  const socialPlatforms = [
    'facebook.com',
    'fb.com',
    'instagram.com',
    'twitter.com',
    'x.com',
    't.co',
    'linkedin.com',
    'pinterest.com',
    'tiktok.com',
    'snapchat.com',
    'youtube.com',
    'reddit.com',
    'threads.net',
  ];

  for (const platform of socialPlatforms) {
    if (referrerLower.includes(platform)) {
      return 'social';
    }
  }

  // Paid advertising platforms
  const paidPlatforms = [
    'googleads.',
    'doubleclick.',
    'googlesyndication.',
    'adservice.',
    'facebook.com/ads',
    'ads.google.com',
  ];

  for (const platform of paidPlatforms) {
    if (referrerLower.includes(platform)) {
      return 'paid';
    }
  }

  // Check for UTM parameters indicating paid
  if (referrerLower.includes('utm_medium=cpc') ||
      referrerLower.includes('utm_medium=ppc') ||
      referrerLower.includes('utm_medium=paid')) {
    return 'paid';
  }

  // Email providers
  const emailProviders = [
    'mail.google.com',
    'outlook.live.com',
    'mail.yahoo.com',
    'webmail.',
    'mail.',
  ];

  for (const provider of emailProviders) {
    if (referrerLower.includes(provider)) {
      return 'email';
    }
  }

  // UTM medium for email
  if (referrerLower.includes('utm_medium=email')) {
    return 'email';
  }

  // If there's a referrer but we can't classify it, it's a referral
  return 'referral';
}

/**
 * Get the referrer domain (for display purposes)
 */
export function getReferrerDomain(referrer: string | undefined): string {
  if (!referrer) return 'Direct';

  try {
    const url = new URL(referrer);
    // Remove www. prefix for cleaner display
    return url.hostname.replace(/^www\./, '');
  } catch {
    return referrer;
  }
}

/**
 * Get all demographic data for an analytics event
 */
export function getDemographics(): Partial<AnalyticsEventMetadata> {
  return {
    deviceType: getDeviceType(),
    browser: getBrowserName(),
    referrer: typeof document !== 'undefined' ? document.referrer || undefined : undefined,
    referrerType: classifyReferrer(typeof document !== 'undefined' ? document.referrer : undefined),
  };
}

/**
 * Get day of week (0-6, where 0 is Sunday)
 */
export function getDayOfWeek(date: Date = new Date()): number {
  return date.getDay();
}

/**
 * Get hour of day (0-23)
 */
export function getHourOfDay(date: Date = new Date()): number {
  return date.getHours();
}

/**
 * Get day label for display
 */
export function getDayLabel(dayOfWeek: number): string {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return days[dayOfWeek] || 'Unknown';
}

/**
 * Get hour label for display (12-hour format)
 */
export function getHourLabel(hourOfDay: number): string {
  if (hourOfDay === 0) return '12 AM';
  if (hourOfDay === 12) return '12 PM';
  if (hourOfDay < 12) return `${hourOfDay} AM`;
  return `${hourOfDay - 12} PM`;
}

/**
 * Format referrer type for display
 */
export function formatReferrerType(type: string): string {
  const labels: Record<string, string> = {
    direct: 'Direct',
    organic: 'Organic Search',
    social: 'Social Media',
    paid: 'Paid Advertising',
    referral: 'Referral',
    email: 'Email',
  };
  return labels[type] || type;
}

/**
 * Format device type for display
 */
export function formatDeviceType(type: string): string {
  const labels: Record<string, string> = {
    mobile: 'Mobile',
    tablet: 'Tablet',
    desktop: 'Desktop',
  };
  return labels[type] || type;
}

/**
 * Format inquiry source for display
 */
export function formatInquirySource(source: string): string {
  const labels: Record<string, string> = {
    contact_page: 'Contact Page',
    gallery_cta: 'Gallery CTA',
    package_page: 'Package Page',
    promo_banner: 'Promo Banner',
  };
  return labels[source] || source;
}
