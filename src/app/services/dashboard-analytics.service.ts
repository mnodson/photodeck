import { Injectable, inject } from '@angular/core';
import { Firestore, collection, collectionData, query, where, Timestamp, orderBy, limit, getDocs } from '@angular/fire/firestore';
import { Observable, combineLatest, map, of, catchError, from } from 'rxjs';
import { ContactMessage } from './contact-message.service';
import { PersonalGallery } from '../models/gallery.model';
import { Promotion } from '../models/promotion.model';
import { TenantService } from './tenant.service';
import { AnalyticsEvent } from './analytics.service';
import {
  HeatmapData,
  HeatmapConfig,
  InquirySource,
  ResponseMetrics,
  GalleryBehavior,
  ImageViewStats,
  MoMComparison,
  PackageTrend,
  PromoComparison,
  DemographicBreakdown,
  DemographicEntry,
  FunnelData,
  FunnelStage,
  FUNNEL_STAGES,
  AnalyticsEventPro,
} from '../models/analytics-pro.model';
import {
  getDayLabel,
  getHourLabel,
  formatReferrerType,
  formatDeviceType,
  formatInquirySource,
} from '../utils/analytics-demographics';

export interface DateRange {
  start: Date;
  end: Date;
  label: string;
}

export interface MetricCard {
  title: string;
  value: number | string;
  change?: number;
  changeLabel?: string;
  trend?: 'up' | 'down' | 'neutral';
  icon?: string;
}

export interface InquiryByType {
  type: string;
  count: number;
  percentage: number;
}

export interface PackageInterest {
  packageName: string;
  count: number;
  percentage: number;
}

export interface GalleryStats {
  galleryId: string;
  title: string;
  clientName: string;
  views: number;
  lastAccessed?: Date;
  imageCount: number;
  createdAt: Date;
}

export interface PromotionStats {
  promotion: Promotion;
  views: number;
  clicks: number;
  dismissals: number;
  ctr: number;
  conversionRate: number;
}

export interface DashboardMetrics {
  // Overview metrics
  totalInquiries: number;
  inquiriesThisWeek: number;
  inquiriesChange: number;
  totalGalleryViews: number;
  galleryViewsThisWeek: number;
  galleryViewsChange: number;
  activePromotions: number;
  conversionRate: number;

  // Inquiry analytics
  inquiriesByType: InquiryByType[];
  packageInterest: PackageInterest[];
  inquiriesOverTime: { date: string; count: number }[];

  // Gallery analytics
  topGalleries: GalleryStats[];
  totalGalleries: number;
  activeGalleries: number;

  // Promotion analytics
  promotionStats: PromotionStats[];
}

@Injectable({
  providedIn: 'root'
})
export class DashboardAnalyticsService {
  private firestore: Firestore = inject(Firestore);
  private tenantService = inject(TenantService);

  getDateRange(preset: 'week' | 'month' | 'quarter' | 'year' | 'custom', customStart?: Date, customEnd?: Date): DateRange {
    const now = new Date();
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
    let start: Date;
    let label: string;

    switch (preset) {
      case 'week':
        start = new Date(now);
        start.setDate(now.getDate() - 7);
        start.setHours(0, 0, 0, 0);
        label = 'Last 7 Days';
        break;
      case 'month':
        start = new Date(now);
        start.setDate(now.getDate() - 30);
        start.setHours(0, 0, 0, 0);
        label = 'Last 30 Days';
        break;
      case 'quarter':
        start = new Date(now);
        start.setDate(now.getDate() - 90);
        start.setHours(0, 0, 0, 0);
        label = 'Last 90 Days';
        break;
      case 'year':
        start = new Date(now);
        start.setFullYear(now.getFullYear() - 1);
        start.setHours(0, 0, 0, 0);
        label = 'Last Year';
        break;
      case 'custom':
        if (!customStart || !customEnd) {
          throw new Error('Custom date range requires start and end dates');
        }
        start = customStart;
        label = 'Custom Range';
        return { start, end: customEnd, label };
      default:
        start = new Date(now);
        start.setDate(now.getDate() - 30);
        start.setHours(0, 0, 0, 0);
        label = 'Last 30 Days';
    }

    return { start, end, label };
  }

  getDashboardMetrics(dateRange: DateRange): Observable<DashboardMetrics> {
    // Get current tenant
    const currentTenant = this.tenantService.currentTenant();
    if (!currentTenant) {
      throw new Error('No tenant context available');
    }

    const messagesRef = collection(this.firestore, 'contact-messages');
    const galleriesRef = collection(this.firestore, 'personal-galleries');
    const promotionsRef = collection(this.firestore, 'promotions');
    const analyticsRef = collection(this.firestore, 'analytics-events');

    // Query messages in date range (filtered by tenant)
    const messagesQuery = query(
      messagesRef,
      where('tenantId', '==', currentTenant.id),
      where('createdAt', '>=', Timestamp.fromDate(dateRange.start)),
      where('createdAt', '<=', Timestamp.fromDate(dateRange.end))
    );

    // Query all messages for comparison (previous period, filtered by tenant)
    const previousStart = new Date(dateRange.start);
    previousStart.setDate(previousStart.getDate() - (dateRange.end.getTime() - dateRange.start.getTime()) / (1000 * 60 * 60 * 24));

    const previousMessagesQuery = query(
      messagesRef,
      where('tenantId', '==', currentTenant.id),
      where('createdAt', '>=', Timestamp.fromDate(previousStart)),
      where('createdAt', '<', Timestamp.fromDate(dateRange.start))
    );

    // Query galleries (filtered by tenant)
    const galleriesQuery = query(
      galleriesRef,
      where('tenantId', '==', currentTenant.id)
    );

    // Query active promotions (filtered by tenant)
    const activePromotionsQuery = query(
      promotionsRef,
      where('tenantId', '==', currentTenant.id),
      where('isActive', '==', true)
    );

    // Query gallery view events for current period
    const currentViewsQuery = query(
      analyticsRef,
      where('tenantId', '==', currentTenant.id),
      where('type', '==', 'gallery_view'),
      where('timestamp', '>=', Timestamp.fromDate(dateRange.start)),
      where('timestamp', '<=', Timestamp.fromDate(dateRange.end))
    );

    // Query gallery view events for previous period
    const previousViewsQuery = query(
      analyticsRef,
      where('tenantId', '==', currentTenant.id),
      where('type', '==', 'gallery_view'),
      where('timestamp', '>=', Timestamp.fromDate(previousStart)),
      where('timestamp', '<', Timestamp.fromDate(dateRange.start))
    );

    // Wrap all queries with error handling for resilience
    const messagesData = (collectionData(messagesQuery, { idField: 'id' }) as Observable<ContactMessage[]>).pipe(
      catchError(() => of([] as ContactMessage[]))
    );
    const previousMessagesData = (collectionData(previousMessagesQuery, { idField: 'id' }) as Observable<ContactMessage[]>).pipe(
      catchError(() => of([] as ContactMessage[]))
    );
    const galleriesData = (collectionData(galleriesQuery, { idField: 'id' }) as Observable<PersonalGallery[]>).pipe(
      catchError(() => of([] as PersonalGallery[]))
    );
    const promotionsData = (collectionData(activePromotionsQuery, { idField: 'id' }) as Observable<Promotion[]>).pipe(
      catchError(() => of([] as Promotion[]))
    );
    const currentViewsData = (collectionData(currentViewsQuery, { idField: 'id' }) as Observable<AnalyticsEvent[]>).pipe(
      catchError(() => of([] as AnalyticsEvent[]))
    );
    const previousViewsData = (collectionData(previousViewsQuery, { idField: 'id' }) as Observable<AnalyticsEvent[]>).pipe(
      catchError(() => of([] as AnalyticsEvent[]))
    );

    return combineLatest([
      messagesData,
      previousMessagesData,
      galleriesData,
      promotionsData,
      currentViewsData,
      previousViewsData
    ]).pipe(
      map(([messages, previousMessages, galleries, promotions, currentViews, previousViews]) => {
        return this.calculateMetrics(messages, previousMessages, galleries, promotions, dateRange, currentViews, previousViews);
      })
    );
  }

