/**
 * Revenue Analytics Models
 * Used for super-admin revenue dashboard
 */

export type DateRangeOption = 'last6months' | 'last12months';

export interface TierBreakdown {
  basic: number;
  premium: number;
  enterprise: number;
}

export interface TierCount {
  count: number;
  revenue: number;
}

export interface MonthlyRevenue {
  month: string;  // "2025-01"
  total: number;
  byTier: TierBreakdown;
  invoiceCount: number;
  /** Total discount amount for this month */
  discountAmount?: number;
}

export interface CurrentMrr {
  total: number;
  /** MRR before discounts */
  potentialTotal?: number;
  /** Total discount amount being applied */
  discountAmount?: number;
  byTier: {
    basic: TierCount;
    premium: TierCount;
    enterprise: TierCount;
  };
}

export interface ProjectedRevenue {
  month: string;
  projected: number;
  byTier: TierBreakdown;
  /** Expected discount amount for this month */
  discountAmount?: number;
}

export interface RevenueSummary {
  totalRevenue: number;
  averageMonthlyRevenue: number;
  mrrGrowthRate: number;
  /** ARR based on actual MRR (after discounts) */
  arrProjected: number;
  /** ARR based on potential MRR (before discounts) */
  arrPotential?: number;
  activeSubscriptions: number;
  churnedSubscriptions: number;
  churnRate: number;
}

/**
 * Discount/Coupon information from Stripe
 */
export interface DiscountInfo {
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

/**
 * Discount summary for revenue analytics
 */
export interface DiscountSummary {
  totalDiscountsApplied: number;
  totalDiscountAmount: number;
  mrrWithoutDiscounts: number;
  /** Actual MRR after discounts applied */
  actualMrr: number;
  activeDiscounts: DiscountInfo[];
  discountsByType: {
    percentage: number;
    fixedAmount: number;
  };
}

export interface RevenueAnalyticsResponse {
  monthlyRevenue: MonthlyRevenue[];
  currentMrr: CurrentMrr;
  projectedRevenue: ProjectedRevenue[];
  summary: RevenueSummary;
  discounts?: DiscountSummary;
}
