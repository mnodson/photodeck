import { Component, input, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { PromoComparison } from '../../models/analytics-pro.model';

@Component({
  selector: 'app-promo-comparison',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, DatePipe],
  template: `
    <div class="promo-comparison-container">
      <div class="comparison-header">
        <h3 class="promo-name">{{ comparison().promotionName }}</h3>
        <div class="date-range">
          {{ toDate(comparison().promoPeriod.startDate) | date:'MMM d' }} -
          {{ toDate(comparison().promoPeriod.endDate) | date:'MMM d, yyyy' }}
        </div>
      </div>

      <div class="comparison-grid">
        <!-- Promo Period Column -->
        <div class="period-column promo">
          <div class="period-header">
            <span class="period-badge promo-badge">Promo Period</span>
          </div>
          <div class="metrics-list">
            <div class="metric-item">
              <span class="metric-label">Views</span>
              <span class="metric-value">{{ comparison().promoPeriod.views }}</span>
            </div>
            <div class="metric-item">
              <span class="metric-label">Clicks</span>
              <span class="metric-value">{{ comparison().promoPeriod.clicks }}</span>
            </div>
            <div class="metric-item">
              <span class="metric-label">Inquiries</span>
              <span class="metric-value">{{ comparison().promoPeriod.inquiries }}</span>
            </div>
            <div class="metric-item">
              <span class="metric-label">CTR</span>
              <span class="metric-value">{{ comparison().promoPeriod.ctr }}%</span>
            </div>
          </div>
        </div>

        <!-- VS Indicator -->
        <div class="vs-indicator">
          <span>VS</span>
        </div>

        <!-- Baseline Column -->
        <div class="period-column baseline">
          <div class="period-header">
            <span class="period-badge baseline-badge">Baseline</span>
          </div>
          <div class="metrics-list">
            <div class="metric-item">
              <span class="metric-label">Views</span>
              <span class="metric-value">{{ comparison().baseline.views }}</span>
            </div>
            <div class="metric-item">
              <span class="metric-label">Clicks</span>
              <span class="metric-value text-muted">N/A</span>
            </div>
            <div class="metric-item">
              <span class="metric-label">Inquiries</span>
              <span class="metric-value">{{ comparison().baseline.inquiries }}</span>
            </div>
            <div class="metric-item">
              <span class="metric-label">Conversion</span>
              <span class="metric-value">{{ comparison().baseline.conversionRate }}%</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Lift Metrics -->
      <div class="lift-section">
        <h4 class="lift-title">Performance Lift</h4>
        <div class="lift-grid">
          <div class="lift-item" [class.positive]="comparison().lift.viewsLift > 0" [class.negative]="comparison().lift.viewsLift < 0">
            <span class="lift-label">Views</span>
            <span class="lift-value">
              {{ comparison().lift.viewsLift > 0 ? '+' : '' }}{{ comparison().lift.viewsLift }}%
            </span>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              @if (comparison().lift.viewsLift > 0) {
                <polyline points="18 15 12 9 6 15"></polyline>
              } @else if (comparison().lift.viewsLift < 0) {
                <polyline points="6 9 12 15 18 9"></polyline>
              } @else {
                <line x1="5" y1="12" x2="19" y2="12"></line>
              }
            </svg>
          </div>
          <div class="lift-item" [class.positive]="comparison().lift.inquiriesLift > 0" [class.negative]="comparison().lift.inquiriesLift < 0">
            <span class="lift-label">Inquiries</span>
            <span class="lift-value">
              {{ comparison().lift.inquiriesLift > 0 ? '+' : '' }}{{ comparison().lift.inquiriesLift }}%
            </span>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              @if (comparison().lift.inquiriesLift > 0) {
                <polyline points="18 15 12 9 6 15"></polyline>
              } @else if (comparison().lift.inquiriesLift < 0) {
                <polyline points="6 9 12 15 18 9"></polyline>
              } @else {
                <line x1="5" y1="12" x2="19" y2="12"></line>
              }
            </svg>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .promo-comparison-container {
      background: rgba(255, 255, 255, 0.05);
      backdrop-filter: blur(10px);
      border-radius: 16px;
      padding: 1.5rem;
      border: 1px solid rgba(255, 255, 255, 0.1);
    }

    .comparison-header {
      margin-bottom: 1.5rem;
    }

    .promo-name {
      font-size: 1.2rem;
      color: #e6d7ff;
      margin: 0 0 0.5rem 0;
      font-weight: 500;
    }

    .date-range {
      font-size: 0.85rem;
      color: #b8a9d1;
    }

    .comparison-grid {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      gap: 1rem;
      margin-bottom: 1.5rem;
    }

    .period-column {
      background: rgba(192, 132, 252, 0.05);
      border-radius: 12px;
      padding: 1rem;
    }

    .period-header {
      margin-bottom: 1rem;
      text-align: center;
    }

    .period-badge {
      display: inline-block;
      padding: 0.35rem 0.75rem;
      font-size: 0.75rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      border-radius: 6px;
    }

    .promo-badge {
      background: linear-gradient(135deg, #a855f7, #7c3aed);
      color: white;
    }

    .baseline-badge {
      background: rgba(148, 163, 184, 0.2);
      color: #94a3b8;
    }

    .metrics-list {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .metric-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.5rem 0;
      border-bottom: 1px solid rgba(255, 255, 255, 0.05);

      &:last-child {
        border-bottom: none;
      }
    }

    .metric-label {
      font-size: 0.85rem;
      color: #b8a9d1;
    }

    .metric-value {
      font-size: 1rem;
      font-weight: 500;
      color: #e6d7ff;
    }

    .text-muted {
      opacity: 0.5;
    }

    .vs-indicator {
      display: flex;
      align-items: center;
      justify-content: center;

      span {
        background: rgba(192, 132, 252, 0.2);
        color: #c084fc;
        padding: 0.5rem;
        border-radius: 50%;
        font-size: 0.75rem;
        font-weight: 700;
        width: 36px;
        height: 36px;
        display: flex;
        align-items: center;
        justify-content: center;
      }
    }

    .lift-section {
      background: rgba(192, 132, 252, 0.05);
      border-radius: 12px;
      padding: 1rem;
    }

    .lift-title {
      font-size: 0.9rem;
      color: #b8a9d1;
      margin: 0 0 1rem 0;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      text-align: center;
    }

    .lift-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 1rem;
    }

    .lift-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.25rem;
      padding: 0.75rem;
      background: rgba(255, 255, 255, 0.05);
      border-radius: 8px;
      border: 1px solid rgba(255, 255, 255, 0.1);

      svg {
        color: #b8a9d1;
      }

      &.positive {
        border-color: rgba(16, 185, 129, 0.3);
        background: rgba(16, 185, 129, 0.05);

        .lift-value {
          color: #10b981;
        }

        svg {
          color: #10b981;
        }
      }

      &.negative {
        border-color: rgba(239, 68, 68, 0.3);
        background: rgba(239, 68, 68, 0.05);

        .lift-value {
          color: #ef4444;
        }

        svg {
          color: #ef4444;
        }
      }
    }

    .lift-label {
      font-size: 0.75rem;
      color: #b8a9d1;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .lift-value {
      font-size: 1.25rem;
      font-weight: 600;
      color: #e6d7ff;
    }

    @media (max-width: 600px) {
      .comparison-grid {
        grid-template-columns: 1fr;
      }

      .vs-indicator {
        padding: 0.5rem 0;
      }
    }
  `]
})
export class PromoComparisonComponent {
  comparison = input.required<PromoComparison>();

  toDate(value: Date | any): Date {
    if (value instanceof Date) return value;
    if (value?.toDate) return value.toDate();
    return new Date(value);
  }
}