  private calculateMetrics(
    messages: ContactMessage[],
    previousMessages: ContactMessage[],
    galleries: PersonalGallery[],
    promotions: Promotion[],
    dateRange: DateRange,
    currentViews: AnalyticsEvent[] = [],
    previousViews: AnalyticsEvent[] = []
  ): DashboardMetrics {
    // Calculate inquiry metrics
    const totalInquiries = messages.length;
    const previousInquiries = previousMessages.length;
    const inquiriesChange = previousInquiries > 0
      ? ((totalInquiries - previousInquiries) / previousInquiries) * 100
      : (totalInquiries > 0 ? 100 : 0); // Show 100% if we have inquiries but no previous data

    // Inquiries by type
    const typeCount = new Map<string, number>();
    messages.forEach(msg => {
      const type = msg.inquiryType || 'general';
      typeCount.set(type, (typeCount.get(type) || 0) + 1);
    });

    const inquiriesByType: InquiryByType[] = Array.from(typeCount.entries()).map(([type, count]) => ({
      type: this.formatInquiryType(type),
      count,
      percentage: totalInquiries > 0 ? (count / totalInquiries) * 100 : 0
    }));

    // Package interest
    const packageCount = new Map<string, number>();
    messages
      .filter(msg => msg.packageInterest && msg.packageInterest.trim() !== '')
      .forEach(msg => {
        const pkgName = msg.packageInterest!;
        packageCount.set(pkgName, (packageCount.get(pkgName) || 0) + 1);
      });

    const packageInterest: PackageInterest[] = Array.from(packageCount.entries())
      .map(([packageName, count]) => ({
        packageName,
        count,
        percentage: totalInquiries > 0 ? (count / totalInquiries) * 100 : 0
      }))
      .sort((a, b) => b.count - a.count);

    // Inquiries over time (daily breakdown)
    const inquiriesOverTime = this.groupInquiriesByDate(messages, dateRange);

    // Gallery analytics
    const now = new Date();
    const activeGalleries = galleries.filter(g => {
      const expiresAt = g.expiresAt instanceof Date ? g.expiresAt : (g.expiresAt as any).toDate();
      return g.isActive && expiresAt > now;
    }).length;

    // Use tracked analytics events for accurate period comparison
    const currentPeriodViews = currentViews.length;
    const previousPeriodViews = previousViews.length;

    // Calculate gallery views change based on tracked events
    const galleryViewsChange = previousPeriodViews > 0
      ? ((currentPeriodViews - previousPeriodViews) / previousPeriodViews) * 100
      : (currentPeriodViews > 0 ? 100 : 0);

    // Total views from galleries (cumulative) + period views from events
    const totalGalleryViews = galleries.reduce((sum, g) => sum + (g.accessCount || 0), 0);
    const galleryViewsThisWeek = currentPeriodViews;

    const topGalleries: GalleryStats[] = galleries
      .filter(g => g.isActive && g.accessCount && g.accessCount > 0)
      .sort((a, b) => (b.accessCount || 0) - (a.accessCount || 0))
      .slice(0, 10)
      .map(g => ({
        galleryId: g.id || '',
        title: g.title,
        clientName: g.clientName,
        views: g.accessCount || 0,
        lastAccessed: g.lastAccessedAt ? (g.lastAccessedAt instanceof Date ? g.lastAccessedAt : (g.lastAccessedAt as any).toDate()) : undefined,
        imageCount: g.imageUrls?.length || 0,
        createdAt: g.createdAt instanceof Date ? g.createdAt : (g.createdAt as any).toDate()
      }));

    // Filter promotions that are actually active and within date range
    const activePromotionsNow = promotions.filter(promo => {
      const now = new Date();
      const startDate = promo.startDate instanceof Date ? promo.startDate : (promo.startDate as any).toDate();
      const endDate = promo.endDate instanceof Date ? promo.endDate : (promo.endDate as any).toDate();
      return promo.isActive && now >= startDate && now <= endDate;
    });

    // Promotion analytics (placeholder - would need actual analytics events from Firebase Analytics)
    const promotionStats: PromotionStats[] = activePromotionsNow.map(promo => ({
      promotion: promo,
      views: 0, // Would come from Firebase Analytics
      clicks: 0, // Would come from Firebase Analytics
      dismissals: 0, // Would come from Firebase Analytics
      ctr: 0,
      conversionRate: 0
    }));

    // Conversion rate (placeholder - would need booking/conversion data)
    const conversionRate = 0; // Would be calculated from bookings vs inquiries

    return {
      totalInquiries,
      inquiriesThisWeek: totalInquiries,
      inquiriesChange,
      totalGalleryViews,
      galleryViewsThisWeek,
      galleryViewsChange,
      activePromotions: activePromotionsNow.length,
      conversionRate,
      inquiriesByType,
      packageInterest,
      inquiriesOverTime,
      topGalleries,
      totalGalleries: galleries.length,
      activeGalleries,
      promotionStats
    };
  }

  private formatInquiryType(type: string): string {
    const typeMap: Record<string, string> = {
      'general': 'General Inquiry',
      'consultation': 'Consultation',
      'quote': 'Quote Request',
      'package': 'Package Inquiry',
      'booking': 'Booking Request'
    };
    return typeMap[type] || type;
  }

