import { Timestamp } from '@angular/fire/firestore';

/**
 * Analytics Pro Models
 * Advanced analytics interfaces for Premium/Enterprise tier users
 */

// ============================================================================
// Event Types and Metadata
// ============================================================================

/**
 * Extended analytics event types for Pro tracking
 */
export type AnalyticsEventType =
  | 'gallery_view'
  | 'inquiry'
  | 'promotion_view'
  | 'promotion_click'
  | 'site_entry'
  | 'page_view'
  | 'gallery_access'
  | 'inquiry_submit'
  | 'image_view'
  | 'lightbox_open'
  | 'gallery_scroll';

/**
 * Device type classification
 */
export type DeviceType = 'mobile' | 'tablet' | 'desktop';

/**
 * Referrer classification
 */
export type ReferrerType = 'direct' | 'organic' | 'social' | 'paid' | 'referral' | 'email';

/**
 * Inquiry source tracking
 */
export type InquirySourceType = 'contact_page' | 'gallery_cta' | 'package_page' | 'promo_banner';

/**
 * Extended metadata for analytics events
 */
export interface AnalyticsEventMetadata {
  // Demographics
  deviceType?: DeviceType;
  browser?: string;
  location?: {
    country?: string;
    region?: string;
    city?: string;
  };
  referrer?: string;
  referrerType?: ReferrerType;

  // Funnel tracking
  sessionId?: string;
  funnelPosition?: number;

  // Gallery engagement
  galleryId?: string;
  galleryTitle?: string;
  imageIndex?: number;
  timeOnGallery?: number;
  scrollDepth?: number;

  // Inquiry tracking
  inquiryId?: string;
  inquiryType?: string;
  inquirySource?: InquirySourceType;
  packageInterest?: string;

  // Promotion tracking
  promotionId?: string;
  promotionName?: string;
  promotionScope?: 'site_wide' | 'per_product';
  isPromoPeriod?: boolean;

  // Image tracking
  imageUrl?: string;
  imageCount?: number;
}

/**
 * Extended analytics event with Pro metadata
 */
export interface AnalyticsEventPro {
  type: AnalyticsEventType;
  tenantId: string;
  timestamp: Timestamp;
  metadata: AnalyticsEventMetadata;
  dayOfWeek?: number; // 0-6 for heatmap (0 = Sunday)
  hourOfDay?: number; // 0-23 for heatmap
}

// ============================================================================
// Lead/Inquiry Insights
// ============================================================================

/**
 * Heatmap data for peak times visualization
 */
export interface HeatmapData {
  dayOfWeek: number; // 0-6 (Sunday-Saturday)
  hourOfDay: number; // 0-23
  count: number;
  dayLabel?: string; // 'Sun', 'Mon', etc.
  hourLabel?: string; // '12 AM', '1 PM', etc.
}

/**
 * Heatmap configuration for display
 */
export interface HeatmapConfig {
  data: HeatmapData[];
  maxCount: number;
  totalCount: number;
}

/**
 * Inquiry source breakdown
 */
export interface InquirySource {
  source: InquirySourceType | string;
  sourceLabel: string; // Human-readable label
  count: number;
  percentage: number;
}

/**
 * Response time metrics
 */
export interface ResponseMetrics {
  averageResponseMinutes: number;
  medianResponseMinutes: number;
  responsesWithin1Hour: number;
  responsesWithin1HourPercent: number;
  responsesWithin24Hours: number;
  responsesWithin24HoursPercent: number;
  totalResponded: number;
  totalMessages: number;
}

// ============================================================================
// Gallery Engagement
// ============================================================================

/**
 * Client behavior metrics for a gallery
 */
export interface GalleryBehavior {
  galleryId: string;
  galleryTitle: string;
  clientName?: string;
  avgTimeSpentSeconds: number;
  avgScrollDepth: number; // 0-100
  lightboxOpenRate: number; // 0-100
  totalViews: number;
  uniqueVisitors: number;
  imageViewCount: number;
}

/**
 * Image view statistics
 */
export interface ImageViewStats {
  imageUrl: string;
  thumbnailUrl?: string;
  galleryId: string;
  galleryTitle: string;
  viewCount: number;
  lightboxOpens: number;
  rank: number;
}

/**
 * Gallery access pattern (timeline entry)
 */
