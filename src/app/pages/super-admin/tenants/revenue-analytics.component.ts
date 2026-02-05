import {
  Component,
  OnInit,
  OnDestroy,
  AfterViewInit,
  inject,
  signal,
  computed,
  ViewChild,
  ElementRef,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Chart, ChartConfiguration, registerables } from 'chart.js';
import { RevenueAnalyticsService } from '../../../services/revenue-analytics.service';
import {
  DateRangeOption,
  RevenueAnalyticsResponse,
  DiscountSummary,
} from '../../../models/revenue-analytics.model';

// Register Chart.js components
Chart.register(...registerables);

@Component({
  selector: 'app-revenue-analytics',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  template: `
    <div class="revenue-analytics">
      <div class="section-header" (click)="toggleExpanded()">
        <div class="header-left">
          <svg
            class="expand-icon"
            [class.expanded]="expanded()"
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
          <h2>Revenue Analytics</h2>
        </div>
        <div class="header-right" (click)="$event.stopPropagation()">
          <div class="date-range-toggle">
            <button
              [class.active]="selectedRange() === 'last6months'"
              (click)="setDateRange('last6months')"
            >
              6 Months
            </button>
            <button
              [class.active]="selectedRange() === 'last12months'"
              (click)="setDateRange('last12months')"
            >
              12 Months
            </button>
          </div>
        </div>
      </div>

      @if (expanded()) {
        <div class="analytics-content">
          @if (analyticsService.loading()) {
            <div class="loading-state">
              <div class="spinner"></div>
              <p>Loading revenue data...</p>
            </div>
          } @else if (analyticsService.error()) {
            <div class="error-state">
              <p>{{ analyticsService.error() }}</p>
              <button (click)="loadAnalytics()">Retry</button>
            </div>
          } @else if (analytics()) {
            <!-- Metric Cards -->
            <div class="metrics-grid">
              <div class="metric-card">
                <div class="metric-label">Monthly Recurring Revenue</div>
                <div class="metric-value">{{ formattedMrr() }}</div>
                <div class="metric-sub">
                  {{ analytics()!.summary.activeSubscriptions }} active subscriptions
                </div>
                @if (analytics()!.currentMrr.discountAmount && analytics()!.currentMrr.discountAmount! > 0) {
                  <div class="metric-discount-note">
                    <span class="discount-indicator">-{{ formatDiscountAmount(analytics()!.currentMrr.discountAmount!) }}</span>
                    from discounts
                  </div>
                }
              </div>

              <div class="metric-card">
                <div class="metric-label">Annual Run Rate</div>
                <div class="metric-value">{{ formattedArr() }}</div>
                <div class="metric-sub">Projected yearly revenue</div>
              </div>

              <div class="metric-card">
                <div class="metric-label">Growth Rate</div>
                <div
                  class="metric-value"
                  [class.positive]="analytics()!.summary.mrrGrowthRate > 0"
                  [class.negative]="analytics()!.summary.mrrGrowthRate < 0"
                >
                  @if (analytics()!.summary.mrrGrowthRate > 0) {
                    <span class="trend-icon">+</span>
                  }
                  {{ analytics()!.summary.mrrGrowthRate }}%
                </div>
                <div class="metric-sub">Month-over-month</div>
              </div>

              <div class="metric-card">
                <div class="metric-label">Period Revenue</div>
                <div class="metric-value">{{ formattedTotalRevenue() }}</div>
                <div class="metric-sub">
                  {{ analytics()!.monthlyRevenue.length }} months total
                </div>
              </div>
            </div>

            <!-- Discounts Section -->
            @if (analytics()!.discounts && analytics()!.discounts!.totalDiscountsApplied > 0) {
              <div class="discounts-section">
                <div class="discounts-header">
                  <h3>Active Discounts</h3>
                  <div class="discount-summary-badges">
                    <span class="discount-badge">
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path>
                        <line x1="7" y1="7" x2="7.01" y2="7"></line>
                      </svg>
                      {{ analytics()!.discounts!.totalDiscountsApplied }} active
                    </span>
                    <span class="discount-badge discount-amount">
                      -{{ formatDiscountAmount(analytics()!.discounts!.totalDiscountAmount) }}/mo
                    </span>
                  </div>
                </div>

                <div class="discounts-grid">
                  @for (discount of analytics()!.discounts!.activeDiscounts; track discount.id) {
                    <div class="discount-card">
                      <div class="discount-card-header">
                        <span class="coupon-name">{{ discount.couponName }}</span>
                        <span class="discount-value">
                          @if (discount.percentOff) {
                            {{ discount.percentOff }}% off
                          } @else if (discount.amountOff) {
                            {{ formatDiscountAmount(discount.amountOff) }} off
                          }
                        </span>
                      </div>
                      <div class="discount-card-body">
                        <div class="discount-detail">
                          <span class="detail-label">Tenant</span>
                          <span class="detail-value">{{ discount.tenantName }}</span>
                        </div>
                        @if (discount.promotionCode) {
                          <div class="discount-detail">
                            <span class="detail-label">Promo Code</span>
                            <span class="detail-value promo-code">{{ discount.promotionCode }}</span>
                          </div>
                        }
                        <div class="discount-detail">
                          <span class="detail-label">Duration</span>
                          <span class="detail-value">
                            @switch (discount.duration) {
                              @case ('forever') { Forever }
                              @case ('once') { One-time }
                              @case ('repeating') { {{ discount.durationInMonths }} months }
                            }
                          </span>
                        </div>
                      </div>
                    </div>
                  }
                </div>

                @if (analytics()!.discounts!.mrrWithoutDiscounts > analytics()!.currentMrr.total) {
                  <div class="mrr-comparison">
                    <span class="comparison-label">MRR without discounts:</span>
                    <span class="comparison-value">{{ formatDiscountAmount(analytics()!.discounts!.mrrWithoutDiscounts) }}</span>
                    <span class="comparison-diff">
                      (-{{ formatDiscountAmount(analytics()!.discounts!.mrrWithoutDiscounts - analytics()!.currentMrr.total) }} from discounts)
                    </span>
                  </div>
                }
              </div>
            }

            <!-- Charts Row -->
            <div class="charts-grid">
              <div class="chart-card revenue-chart">
                <h3>Revenue Over Time</h3>
                <div class="chart-container">
                  <canvas #revenueChart></canvas>
                </div>
              </div>

              <div class="chart-card tier-chart">
                <h3>Revenue by Tier</h3>
                <div class="chart-container">
                  <canvas #tierChart></canvas>
                </div>
                <div class="tier-legend">
                  <div class="tier-item">
                    <span class="tier-dot basic"></span>
                    <span>Basic</span>
                    <span class="tier-count"
                      >{{ analytics()!.currentMrr.byTier.basic.count }} subs</span
                    >
                  </div>
                  <div class="tier-item">
                    <span class="tier-dot premium"></span>
                    <span>Premium</span>
                    <span class="tier-count"
                      >{{ analytics()!.currentMrr.byTier.premium.count }} subs</span
                    >
                  </div>
                  <div class="tier-item">
                    <span class="tier-dot enterprise"></span>
                    <span>Enterprise</span>
                    <span class="tier-count"
                      >{{ analytics()!.currentMrr.byTier.enterprise.count }} subs</span
                    >
                  </div>
                </div>
              </div>
            </div>
          } @else {
            <div class="empty-state">
              <p>No revenue data available yet</p>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [
    `
      .revenue-analytics {
        background: rgba(30, 20, 40, 0.6);
        border: 1px solid rgba(192, 132, 252, 0.2);
        border-radius: 12px;
        margin-bottom: 2rem;
        overflow: hidden;
      }

      .section-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 1rem 1.5rem;
        cursor: pointer;
        transition: background 0.2s ease;
      }

      .section-header:hover {
        background: rgba(192, 132, 252, 0.05);
      }

      .header-left {
        display: flex;
        align-items: center;
        gap: 0.75rem;
      }

      .expand-icon {
        color: #8e7fa5;
        transition: transform 0.3s ease;
      }

      .expand-icon.expanded {
        transform: rotate(180deg);
      }

      h2 {
        font-size: 1.25rem;
        font-weight: 500;
        color: #e6d7ff;
        margin: 0;
      }

      .date-range-toggle {
        display: flex;
        gap: 0.5rem;
        background: rgba(15, 10, 25, 0.6);
        padding: 0.25rem;
        border-radius: 8px;
      }

      .date-range-toggle button {
        padding: 0.5rem 1rem;
        border: none;
        border-radius: 6px;
        background: transparent;
        color: #b8a9d1;
        font-size: 0.85rem;
        cursor: pointer;
        transition: all 0.2s ease;
      }

      .date-range-toggle button:hover {
        color: #e6d7ff;
      }

      .date-range-toggle button.active {
        background: linear-gradient(135deg, #c084fc, #9333ea);
        color: white;
      }

      .analytics-content {
        padding: 0 1.5rem 1.5rem;
      }

      .loading-state,
      .error-state,
      .empty-state {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 3rem;
        color: #b8a9d1;
      }

      .spinner {
        width: 32px;
        height: 32px;
        border: 3px solid rgba(192, 132, 252, 0.2);
        border-top-color: #c084fc;
        border-radius: 50%;
        animation: spin 1s linear infinite;
        margin-bottom: 1rem;
      }

      @keyframes spin {
        to {
          transform: rotate(360deg);
        }
      }

      .error-state button {
        margin-top: 1rem;
        padding: 0.5rem 1rem;
        background: rgba(192, 132, 252, 0.2);
        border: 1px solid rgba(192, 132, 252, 0.4);
        border-radius: 6px;
        color: #c084fc;
        cursor: pointer;
      }

      .metrics-grid {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 1rem;
        margin-bottom: 1.5rem;
      }

      .metric-card {
        background: rgba(15, 10, 25, 0.6);
        border: 1px solid rgba(192, 132, 252, 0.15);
        border-radius: 10px;
        padding: 1.25rem;
        transition: all 0.3s ease;
      }

      .metric-card:hover {
        border-color: rgba(192, 132, 252, 0.3);
        transform: translateY(-2px);
      }

      .metric-label {
        font-size: 0.8rem;
        color: #8e7fa5;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        margin-bottom: 0.5rem;
      }

      .metric-value {
        font-size: 1.75rem;
        font-weight: 600;
        color: #e6d7ff;
        margin-bottom: 0.25rem;
      }

      .metric-value.positive {
        color: #4ade80;
      }

      .metric-value.negative {
        color: #f87171;
      }

      .trend-icon {
        font-size: 1.25rem;
      }

      .metric-sub {
        font-size: 0.8rem;
        color: #8e7fa5;
      }

      .metric-discount-note {
        font-size: 0.75rem;
        color: #f59e0b;
        margin-top: 0.25rem;
        display: flex;
        align-items: center;
        gap: 0.25rem;
      }

      .discount-indicator {
        font-weight: 600;
        color: #f59e0b;
      }

      .charts-grid {
        display: grid;
        grid-template-columns: 2fr 1fr;
        gap: 1.5rem;
      }

      .chart-card {
        background: rgba(15, 10, 25, 0.6);
        border: 1px solid rgba(192, 132, 252, 0.15);
        border-radius: 10px;
        padding: 1.25rem;
      }

      .chart-card h3 {
        font-size: 1rem;
        font-weight: 500;
        color: #e6d7ff;
        margin: 0 0 1rem 0;
      }

      .chart-container {
        height: 250px;
        position: relative;
      }

      .tier-legend {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
        margin-top: 1rem;
        padding-top: 1rem;
        border-top: 1px solid rgba(192, 132, 252, 0.1);
      }

      .tier-item {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        font-size: 0.85rem;
        color: #b8a9d1;
      }

      .tier-dot {
        width: 10px;
        height: 10px;
        border-radius: 50%;
      }

      .tier-dot.basic {
        background: #60a5fa;
      }

      .tier-dot.premium {
        background: #c084fc;
      }

      .tier-dot.enterprise {
        background: #facc15;
      }

      .tier-count {
        margin-left: auto;
        color: #8e7fa5;
      }

      /* Discounts Section */
      .discounts-section {
        background: rgba(15, 10, 25, 0.6);
        border: 1px solid rgba(34, 197, 94, 0.2);
        border-radius: 10px;
        padding: 1.25rem;
        margin-bottom: 1.5rem;
      }

      .discounts-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 1rem;
      }

      .discounts-header h3 {
        font-size: 1rem;
        font-weight: 500;
        color: #e6d7ff;
        margin: 0;
        display: flex;
        align-items: center;
        gap: 0.5rem;
      }

      .discount-summary-badges {
        display: flex;
        gap: 0.5rem;
      }

      .discount-badge {
        display: inline-flex;
        align-items: center;
        gap: 0.375rem;
        padding: 0.375rem 0.75rem;
        border-radius: 6px;
        font-size: 0.8rem;
        font-weight: 500;
        background: rgba(34, 197, 94, 0.15);
        color: #4ade80;
      }

      .discount-badge.discount-amount {
        background: rgba(251, 191, 36, 0.15);
        color: #fbbf24;
      }

      .discounts-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
        gap: 1rem;
      }

      .discount-card {
        background: rgba(30, 20, 40, 0.6);
        border: 1px solid rgba(192, 132, 252, 0.15);
        border-radius: 8px;
        overflow: hidden;
      }

      .discount-card-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 0.875rem 1rem;
        background: rgba(34, 197, 94, 0.1);
        border-bottom: 1px solid rgba(34, 197, 94, 0.15);
      }

      .coupon-name {
        font-weight: 600;
        color: #e6d7ff;
        font-size: 0.9rem;
      }

      .discount-value {
        font-weight: 600;
        color: #4ade80;
        font-size: 0.85rem;
      }

      .discount-card-body {
        padding: 0.875rem 1rem;
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
      }

      .discount-detail {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 0.8rem;
      }

      .discount-detail .detail-label {
        color: #8e7fa5;
      }

      .discount-detail .detail-value {
        color: #b8a9d1;
        font-weight: 500;
      }

      .discount-detail .promo-code {
        font-family: monospace;
        background: rgba(192, 132, 252, 0.1);
        padding: 0.125rem 0.5rem;
        border-radius: 4px;
        color: #c084fc;
      }

      .mrr-comparison {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        margin-top: 1rem;
        padding-top: 1rem;
        border-top: 1px solid rgba(192, 132, 252, 0.1);
        font-size: 0.85rem;
      }

      .comparison-label {
        color: #8e7fa5;
      }

      .comparison-value {
        color: #e6d7ff;
        font-weight: 600;
      }

      .comparison-diff {
        color: #fbbf24;
        font-size: 0.8rem;
      }

      @media (max-width: 1200px) {
        .metrics-grid {
          grid-template-columns: repeat(2, 1fr);
        }

        .charts-grid {
          grid-template-columns: 1fr;
        }
      }

      @media (max-width: 768px) {
        .metrics-grid {
          grid-template-columns: 1fr;
        }

        .section-header {
          flex-direction: column;
          gap: 1rem;
          align-items: flex-start;
        }

        .header-right {
          width: 100%;
        }

        .date-range-toggle {
          width: 100%;
        }

        .date-range-toggle button {
          flex: 1;
        }
      }
    `,
  ],
})
export class RevenueAnalyticsComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('revenueChart') revenueChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('tierChart') tierChartRef!: ElementRef<HTMLCanvasElement>;

  analyticsService = inject(RevenueAnalyticsService);

  expanded = signal(true);
  selectedRange = signal<DateRangeOption>('last6months');
  analytics = signal<RevenueAnalyticsResponse | null>(null);

  private revenueChart?: Chart;
  private tierChart?: Chart;

  formattedMrr = computed(() => {
    const mrr = this.analytics()?.currentMrr.total ?? 0;
    return this.analyticsService.formatCurrency(mrr);
  });

  formattedArr = computed(() => {
    const arr = this.analytics()?.summary.arrProjected ?? 0;
    return this.analyticsService.formatCurrency(arr);
  });

  formattedTotalRevenue = computed(() => {
    const total = this.analytics()?.summary.totalRevenue ?? 0;
    return this.analyticsService.formatCurrency(total);
  });

  /**
   * Format discount amount (cents to dollars)
   */
  formatDiscountAmount(cents: number): string {
    return this.analyticsService.formatCurrency(cents);
  }

  ngOnInit() {
    this.loadAnalytics();
  }

  ngAfterViewInit() {
    // Charts will be created after data loads
  }

  ngOnDestroy() {
    this.destroyCharts();
  }

  toggleExpanded() {
    this.expanded.update((v) => !v);
  }

  setDateRange(range: DateRangeOption) {
    if (this.selectedRange() !== range) {
      this.selectedRange.set(range);
      this.loadAnalytics();
    }
  }

  loadAnalytics() {
    this.analyticsService.getRevenueAnalytics(this.selectedRange()).subscribe({
      next: (data) => {
        this.analytics.set(data);
        // Wait for view to update, then create charts
        setTimeout(() => this.createCharts(), 100);
      },
    });
  }

  private createCharts() {
    this.destroyCharts();

    const data = this.analytics();
    if (!data) return;

    this.createRevenueChart(data);
    this.createTierChart(data);
  }

  private createRevenueChart(data: RevenueAnalyticsResponse) {
    const canvas = this.revenueChartRef?.nativeElement;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Historical data
    const historicalLabels = data.monthlyRevenue.map((m) =>
      this.analyticsService.formatMonthLabel(m.month)
    );
    const historicalData = data.monthlyRevenue.map((m) => m.total / 100);
    const historicalDiscounts = data.monthlyRevenue.map((m) => (m.discountAmount || 0) / 100);

    // Projected data
    const projectedLabels = data.projectedRevenue.map((m) =>
      this.analyticsService.formatMonthLabel(m.month)
    );
    const projectedData = data.projectedRevenue.map((m) => m.projected / 100);
    const projectedDiscounts = data.projectedRevenue.map((m) => (m.discountAmount || 0) / 100);

    // Combine labels
    const allLabels = [...historicalLabels, ...projectedLabels];

    // Create datasets - historical ends at last point, projected starts from there
    const historicalDataset = [
      ...historicalData,
      ...Array(projectedData.length).fill(null),
    ];
    const projectedDataset = [
      ...Array(historicalData.length - 1).fill(null),
      historicalData[historicalData.length - 1] ?? 0,
      ...projectedData,
    ];

    // Discount dataset - show discounts as a bar/area at the bottom
    const discountDataset = [
      ...historicalDiscounts,
      ...projectedDiscounts,
    ];

    // Check if there are any discounts to display
    const hasDiscounts = discountDataset.some(d => d > 0);

    const datasets: ChartConfiguration<'line'>['data']['datasets'] = [
      {
        label: 'Actual Revenue',
        data: historicalDataset,
        borderColor: '#c084fc',
        backgroundColor: 'rgba(192, 132, 252, 0.1)',
        tension: 0.4,
        fill: true,
        pointBackgroundColor: '#c084fc',
        pointBorderColor: '#1a0f2e',
        pointBorderWidth: 2,
        pointRadius: 4,
      },
      {
        label: 'Projected Revenue',
        data: projectedDataset,
        borderColor: '#8b5cf6',
        borderDash: [5, 5],
        backgroundColor: 'rgba(139, 92, 246, 0.05)',
        tension: 0.4,
        fill: true,
        pointBackgroundColor: '#8b5cf6',
        pointBorderColor: '#1a0f2e',
        pointBorderWidth: 2,
        pointRadius: 4,
      },
    ];

    // Add discount series if there are any discounts
    if (hasDiscounts) {
      datasets.push({
        label: 'Discounts Applied',
        data: discountDataset,
        borderColor: '#f59e0b',
        backgroundColor: 'rgba(245, 158, 11, 0.2)',
        tension: 0.4,
        fill: true,
        pointBackgroundColor: '#f59e0b',
        pointBorderColor: '#1a0f2e',
        pointBorderWidth: 2,
        pointRadius: 3,
        borderDash: [3, 3],
      });
    }

    const config: ChartConfiguration<'line'> = {
      type: 'line',
      data: {
        labels: allLabels,
        datasets,
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'top',
            labels: {
              color: '#b8a9d1',
              padding: 15,
              usePointStyle: true,
            },
          },
          tooltip: {
            backgroundColor: 'rgba(26, 15, 46, 0.95)',
            titleColor: '#e6d7ff',
            bodyColor: '#e6d7ff',
            borderColor: '#c084fc',
            borderWidth: 1,
            padding: 12,
            callbacks: {
              label: (context) => {
                const value = context.parsed.y;
                if (value === null) return '';
                const prefix = context.dataset.label === 'Discounts Applied' ? '-' : '';
                return `${context.dataset.label}: ${prefix}$${value.toLocaleString()}`;
              },
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              color: '#8e7fa5',
              callback: (value) => `$${value.toLocaleString()}`,
            },
            grid: {
              color: 'rgba(192, 132, 252, 0.1)',
            },
          },
          x: {
            ticks: { color: '#8e7fa5' },
            grid: { color: 'rgba(192, 132, 252, 0.1)' },
          },
        },
      },
    };

    this.revenueChart = new Chart(ctx, config);
  }

  private createTierChart(data: RevenueAnalyticsResponse) {
    const canvas = this.tierChartRef?.nativeElement;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const mrr = data.currentMrr;
    const config: ChartConfiguration<'doughnut'> = {
      type: 'doughnut',
      data: {
        labels: ['Basic', 'Premium', 'Enterprise'],
        datasets: [
          {
            data: [
              mrr.byTier.basic.revenue / 100,
              mrr.byTier.premium.revenue / 100,
              mrr.byTier.enterprise.revenue / 100,
            ],
            backgroundColor: ['#60a5fa', '#c084fc', '#facc15'],
            borderColor: '#1a0f2e',
            borderWidth: 3,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false,
          },
          tooltip: {
            backgroundColor: 'rgba(26, 15, 46, 0.95)',
            titleColor: '#e6d7ff',
            bodyColor: '#e6d7ff',
            borderColor: '#c084fc',
            borderWidth: 1,
            padding: 12,
            callbacks: {
              label: (context) => {
                const value = context.parsed;
                return `$${value.toLocaleString()}/mo`;
              },
            },
          },
        },
        cutout: '60%',
      },
    };

    this.tierChart = new Chart(ctx, config);
  }

  private destroyCharts() {
    if (this.revenueChart) {
      this.revenueChart.destroy();
      this.revenueChart = undefined;
    }
    if (this.tierChart) {
      this.tierChart.destroy();
      this.tierChart = undefined;
    }
  }
}