  private groupInquiriesByDate(messages: ContactMessage[], dateRange: DateRange): { date: string; count: number }[] {
    const dailyCount = new Map<string, number>();

    // Initialize all dates in range with 0
    const currentDate = new Date(dateRange.start);
    while (currentDate <= dateRange.end) {
      const dateKey = currentDate.toISOString().split('T')[0];
      dailyCount.set(dateKey, 0);
      currentDate.setDate(currentDate.getDate() + 1);
    }

    // Count messages by date
    messages.forEach(msg => {
      if (msg.createdAt) {
        const date = msg.createdAt.toDate();
        const dateKey = date.toISOString().split('T')[0];
        dailyCount.set(dateKey, (dailyCount.get(dateKey) || 0) + 1);
      }
    });

    return Array.from(dailyCount.entries())
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  private isDateInRange(date: Date, range: DateRange): boolean {
    return date >= range.start && date <= range.end;
  }

  // Get metric cards for overview
  getMetricCards(metrics: DashboardMetrics): MetricCard[] {
    const cards: MetricCard[] = [
      {
        title: 'Total Inquiries',
        value: metrics.totalInquiries,
        change: metrics.inquiriesChange,
        changeLabel: 'vs previous period',
        trend: metrics.inquiriesChange > 0 ? 'up' : metrics.inquiriesChange < 0 ? 'down' : 'neutral',
        icon: 'mail'
      },
      {
        title: 'Gallery Views',
        value: metrics.galleryViewsThisWeek,
        change: metrics.galleryViewsChange,
        changeLabel: 'vs previous period',
        trend: metrics.galleryViewsChange > 0 ? 'up' : metrics.galleryViewsChange < 0 ? 'down' : 'neutral',
        icon: 'eye'
      },
      {
        title: 'Active Galleries',
        value: metrics.activeGalleries,
        icon: 'image'
      },
      {
        title: 'Active Promotions',
        value: metrics.activePromotions,
        icon: 'tag'
      }
    ];

    return cards;
  }

  // ============================================================================
  // Analytics Pro Methods - Lead Insights
  // ============================================================================

  /**
   * Get inquiry heatmap data showing peak times (day of week × hour of day)
   */
  getInquiryHeatmapData(dateRange: DateRange): Observable<HeatmapConfig> {
    const currentTenant = this.tenantService.currentTenant();
    if (!currentTenant) {
      return of({ data: [], maxCount: 0, totalCount: 0 });
    }

    const analyticsRef = collection(this.firestore, 'analytics-events');
    const eventsQuery = query(
      analyticsRef,
      where('tenantId', '==', currentTenant.id),
      where('type', '==', 'inquiry_submit'),
      where('timestamp', '>=', Timestamp.fromDate(dateRange.start)),
      where('timestamp', '<=', Timestamp.fromDate(dateRange.end))
    );

    return (collectionData(eventsQuery) as Observable<AnalyticsEventPro[]>).pipe(
      map(events => {
        // Initialize heatmap grid (7 days × 24 hours)
        const heatmapMap = new Map<string, number>();

        // Process events
        events.forEach(event => {
          if (event.dayOfWeek !== undefined && event.hourOfDay !== undefined) {
            const key = `${event.dayOfWeek}-${event.hourOfDay}`;
            heatmapMap.set(key, (heatmapMap.get(key) || 0) + 1);
          }
        });

        // Build heatmap data array
        const data: HeatmapData[] = [];
        let maxCount = 0;

        for (let day = 0; day < 7; day++) {
          for (let hour = 0; hour < 24; hour++) {
            const key = `${day}-${hour}`;
            const count = heatmapMap.get(key) || 0;
            maxCount = Math.max(maxCount, count);

            data.push({
              dayOfWeek: day,
              hourOfDay: hour,
              count,
              dayLabel: getDayLabel(day),
              hourLabel: getHourLabel(hour),
            });
          }
        }

        return {
          data,
          maxCount,
          totalCount: events.length,
        };
      }),
      catchError(() => of({ data: [], maxCount: 0, totalCount: 0 }))
    );
  }

  /**
   * Get inquiry source breakdown
   */
  getInquirySourceBreakdown(dateRange: DateRange): Observable<InquirySource[]> {
    const currentTenant = this.tenantService.currentTenant();
    if (!currentTenant) {
      return of([]);
    }

    const messagesRef = collection(this.firestore, 'contact-messages');
    const messagesQuery = query(
      messagesRef,
      where('tenantId', '==', currentTenant.id),
      where('createdAt', '>=', Timestamp.fromDate(dateRange.start)),
      where('createdAt', '<=', Timestamp.fromDate(dateRange.end))
    );

    return (collectionData(messagesQuery) as Observable<ContactMessage[]>).pipe(
      map(messages => {
        const sourceCount = new Map<string, number>();
        const total = messages.length;

        messages.forEach(msg => {
          const source = msg.source || 'contact_page'; // Default to contact_page for legacy messages
          sourceCount.set(source, (sourceCount.get(source) || 0) + 1);
        });

        const sources: InquirySource[] = Array.from(sourceCount.entries()).map(([source, count]) => ({
          source,
          sourceLabel: formatInquirySource(source),
          count,
          percentage: total > 0 ? (count / total) * 100 : 0,
        }));

        return sources.sort((a, b) => b.count - a.count);
      }),
      catchError(() => of([]))
    );
  }

  /**
   * Get response time metrics
   */
  getResponseTimeMetrics(dateRange: DateRange): Observable<ResponseMetrics> {
    const currentTenant = this.tenantService.currentTenant();
    if (!currentTenant) {
      return of({
        averageResponseMinutes: 0,
        medianResponseMinutes: 0,
        responsesWithin1Hour: 0,
        responsesWithin1HourPercent: 0,
        responsesWithin24Hours: 0,
        responsesWithin24HoursPercent: 0,
        totalResponded: 0,
        totalMessages: 0,
      });
    }

    const messagesRef = collection(this.firestore, 'contact-messages');
    const messagesQuery = query(
      messagesRef,
      where('tenantId', '==', currentTenant.id),
      where('createdAt', '>=', Timestamp.fromDate(dateRange.start)),
      where('createdAt', '<=', Timestamp.fromDate(dateRange.end))
    );

    return (collectionData(messagesQuery) as Observable<ContactMessage[]>).pipe(
      map(messages => {
        const totalMessages = messages.length;
        const respondedMessages = messages.filter(m => m.responseTimeMinutes !== undefined);
        const totalResponded = respondedMessages.length;

        if (totalResponded === 0) {
          return {
            averageResponseMinutes: 0,
            medianResponseMinutes: 0,
            responsesWithin1Hour: 0,
            responsesWithin1HourPercent: 0,
            responsesWithin24Hours: 0,
            responsesWithin24HoursPercent: 0,
            totalResponded: 0,
            totalMessages,
          };
        }

        const responseTimes = respondedMessages.map(m => m.responseTimeMinutes!).sort((a, b) => a - b);

        // Calculate average
        const sum = responseTimes.reduce((acc, val) => acc + val, 0);
        const averageResponseMinutes = sum / totalResponded;

        // Calculate median
        const midIndex = Math.floor(totalResponded / 2);
        const medianResponseMinutes = totalResponded % 2 === 0
          ? (responseTimes[midIndex - 1] + responseTimes[midIndex]) / 2
          : responseTimes[midIndex];

        // Calculate within thresholds
        const responsesWithin1Hour = responseTimes.filter(t => t <= 60).length;
        const responsesWithin24Hours = responseTimes.filter(t => t <= 1440).length; // 1440 = 24 * 60

        return {
          averageResponseMinutes: Math.round(averageResponseMinutes),
          medianResponseMinutes: Math.round(medianResponseMinutes),
          responsesWithin1Hour,
          responsesWithin1HourPercent: totalResponded > 0 ? (responsesWithin1Hour / totalResponded) * 100 : 0,
          responsesWithin24Hours,
          responsesWithin24HoursPercent: totalResponded > 0 ? (responsesWithin24Hours / totalResponded) * 100 : 0,
          totalResponded,
          totalMessages,
        };
      }),
      catchError(() => of({
        averageResponseMinutes: 0,
        medianResponseMinutes: 0,
        responsesWithin1Hour: 0,
        responsesWithin1HourPercent: 0,
        responsesWithin24Hours: 0,
        responsesWithin24HoursPercent: 0,
        totalResponded: 0,
        totalMessages: 0,
      }))
    );
  }

  // ============================================================================
  // Analytics Pro Methods - Gallery Engagement
  // ============================================================================

  /**
   * Get gallery behavior metrics
   */
  getGalleryBehaviorMetrics(dateRange: DateRange): Observable<GalleryBehavior[]> {
    const currentTenant = this.tenantService.currentTenant();
    if (!currentTenant) {
      return of([]);
    }

    const analyticsRef = collection(this.firestore, 'analytics-events');
    const galleriesRef = collection(this.firestore, 'personal-galleries');

    // Get gallery scroll events (which contain engagement data)
    const scrollEventsQuery = query(
      analyticsRef,
      where('tenantId', '==', currentTenant.id),
      where('type', '==', 'gallery_scroll'),
      where('timestamp', '>=', Timestamp.fromDate(dateRange.start)),
      where('timestamp', '<=', Timestamp.fromDate(dateRange.end))
    );

    // Get lightbox open events
    const lightboxEventsQuery = query(
      analyticsRef,
      where('tenantId', '==', currentTenant.id),
      where('type', '==', 'lightbox_open'),
      where('timestamp', '>=', Timestamp.fromDate(dateRange.start)),
      where('timestamp', '<=', Timestamp.fromDate(dateRange.end))
    );

    // Get gallery view events
    const viewEventsQuery = query(
      analyticsRef,
      where('tenantId', '==', currentTenant.id),
      where('type', '==', 'gallery_view'),
      where('timestamp', '>=', Timestamp.fromDate(dateRange.start)),
      where('timestamp', '<=', Timestamp.fromDate(dateRange.end))
    );

    // Get galleries for titles
    const galleriesQuery = query(
      galleriesRef,
      where('tenantId', '==', currentTenant.id)
    );

    return combineLatest([
      (collectionData(scrollEventsQuery) as Observable<AnalyticsEventPro[]>).pipe(catchError(() => of([]))),
      (collectionData(lightboxEventsQuery) as Observable<AnalyticsEventPro[]>).pipe(catchError(() => of([]))),
      (collectionData(viewEventsQuery) as Observable<AnalyticsEventPro[]>).pipe(catchError(() => of([]))),
      (collectionData(galleriesQuery, { idField: 'id' }) as Observable<PersonalGallery[]>).pipe(catchError(() => of([]))),
    ]).pipe(
      map(([scrollEvents, lightboxEvents, viewEvents, galleries]) => {
        // Build gallery lookup
        const galleryMap = new Map(galleries.map(g => [g.id, g]));

        // Aggregate by gallery
        const galleryMetrics = new Map<string, {
          scrollDepths: number[];
          timeSpentValues: number[];
          lightboxCount: number;
          viewCount: number;
          sessions: Set<string>;
        }>();

        // Process scroll events
        scrollEvents.forEach(event => {
          const galleryId = event.metadata?.galleryId;
          if (!galleryId) return;

          if (!galleryMetrics.has(galleryId)) {
            galleryMetrics.set(galleryId, {
              scrollDepths: [],
              timeSpentValues: [],
              lightboxCount: 0,
              viewCount: 0,
              sessions: new Set(),
            });
          }

          const metrics = galleryMetrics.get(galleryId)!;
          if (event.metadata?.scrollDepth !== undefined) {
            metrics.scrollDepths.push(event.metadata.scrollDepth);
          }
          if (event.metadata?.timeOnGallery !== undefined) {
            metrics.timeSpentValues.push(event.metadata.timeOnGallery);
          }
          if (event.metadata?.sessionId) {
            metrics.sessions.add(event.metadata.sessionId);
          }
        });

        // Process lightbox events
        lightboxEvents.forEach(event => {
          const galleryId = event.metadata?.galleryId;
          if (!galleryId) return;

          if (!galleryMetrics.has(galleryId)) {
            galleryMetrics.set(galleryId, {
              scrollDepths: [],
              timeSpentValues: [],
              lightboxCount: 0,
              viewCount: 0,
              sessions: new Set(),
            });
          }

          const metrics = galleryMetrics.get(galleryId)!;
          metrics.lightboxCount++;

          // Also count sessions from lightbox events
          if (event.metadata?.sessionId) {
            metrics.sessions.add(event.metadata.sessionId);
          }
        });

        // Process view events
        viewEvents.forEach(event => {
          const galleryId = event.metadata?.galleryId;
          if (!galleryId) return;

          if (!galleryMetrics.has(galleryId)) {
            galleryMetrics.set(galleryId, {
              scrollDepths: [],
              timeSpentValues: [],
              lightboxCount: 0,
              viewCount: 0,
              sessions: new Set(),
            });
          }

          const metrics = galleryMetrics.get(galleryId)!;
          metrics.viewCount++;

          // Count unique visitors from view events (sessionId is added by storeAnalyticsEventPro)
          if (event.metadata?.sessionId) {
            metrics.sessions.add(event.metadata.sessionId);
          }
        });

        // Build result
        const results: GalleryBehavior[] = [];

        galleryMetrics.forEach((metrics, galleryId) => {
          const gallery = galleryMap.get(galleryId);
          if (!gallery) return;

          const avgScrollDepth = metrics.scrollDepths.length > 0
            ? metrics.scrollDepths.reduce((a, b) => a + b, 0) / metrics.scrollDepths.length
            : 0;

          const avgTimeSpent = metrics.timeSpentValues.length > 0
            ? metrics.timeSpentValues.reduce((a, b) => a + b, 0) / metrics.timeSpentValues.length
            : 0;

          const lightboxOpenRate = metrics.viewCount > 0
            ? (metrics.lightboxCount / metrics.viewCount) * 100
            : 0;

          results.push({
            galleryId,
            galleryTitle: gallery.title,
            clientName: gallery.clientName,
            avgTimeSpentSeconds: Math.round(avgTimeSpent),
            avgScrollDepth: Math.round(avgScrollDepth),
            lightboxOpenRate: Math.round(lightboxOpenRate * 10) / 10,
            totalViews: metrics.viewCount,
            uniqueVisitors: metrics.sessions.size,
            imageViewCount: metrics.lightboxCount,
          });
        });

        return results.sort((a, b) => b.totalViews - a.totalViews);
      }),
      catchError(() => of([]))
    );
  }

  /**
   * Get most viewed images
   */
  getMostViewedImages(dateRange: DateRange, limitCount: number = 12): Observable<ImageViewStats[]> {
    const currentTenant = this.tenantService.currentTenant();
    if (!currentTenant) {
      return of([]);
    }

    const analyticsRef = collection(this.firestore, 'analytics-events');
    const galleriesRef = collection(this.firestore, 'personal-galleries');

    const imageEventsQuery = query(
      analyticsRef,
      where('tenantId', '==', currentTenant.id),
      where('type', '==', 'image_view'),
      where('timestamp', '>=', Timestamp.fromDate(dateRange.start)),
      where('timestamp', '<=', Timestamp.fromDate(dateRange.end))
    );

    const lightboxEventsQuery = query(
      analyticsRef,
      where('tenantId', '==', currentTenant.id),
      where('type', '==', 'lightbox_open'),
      where('timestamp', '>=', Timestamp.fromDate(dateRange.start)),
      where('timestamp', '<=', Timestamp.fromDate(dateRange.end))
    );

    const galleriesQuery = query(
      galleriesRef,
      where('tenantId', '==', currentTenant.id)
    );

    return combineLatest([
      (collectionData(imageEventsQuery) as Observable<AnalyticsEventPro[]>).pipe(catchError(() => of([]))),
      (collectionData(lightboxEventsQuery) as Observable<AnalyticsEventPro[]>).pipe(catchError(() => of([]))),
      (collectionData(galleriesQuery, { idField: 'id' }) as Observable<PersonalGallery[]>).pipe(catchError(() => of([]))),
    ]).pipe(
      map(([imageEvents, lightboxEvents, galleries]) => {
        const galleryMap = new Map(galleries.map(g => [g.id, g]));
        const imageStats = new Map<string, { views: number; lightboxes: number; galleryId: string }>();

        // Count image views
        imageEvents.forEach(event => {
          const imageUrl = event.metadata?.imageUrl;
          const galleryId = event.metadata?.galleryId;
          if (!imageUrl || !galleryId) return;

          if (!imageStats.has(imageUrl)) {
            imageStats.set(imageUrl, { views: 0, lightboxes: 0, galleryId });
          }
          imageStats.get(imageUrl)!.views++;
        });

        // Count lightbox opens
        lightboxEvents.forEach(event => {
          const imageUrl = event.metadata?.imageUrl;
          const galleryId = event.metadata?.galleryId;
          if (!imageUrl || !galleryId) return;

          if (!imageStats.has(imageUrl)) {
            imageStats.set(imageUrl, { views: 0, lightboxes: 0, galleryId });
          }
          imageStats.get(imageUrl)!.lightboxes++;
        });

        // Build results
        const results: ImageViewStats[] = [];
        imageStats.forEach((stats, imageUrl) => {
          const gallery = galleryMap.get(stats.galleryId);
          results.push({
            imageUrl,
            galleryId: stats.galleryId,
            galleryTitle: gallery?.title || 'Unknown Gallery',
            viewCount: stats.views,
            lightboxOpens: stats.lightboxes,
            rank: 0, // Will be set after sorting
          });
        });

        // Sort and rank
        results.sort((a, b) => b.viewCount - a.viewCount);
        results.forEach((result, index) => {
          result.rank = index + 1;
        });

        return results.slice(0, limitCount);
      }),
      catchError(() => of([]))
    );
  }

  // ============================================================================
  // Analytics Pro Methods - Business Trends
  // ============================================================================

  /**
   * Get month-over-month comparison
   */
  getMonthOverMonthComparison(): Observable<MoMComparison> {
    const currentTenant = this.tenantService.currentTenant();
    if (!currentTenant) {
      return of({
        currentPeriod: { label: '', inquiries: 0, galleryViews: 0, conversions: 0 },
        previousPeriod: { label: '', inquiries: 0, galleryViews: 0, conversions: 0 },
        changes: {
          inquiriesChange: 0, inquiriesChangePercent: 0,
          viewsChange: 0, viewsChangePercent: 0,
          conversionsChange: 0, conversionsChangePercent: 0,
        },
      });
    }

    const now = new Date();
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const currentMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    const previousMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const previousMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);

    const messagesRef = collection(this.firestore, 'contact-messages');
    const analyticsRef = collection(this.firestore, 'analytics-events');

    // Current month inquiries
    const currentInquiriesQuery = query(
      messagesRef,
      where('tenantId', '==', currentTenant.id),
      where('createdAt', '>=', Timestamp.fromDate(currentMonthStart)),
      where('createdAt', '<=', Timestamp.fromDate(currentMonthEnd))
    );

    // Previous month inquiries
    const previousInquiriesQuery = query(
      messagesRef,
      where('tenantId', '==', currentTenant.id),
      where('createdAt', '>=', Timestamp.fromDate(previousMonthStart)),
      where('createdAt', '<=', Timestamp.fromDate(previousMonthEnd))
    );

    // Current month views
    const currentViewsQuery = query(
      analyticsRef,
      where('tenantId', '==', currentTenant.id),
      where('type', '==', 'gallery_view'),
      where('timestamp', '>=', Timestamp.fromDate(currentMonthStart)),
      where('timestamp', '<=', Timestamp.fromDate(currentMonthEnd))
    );

    // Previous month views
    const previousViewsQuery = query(
      analyticsRef,
      where('tenantId', '==', currentTenant.id),
      where('type', '==', 'gallery_view'),
      where('timestamp', '>=', Timestamp.fromDate(previousMonthStart)),
      where('timestamp', '<=', Timestamp.fromDate(previousMonthEnd))
    );

    return combineLatest([
      (collectionData(currentInquiriesQuery) as Observable<ContactMessage[]>).pipe(catchError(() => of([]))),
      (collectionData(previousInquiriesQuery) as Observable<ContactMessage[]>).pipe(catchError(() => of([]))),
      (collectionData(currentViewsQuery) as Observable<AnalyticsEvent[]>).pipe(catchError(() => of([]))),
      (collectionData(previousViewsQuery) as Observable<AnalyticsEvent[]>).pipe(catchError(() => of([]))),
    ]).pipe(
      map(([currentInquiries, previousInquiries, currentViews, previousViews]) => {
        const currentMonth = currentMonthStart.toLocaleString('default', { month: 'long', year: 'numeric' });
        const previousMonth = previousMonthStart.toLocaleString('default', { month: 'long', year: 'numeric' });

        const currentInquiriesCount = currentInquiries.length;
        const previousInquiriesCount = previousInquiries.length;
        const currentViewsCount = currentViews.length;
        const previousViewsCount = previousViews.length;

        // Calculate conversions (inquiries/views as percentage)
        const currentConversions = currentViewsCount > 0 ? (currentInquiriesCount / currentViewsCount) * 100 : 0;
        const previousConversions = previousViewsCount > 0 ? (previousInquiriesCount / previousViewsCount) * 100 : 0;

        // Calculate changes
        const inquiriesChange = currentInquiriesCount - previousInquiriesCount;
        const viewsChange = currentViewsCount - previousViewsCount;
        const conversionsChange = currentConversions - previousConversions;

        const inquiriesChangePercent = previousInquiriesCount > 0
          ? (inquiriesChange / previousInquiriesCount) * 100 : (currentInquiriesCount > 0 ? 100 : 0);
        const viewsChangePercent = previousViewsCount > 0
          ? (viewsChange / previousViewsCount) * 100 : (currentViewsCount > 0 ? 100 : 0);
        const conversionsChangePercent = previousConversions > 0
          ? (conversionsChange / previousConversions) * 100 : (currentConversions > 0 ? 100 : 0);

        return {
          currentPeriod: {
            label: currentMonth,
            inquiries: currentInquiriesCount,
            galleryViews: currentViewsCount,
            conversions: Math.round(currentConversions * 10) / 10,
          },
          previousPeriod: {
            label: previousMonth,
            inquiries: previousInquiriesCount,
            galleryViews: previousViewsCount,
            conversions: Math.round(previousConversions * 10) / 10,
          },
          changes: {
            inquiriesChange,
            inquiriesChangePercent: Math.round(inquiriesChangePercent * 10) / 10,
            viewsChange,
            viewsChangePercent: Math.round(viewsChangePercent * 10) / 10,
            conversionsChange: Math.round(conversionsChange * 10) / 10,
            conversionsChangePercent: Math.round(conversionsChangePercent * 10) / 10,
          },
        };
      }),
      catchError(() => of({
        currentPeriod: { label: '', inquiries: 0, galleryViews: 0, conversions: 0 },
        previousPeriod: { label: '', inquiries: 0, galleryViews: 0, conversions: 0 },
        changes: {
          inquiriesChange: 0, inquiriesChangePercent: 0,
          viewsChange: 0, viewsChangePercent: 0,
          conversionsChange: 0, conversionsChangePercent: 0,
        },
      }))
    );
  }