export interface GalleryAccessPattern {
  timestamp: Date | Timestamp;
  galleryId: string;
  galleryTitle: string;
  deviceType: DeviceType;
  duration?: number; // seconds
}

// ============================================================================
// Business Trends
// ============================================================================

/**
 * Month-over-month comparison data
 */
export interface MoMComparison {
  currentPeriod: {
    label: string;
    inquiries: number;
    galleryViews: number;
    conversions: number;
  };
  previousPeriod: {
    label: string;
    inquiries: number;
    galleryViews: number;
    conversions: number;
  };
  changes: {
    inquiriesChange: number;
    inquiriesChangePercent: number;
    viewsChange: number;
    viewsChangePercent: number;
    conversionsChange: number;
    conversionsChangePercent: number;
  };
}

/**
 * Seasonal pattern data
 */
export interface SeasonalPattern {
  month: number; // 1-12
  monthLabel: string; // 'January', 'February', etc.
  inquiryCount: number;
  avgInquiries: number;
  isBusySeason: boolean;
}

/**
 * Package popularity trend
 */
export interface PackageTrend {
  packageName: string;
  periods: {
    label: string;
    count: number;
    percentage: number;
  }[];
  trend: 'up' | 'down' | 'stable';
  trendPercent: number;
}

// ============================================================================
// Promotion Analytics
// ============================================================================

/**
 * Promotion period metrics
 */
export interface PromoPeriodMetrics {
  views: number;
  clicks: number;
  inquiries: number;
  ctr: number; // Click-through rate (0-100)
  conversionRate: number; // Inquiries/views (0-100)
}

/**
 * Promo vs baseline comparison
 */
export interface PromoComparison {
  promotionId: string;
  promotionName: string;
  promoPeriod: PromoPeriodMetrics & {
    startDate: Date | Timestamp;
    endDate: Date | Timestamp;
  };
  baseline: PromoPeriodMetrics & {
    startDate: Date | Timestamp;
    endDate: Date | Timestamp;
  };
  lift: {
    viewsLift: number; // Percentage change
    clicksLift: number;
    inquiriesLift: number;
    ctrLift: number;
  };
}

/**
 * Demographic breakdown entry
 */
export interface DemographicEntry {
  label: string;
  count: number;
  percentage: number;
}

/**
 * Full demographic breakdown
 */
export interface DemographicBreakdown {
  byDevice: DemographicEntry[];
  byBrowser: DemographicEntry[];
  byLocation: DemographicEntry[];
  byReferrer: DemographicEntry[];
  totalEvents: number;
}

// ============================================================================
// Conversion Funnel
// ============================================================================

/**
 * Funnel stage data
 */
export interface FunnelStage {
  name: string;
  label: string; // Human-readable label
  count: number;
  conversionRate: number; // % that reached this stage from previous
  dropOffRate: number; // % that dropped off at this stage
  dropOffCount: number;
}

/**
 * Complete funnel data
 */
export interface FunnelData {
  stages: FunnelStage[];
  overallConversionRate: number; // Site Entry to Inquiry
  totalEntries: number;
  totalConversions: number;
  dateRange: {
    start: Date;
    end: Date;
    label: string;
  };
}

/**
 * Funnel stage definitions
 * Tracks the customer journey from gallery visit to inquiry
 */
export const FUNNEL_STAGES = [
  { name: 'gallery_view', label: 'Gallery Visits', position: 1 },
  { name: 'gallery_scroll', label: 'Engaged Visitors', position: 2 },
  { name: 'lightbox_open', label: 'Viewed Images', position: 3 },
  { name: 'inquiry_submit', label: 'Inquiries', position: 4 },
] as const;

// ============================================================================
// Analytics Pro Dashboard State
// ============================================================================

/**
 * Analytics Pro tab types
 */
export type AnalyticsProTab =
  | 'overview'
  | 'lead-insights'
  | 'gallery-insights'
  | 'promotions'
  | 'funnel';

/**
 * Date range preset options
 */
export type DateRangePreset = 'week' | 'month' | 'quarter' | 'year' | 'custom';

/**
 * Analytics Pro dashboard state
 */
export interface AnalyticsProState {
  selectedTab: AnalyticsProTab;
  dateRangePreset: DateRangePreset;
  customDateRange?: {
    start: Date;
    end: Date;
  };
  isLoading: boolean;
  error?: string;
}
