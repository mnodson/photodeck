import { Component, input, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ResponseMetrics } from '../../models/analytics-pro.model';

@Component({
  selector: 'app-response-time-metrics',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  template: `
    <div class="response-metrics-container">
      <h3 class="section-title">Response Time Metrics</h3>

      @if (metrics().totalMessages === 0) {
        <div class="empty-state">
          <p>No inquiry data available for this period</p>
        </div>
      } @else {
        <div class="metrics-grid">
          <!-- Average Response Time -->
          <div class="metric-card">
            <div class="metric-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"></circle>
                <polyline points="12 6 12 12 16 14"></polyline>
              </svg>
            </div>
            <div class="metric-content">
              <div class="metric-value">{{ formatTime(metrics().averageResponseMinutes) }}</div>
              <div class="metric-label">Avg Response Time</div>
            </div>
          </div>

          <!-- Median Response Time -->
          <div class="metric-card">
            <div class="metric-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M3 3v18h18"></path>
                <path d="M18.7 8l-5.1 5.2-2.8-2.7L7 14.3"></path>
              </svg>
            </div>
            <div class="metric-content">
              <div class="metric-value">{{ formatTime(metrics().medianResponseMinutes) }}</div>
              <div class="metric-label">Median Response Time</div>
            </div>
          </div>

          <!-- Responded Within 1 Hour -->
          <div class="metric-card" [class.good]="metrics().responsesWithin1HourPercent >= 50">
            <div class="metric-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                <polyline points="22 4 12 14.01 9 11.01"></polyline>
              </svg>
            </div>
            <div class="metric-content">
              <div class="metric-value">{{ metrics().responsesWithin1HourPercent | number:'1.0-0' }}%</div>
              <div class="metric-label">Within 1 Hour</div>
              <div class="metric-detail">{{ metrics().responsesWithin1Hour }} of {{ metrics().totalResponded }}</div>
            </div>
          </div>

          <!-- Responded Within 24 Hours -->
          <div class="metric-card" [class.good]="metrics().responsesWithin24HoursPercent >= 90">
            <div class="metric-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                <line x1="16" y1="2" x2="16" y2="6"></line>
                <line x1="8" y1="2" x2="8" y2="6"></line>
                <line x1="3" y1="10" x2="21" y2="10"></line>
              </svg>
            </div>
            <div class="metric-content">
              <div class="metric-value">{{ metrics().responsesWithin24HoursPercent | number:'1.0-0' }}%</div>
              <div class="metric-label">Within 24 Hours</div>
              <div class="metric-detail">{{ metrics().responsesWithin24Hours }} of {{ metrics().totalResponded }}</div>
            </div>
          </div>
        </div>

        <!-- Response Rate -->
        <div class="response-rate-bar">
          <div class="rate-info">
            <span class="rate-label">Response Rate</span>
            <span class="rate-value">{{ responseRate() | number:'1.0-0' }}%</span>
          </div>
          <div class="rate-bar-container">
            <div
              class="rate-bar-fill"
              [style.width.%]="responseRate()"
              [class.good]="responseRate() >= 80"
              [class.warning]="responseRate() >= 50 && responseRate() < 80"
              [class.poor]="responseRate() < 50">
            </div>
          </div>
          <div class="rate-detail">
            {{ metrics().totalResponded }} of {{ metrics().totalMessages }} inquiries responded to
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    :host {
      display: flex;
      flex-direction: column;
      flex: 1;
    }

    .response-metrics-container {
      background: rgba(255, 255, 255, 0.05);
      backdrop-filter: blur(10px);
      border-radius: 16px;
      padding: 1.5rem;
      border: 1px solid rgba(255, 255, 255, 0.1);
      flex: 1;
      display: flex;
      flex-direction: column;
    }

    .section-title {
      font-size: 1.2rem;
      color: #e6d7ff;
      margin: 0 0 1.5rem 0;
      font-weight: 400;
    }

    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 1rem;
      margin-bottom: 1.5rem;
    }

    .metric-card {
      background: rgba(192, 132, 252, 0.05);
      border: 1px solid rgba(192, 132, 252, 0.1);
      border-radius: 12px;
      padding: 1rem;
      display: flex;
      align-items: flex-start;
      gap: 0.75rem;
      transition: all 0.3s ease;

      &:hover {
        transform: translateY(-2px);
        border-color: rgba(192, 132, 252, 0.3);
      }

      &.good {
        border-color: rgba(16, 185, 129, 0.3);
        background: rgba(16, 185, 129, 0.05);

        .metric-icon svg {
          color: #10b981;
        }
      }
    }

    .metric-icon {
      width: 40px;
      height: 40px;
      border-radius: 10px;
      background: rgba(192, 132, 252, 0.1);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      svg {
        color: #c084fc;
      }
    }

    .metric-content {
      flex: 1;
    }

    .metric-value {
      font-size: 1.5rem;
      font-weight: 300;
      color: #e6d7ff;
      margin-bottom: 0.25rem;
    }

    .metric-label {
      font-size: 0.85rem;
      color: #b8a9d1;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .metric-detail {
      font-size: 0.75rem;
      color: #8b7aa8;
      margin-top: 0.25rem;
    }

    .response-rate-bar {
      background: rgba(192, 132, 252, 0.05);
      border-radius: 12px;
      padding: 1rem;
    }

    .rate-info {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.75rem;
    }

    .rate-label {
      font-size: 0.9rem;
      color: #b8a9d1;
    }

    .rate-value {
      font-size: 1.1rem;
      font-weight: 500;
      color: #e6d7ff;
    }

    .rate-bar-container {
      height: 8px;
      background: rgba(255, 255, 255, 0.1);
      border-radius: 4px;
      overflow: hidden;
      margin-bottom: 0.5rem;
    }

    .rate-bar-fill {
      height: 100%;
      border-radius: 4px;
      transition: width 0.5s ease;

      &.good {
        background: linear-gradient(90deg, #10b981, #059669);
      }

      &.warning {
        background: linear-gradient(90deg, #f59e0b, #d97706);
      }

      &.poor {
        background: linear-gradient(90deg, #ef4444, #dc2626);
      }
    }

    .rate-detail {
      font-size: 0.8rem;
      color: #8b7aa8;
      text-align: center;
    }

    .empty-state {
      text-align: center;
      padding: 2rem;
      color: #b8a9d1;

      p {
        margin: 0;
      }
    }

    @media (max-width: 768px) {
      .metrics-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class ResponseTimeMetricsComponent {
  metrics = input.required<ResponseMetrics>();

  responseRate = computed(() => {
    const m = this.metrics();
    return m.totalMessages > 0 ? (m.totalResponded / m.totalMessages) * 100 : 0;
  });

  formatTime(minutes: number): string {
    if (minutes === 0) return 'N/A';

    if (minutes < 60) {
      return `${minutes}m`;
    }

    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    if (hours < 24) {
      return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
    }

    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;

    return remainingHours > 0 ? `${days}d ${remainingHours}h` : `${days}d`;
  }
}