  /**
   * Get package popularity trends
   */
  getPackagePopularityTrends(dateRange: DateRange): Observable<PackageTrend[]> {
    const currentTenant = this.tenantService.currentTenant();
    if (!currentTenant) {
      return of([]);
    }

    const messagesRef = collection(this.firestore, 'contact-messages');
    const messagesQuery = query(
      messagesRef,
      where('tenantId', '==', currentTenant.id),
      where('createdAt', '>=', Timestamp.fromDate(dateRange.start)),
      where('createdAt', '<=', Timestamp.fromDate(dateRange.end))
    );

    return (collectionData(messagesQuery) as Observable<ContactMessage[]>).pipe(
      map(messages => {
        // Group messages by package interest
        const packageCount = new Map<string, number>();
        const total = messages.filter(m => m.packageInterest).length;

        messages.forEach(msg => {
          if (msg.packageInterest && msg.packageInterest.trim() !== '') {
            const pkg = msg.packageInterest;
            packageCount.set(pkg, (packageCount.get(pkg) || 0) + 1);
          }
        });

        // Build trends (simplified - just current period)
        const trends: PackageTrend[] = Array.from(packageCount.entries()).map(([packageName, count]) => ({
          packageName,
          periods: [{
            label: dateRange.label,
            count,
            percentage: total > 0 ? (count / total) * 100 : 0,
          }],
          trend: 'stable' as const,
          trendPercent: 0,
        }));

        return trends.sort((a, b) => b.periods[0].count - a.periods[0].count);
      }),
      catchError(() => of([]))
    );
  }

