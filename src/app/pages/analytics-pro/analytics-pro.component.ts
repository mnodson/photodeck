import { Component, OnDestroy, signal, computed, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { DashboardAnalyticsService } from '../../services/dashboard-analytics.service';
import { Subscription, forkJoin, take } from 'rxjs';
import { AdminSubnavComponent } from '../../components/admin-subnav.component';
import { TenantService } from '../../services/tenant.service';
import { TIER_FEATURES } from '../../models/tenant.model';
import {
  HeatmapConfig,
  InquirySource,
  ResponseMetrics,
  GalleryBehavior,
  FunnelData,
  DemographicBreakdown,
  MoMComparison,
  AnalyticsProTab
} from '../../models/analytics-pro.model';
import {
  InquiryHeatmapComponent,
  ResponseTimeMetricsComponent,
  FunnelChartComponent,
  DemographicsBreakdownComponent,
  UpgradePromptComponent
} from '../../components/analytics';

@Component({
  selector: 'app-analytics-pro',
  imports: [
    CommonModule,
    AdminSubnavComponent,
    InquiryHeatmapComponent,
    ResponseTimeMetricsComponent,
    FunnelChartComponent,
    DemographicsBreakdownComponent,
    UpgradePromptComponent
  ],
  templateUrl: './analytics-pro.component.html',
  styleUrl: './analytics-pro.component.scss'
})
export class AnalyticsProComponent implements OnDestroy {
  private analyticsService = inject(DashboardAnalyticsService);
  private tenantService = inject(TenantService);
  private router = inject(Router);

  private proDataSubscription?: Subscription;
  /** Flag to prevent initial effect from re-triggering after first load */
  private initialLoadTriggered = false;

  hasAnalyticsPro = computed(() => {
    const tenant = this.tenantService.currentTenant();
    if (!tenant) return false;
    return TIER_FEATURES[tenant.subscriptionTier]?.analyticsPro ?? false;
  });

  selectedDateRange = signal<'week' | 'month' | 'quarter'>('month');
  dateRange = computed(() => {
    return this.analyticsService.getDateRange(this.selectedDateRange());
  });

  selectedTab = signal<AnalyticsProTab>('gallery-insights');

  // Analytics Pro data signals
  heatmapData = signal<HeatmapConfig>({ data: [], maxCount: 0, totalCount: 0 });
  inquirySources = signal<InquirySource[]>([]);
  responseMetrics = signal<ResponseMetrics>({
    averageResponseMinutes: 0,
    medianResponseMinutes: 0,
    responsesWithin1Hour: 0,
    responsesWithin1HourPercent: 0,
    responsesWithin24Hours: 0,
    responsesWithin24HoursPercent: 0,
    totalResponded: 0,
    totalMessages: 0
  });
  galleryBehavior = signal<GalleryBehavior[]>([]);
  funnelData = signal<FunnelData>({
    stages: [],
    overallConversionRate: 0,
    totalEntries: 0,
    totalConversions: 0,
    dateRange: { start: new Date(), end: new Date(), label: '' }
  });
  demographics = signal<DemographicBreakdown>({
    byDevice: [],
    byBrowser: [],
    byLocation: [],
    byReferrer: [],
    totalEvents: 0
  });
  promoDemographics = signal<DemographicBreakdown>({
    byDevice: [],
    byBrowser: [],
    byLocation: [],
    byReferrer: [],
    totalEvents: 0
  });
  momComparison = signal<MoMComparison | null>(null);
  proDataLoading = signal(true);

  constructor() {
    // Use effect to load data when tenant becomes available with pro access
    effect(() => {
      if (this.hasAnalyticsPro() && !this.initialLoadTriggered) {
        // Small delay to ensure Firestore connection is established
        setTimeout(() => this.loadProData(), 100);
      }
    });
  }

  ngOnDestroy(): void {
    this.proDataSubscription?.unsubscribe();
  }

  setDateRange(range: 'week' | 'month' | 'quarter'): void {
    this.selectedDateRange.set(range);
    if (this.hasAnalyticsPro()) {
      this.loadProData();
    }
  }

  setTab(tab: AnalyticsProTab): void {
    if (this.selectedTab() === tab) return;
    this.selectedTab.set(tab);
  }

  loadProData(): void {
    if (!this.hasAnalyticsPro()) return;

    this.initialLoadTriggered = true;
    this.proDataLoading.set(true);
    this.proDataSubscription?.unsubscribe();

    const dateRange = this.dateRange();

    this.proDataSubscription = forkJoin({
      heatmap: this.analyticsService.getInquiryHeatmapData(dateRange).pipe(take(1)),
      sources: this.analyticsService.getInquirySourceBreakdown(dateRange).pipe(take(1)),
      response: this.analyticsService.getResponseTimeMetrics(dateRange).pipe(take(1)),
      behavior: this.analyticsService.getGalleryBehaviorMetrics(dateRange).pipe(take(1)),
      funnel: this.analyticsService.getFunnelMetrics(dateRange).pipe(take(1)),
      demographics: this.analyticsService.getDemographicsBreakdown(dateRange).pipe(take(1)),
      promoDemographics: this.analyticsService.getAllPromotionDemographics(dateRange).pipe(take(1)),
      mom: this.analyticsService.getMonthOverMonthComparison().pipe(take(1)),
    }).subscribe({
      next: (data) => {
        this.heatmapData.set(data.heatmap);
        this.inquirySources.set(data.sources);
        this.responseMetrics.set(data.response);
        this.galleryBehavior.set(data.behavior);
        this.funnelData.set(data.funnel);
        this.demographics.set(data.demographics);
        this.promoDemographics.set(data.promoDemographics);
        this.momComparison.set(data.mom);
        this.proDataLoading.set(false);
      },
      error: (error) => {
        console.error('Error loading Pro analytics data:', error);
        this.proDataLoading.set(false);
      }
    });
  }

  navigateToAnalytics(): void {
    this.router.navigate(['/analytics']);
  }

  navigateToPromotionAdmin(): void {
    this.router.navigate(['/promotion-admin']);
  }

  navigateToBilling(): void {
    this.router.navigate(['/billing']);
  }

  formatDuration(seconds: number): string {
    if (seconds === 0) return '-';

    if (seconds < 60) {
      return `${seconds}s`;
    }

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    if (minutes < 60) {
      return remainingSeconds > 0 ? `${minutes}m ${remainingSeconds}s` : `${minutes}m`;
    }

    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
  }
}