  // ============================================================================
  // Analytics Pro Methods - Promotion Analytics
  // ============================================================================

  /**
   * Get promo vs baseline comparison
   */
  getPromoVsBaselineComparison(promotionId: string, promotion: Promotion): Observable<PromoComparison> {
    const currentTenant = this.tenantService.currentTenant();
    if (!currentTenant) {
      return of(this.getEmptyPromoComparison(promotionId, promotion.name));
    }

    const promoStart = promotion.startDate instanceof Date ? promotion.startDate : (promotion.startDate as any).toDate();
    const promoEnd = promotion.endDate instanceof Date ? promotion.endDate : (promotion.endDate as any).toDate();

    // Calculate baseline period (same duration before promo started)
    const promoDuration = promoEnd.getTime() - promoStart.getTime();
    const baselineStart = new Date(promoStart.getTime() - promoDuration);
    const baselineEnd = new Date(promoStart.getTime() - 1);

    const analyticsRef = collection(this.firestore, 'analytics-events');
    const messagesRef = collection(this.firestore, 'contact-messages');

    // Promo period views
    const promoViewsQuery = query(
      analyticsRef,
      where('tenantId', '==', currentTenant.id),
      where('type', '==', 'promotion_view'),
      where('metadata.promotionId', '==', promotionId),
      where('timestamp', '>=', Timestamp.fromDate(promoStart)),
      where('timestamp', '<=', Timestamp.fromDate(promoEnd))
    );

    // Promo period clicks
    const promoClicksQuery = query(
      analyticsRef,
      where('tenantId', '==', currentTenant.id),
      where('type', '==', 'promotion_click'),
      where('metadata.promotionId', '==', promotionId),
      where('timestamp', '>=', Timestamp.fromDate(promoStart)),
      where('timestamp', '<=', Timestamp.fromDate(promoEnd))
    );

    // Promo period inquiries
    const promoInquiriesQuery = query(
      messagesRef,
      where('tenantId', '==', currentTenant.id),
      where('createdAt', '>=', Timestamp.fromDate(promoStart)),
      where('createdAt', '<=', Timestamp.fromDate(promoEnd))
    );

    // Baseline inquiries
    const baselineInquiriesQuery = query(
      messagesRef,
      where('tenantId', '==', currentTenant.id),
      where('createdAt', '>=', Timestamp.fromDate(baselineStart)),
      where('createdAt', '<=', Timestamp.fromDate(baselineEnd))
    );

    // Baseline views (all gallery views in baseline period)
    const baselineViewsQuery = query(
      analyticsRef,
      where('tenantId', '==', currentTenant.id),
      where('type', '==', 'gallery_view'),
      where('timestamp', '>=', Timestamp.fromDate(baselineStart)),
      where('timestamp', '<=', Timestamp.fromDate(baselineEnd))
    );

    return combineLatest([
      (collectionData(promoViewsQuery) as Observable<AnalyticsEvent[]>).pipe(catchError(() => of([]))),
      (collectionData(promoClicksQuery) as Observable<AnalyticsEvent[]>).pipe(catchError(() => of([]))),
      (collectionData(promoInquiriesQuery) as Observable<ContactMessage[]>).pipe(catchError(() => of([]))),
      (collectionData(baselineInquiriesQuery) as Observable<ContactMessage[]>).pipe(catchError(() => of([]))),
      (collectionData(baselineViewsQuery) as Observable<AnalyticsEvent[]>).pipe(catchError(() => of([]))),
    ]).pipe(
      map(([promoViews, promoClicks, promoInquiries, baselineInquiries, baselineViews]) => {
        const promoViewsCount = promoViews.length;
        const promoClicksCount = promoClicks.length;
        const promoInquiriesCount = promoInquiries.length;
        const baselineViewsCount = baselineViews.length;
        const baselineInquiriesCount = baselineInquiries.length;

        const promoCtr = promoViewsCount > 0 ? (promoClicksCount / promoViewsCount) * 100 : 0;
        const promoConversion = promoViewsCount > 0 ? (promoInquiriesCount / promoViewsCount) * 100 : 0;
        const baselineConversion = baselineViewsCount > 0 ? (baselineInquiriesCount / baselineViewsCount) * 100 : 0;

        // Calculate lift
        const viewsLift = baselineViewsCount > 0
          ? ((promoViewsCount - baselineViewsCount) / baselineViewsCount) * 100 : 0;
        const inquiriesLift = baselineInquiriesCount > 0
          ? ((promoInquiriesCount - baselineInquiriesCount) / baselineInquiriesCount) * 100 : 0;

        return {
          promotionId,
          promotionName: promotion.name,
          promoPeriod: {
            views: promoViewsCount,
            clicks: promoClicksCount,
            inquiries: promoInquiriesCount,
            ctr: Math.round(promoCtr * 10) / 10,
            conversionRate: Math.round(promoConversion * 10) / 10,
            startDate: promoStart,
            endDate: promoEnd,
          },
          baseline: {
            views: baselineViewsCount,
            clicks: 0, // No click tracking for baseline
            inquiries: baselineInquiriesCount,
            ctr: 0,
            conversionRate: Math.round(baselineConversion * 10) / 10,
            startDate: baselineStart,
            endDate: baselineEnd,
          },
          lift: {
            viewsLift: Math.round(viewsLift * 10) / 10,
            clicksLift: 0,
            inquiriesLift: Math.round(inquiriesLift * 10) / 10,
            ctrLift: 0,
          },
        };
      }),
      catchError(() => of(this.getEmptyPromoComparison(promotionId, promotion.name)))
    );
  }

  private getEmptyPromoComparison(promotionId: string, promotionName: string): PromoComparison {
    return {
      promotionId,
      promotionName,
      promoPeriod: { views: 0, clicks: 0, inquiries: 0, ctr: 0, conversionRate: 0, startDate: new Date(), endDate: new Date() },
      baseline: { views: 0, clicks: 0, inquiries: 0, ctr: 0, conversionRate: 0, startDate: new Date(), endDate: new Date() },
      lift: { viewsLift: 0, clicksLift: 0, inquiriesLift: 0, ctrLift: 0 },
    };
  }

  /**
   * Get promotion demographics
   */
  getPromoDemographics(promotionId: string, dateRange: DateRange): Observable<DemographicBreakdown> {
    const currentTenant = this.tenantService.currentTenant();
    if (!currentTenant) {
      return of({ byDevice: [], byBrowser: [], byLocation: [], byReferrer: [], totalEvents: 0 });
    }

    const analyticsRef = collection(this.firestore, 'analytics-events');

    // Get all promo events with demographics
    const promoEventsQuery = query(
      analyticsRef,
      where('tenantId', '==', currentTenant.id),
      where('metadata.promotionId', '==', promotionId),
      where('timestamp', '>=', Timestamp.fromDate(dateRange.start)),
      where('timestamp', '<=', Timestamp.fromDate(dateRange.end))
    );

    return (collectionData(promoEventsQuery) as Observable<AnalyticsEventPro[]>).pipe(
      map(events => this.calculateDemographics(events)),
      catchError(() => of({ byDevice: [], byBrowser: [], byLocation: [], byReferrer: [], totalEvents: 0 }))
    );
  }

  /**
   * Get demographics for gallery visitors (gallery_view events only)
   */
  getDemographicsBreakdown(dateRange: DateRange): Observable<DemographicBreakdown> {
    const currentTenant = this.tenantService.currentTenant();
    if (!currentTenant) {
      return of({ byDevice: [], byBrowser: [], byLocation: [], byReferrer: [], totalEvents: 0 });
    }

    const analyticsRef = collection(this.firestore, 'analytics-events');

    // Only get gallery_view events for visitor demographics
    const eventsQuery = query(
      analyticsRef,
      where('tenantId', '==', currentTenant.id),
      where('type', '==', 'gallery_view'),
      where('timestamp', '>=', Timestamp.fromDate(dateRange.start)),
      where('timestamp', '<=', Timestamp.fromDate(dateRange.end))
    );

    return (collectionData(eventsQuery) as Observable<AnalyticsEventPro[]>).pipe(
      map(events => this.calculateDemographics(events)),
      catchError(() => of({ byDevice: [], byBrowser: [], byLocation: [], byReferrer: [], totalEvents: 0 }))
    );
  }

  /**
   * Get demographics for all promotion interactions (views and clicks)
   */
  getAllPromotionDemographics(dateRange: DateRange): Observable<DemographicBreakdown> {
    const currentTenant = this.tenantService.currentTenant();
    if (!currentTenant) {
      return of({ byDevice: [], byBrowser: [], byLocation: [], byReferrer: [], totalEvents: 0 });
    }

    const analyticsRef = collection(this.firestore, 'analytics-events');

    // Get promotion_view events
    const viewsQuery = query(
      analyticsRef,
      where('tenantId', '==', currentTenant.id),
      where('type', '==', 'promotion_view'),
      where('timestamp', '>=', Timestamp.fromDate(dateRange.start)),
      where('timestamp', '<=', Timestamp.fromDate(dateRange.end))
    );

    // Get promotion_click events
    const clicksQuery = query(
      analyticsRef,
      where('tenantId', '==', currentTenant.id),
      where('type', '==', 'promotion_click'),
      where('timestamp', '>=', Timestamp.fromDate(dateRange.start)),
      where('timestamp', '<=', Timestamp.fromDate(dateRange.end))
    );

    return combineLatest([
      (collectionData(viewsQuery) as Observable<AnalyticsEventPro[]>).pipe(catchError(() => of([]))),
      (collectionData(clicksQuery) as Observable<AnalyticsEventPro[]>).pipe(catchError(() => of([]))),
    ]).pipe(
      map(([views, clicks]) => {
        // Combine all promotion events
        const allEvents = [...views, ...clicks];
        return this.calculateDemographics(allEvents);
      }),
      catchError(() => of({ byDevice: [], byBrowser: [], byLocation: [], byReferrer: [], totalEvents: 0 }))
    );
  }

  private calculateDemographics(events: AnalyticsEventPro[]): DemographicBreakdown {
    const totalEvents = events.length;

    const deviceCount = new Map<string, number>();
    const browserCount = new Map<string, number>();
    const locationCount = new Map<string, number>();
    const referrerCount = new Map<string, number>();

    events.forEach(event => {
      const meta = event.metadata;

      if (meta?.deviceType) {
        const device = meta.deviceType;
        deviceCount.set(device, (deviceCount.get(device) || 0) + 1);
      }

      if (meta?.browser) {
        const browser = meta.browser;
        browserCount.set(browser, (browserCount.get(browser) || 0) + 1);
      }

      if (meta?.location?.country) {
        const location = meta.location.country;
        locationCount.set(location, (locationCount.get(location) || 0) + 1);
      }

      if (meta?.referrerType) {
        const referrer = meta.referrerType;
        referrerCount.set(referrer, (referrerCount.get(referrer) || 0) + 1);
      }
    });

    const toEntries = (map: Map<string, number>, formatter?: (label: string) => string): DemographicEntry[] => {
      return Array.from(map.entries())
        .map(([label, count]) => ({
          label: formatter ? formatter(label) : label,
          count,
          percentage: totalEvents > 0 ? (count / totalEvents) * 100 : 0,
        }))
        .sort((a, b) => b.count - a.count);
    };

    return {
      byDevice: toEntries(deviceCount, formatDeviceType),
      byBrowser: toEntries(browserCount),
      byLocation: toEntries(locationCount),
      byReferrer: toEntries(referrerCount, formatReferrerType),
      totalEvents,
    };
  }

  // ============================================================================
  // Analytics Pro Methods - Conversion Funnel
  // ============================================================================

  /**
   * Get funnel metrics
   */
  getFunnelMetrics(dateRange: DateRange): Observable<FunnelData> {
    const currentTenant = this.tenantService.currentTenant();
    if (!currentTenant) {
      return of({
        stages: [],
        overallConversionRate: 0,
        totalEntries: 0,
        totalConversions: 0,
        dateRange: { start: dateRange.start, end: dateRange.end, label: dateRange.label },
      });
    }

    const analyticsRef = collection(this.firestore, 'analytics-events');

    // Query each funnel stage
    const stageQueries = FUNNEL_STAGES.map(stage => {
      const stageQuery = query(
        analyticsRef,
        where('tenantId', '==', currentTenant.id),
        where('type', '==', stage.name),
        where('timestamp', '>=', Timestamp.fromDate(dateRange.start)),
        where('timestamp', '<=', Timestamp.fromDate(dateRange.end))
      );
      return (collectionData(stageQuery) as Observable<AnalyticsEvent[]>).pipe(
        map(events => ({ stage, count: events.length })),
        catchError(() => of({ stage, count: 0 }))
      );
    });

    return combineLatest(stageQueries).pipe(
      map(stageResults => {
        const stages: FunnelStage[] = [];
        let previousCount = 0;

        stageResults.forEach((result, index) => {
          const count = result.count;
          const isFirst = index === 0;

          const conversionRate = isFirst ? 100 : (previousCount > 0 ? (count / previousCount) * 100 : 0);
          const dropOffRate = isFirst ? 0 : (previousCount > 0 ? ((previousCount - count) / previousCount) * 100 : 0);
          const dropOffCount = isFirst ? 0 : Math.max(0, previousCount - count);

          stages.push({
            name: result.stage.name,
            label: result.stage.label,
            count,
            conversionRate: Math.round(conversionRate * 10) / 10,
            dropOffRate: Math.round(dropOffRate * 10) / 10,
            dropOffCount,
          });

          previousCount = count;
        });

        const totalEntries = stages.length > 0 ? stages[0].count : 0;
        const totalConversions = stages.length > 0 ? stages[stages.length - 1].count : 0;
        const overallConversionRate = totalEntries > 0 ? (totalConversions / totalEntries) * 100 : 0;

        return {
          stages,
          overallConversionRate: Math.round(overallConversionRate * 10) / 10,
          totalEntries,
          totalConversions,
          dateRange: {
            start: dateRange.start,
            end: dateRange.end,
            label: dateRange.label,
          },
        };
      }),
      catchError(() => of({
        stages: [],
        overallConversionRate: 0,
        totalEntries: 0,
        totalConversions: 0,
        dateRange: { start: dateRange.start, end: dateRange.end, label: dateRange.label },
      }))
    );
  }
}
