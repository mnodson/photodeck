import { Component, input, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FunnelData, FunnelStage } from '../../models/analytics-pro.model';

@Component({
  selector: 'app-funnel-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  template: `
    <div class="funnel-container">
      <div class="funnel-header">
        <h3 class="funnel-title">Conversion Funnel</h3>
        <p class="funnel-subtitle">{{ data().dateRange.label }}</p>
      </div>

      @if (data().totalEntries === 0) {
        <div class="empty-state">
          <p>No funnel data available for this period</p>
          <small>Data will appear as visitors interact with your site</small>
        </div>
      } @else {
        <!-- Overall Conversion Rate -->
        <div class="overall-rate">
          <div class="rate-circle">
            <svg viewBox="0 0 36 36" class="circular-chart">
              <path class="circle-bg"
                d="M18 2.0845
                  a 15.9155 15.9155 0 0 1 0 31.831
                  a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path class="circle"
                [attr.stroke-dasharray]="data().overallConversionRate + ', 100'"
                d="M18 2.0845
                  a 15.9155 15.9155 0 0 1 0 31.831
                  a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <div class="rate-text">
              <span class="rate-value">{{ data().overallConversionRate | number:'1.1-1' }}%</span>
              <span class="rate-label">Overall</span>
            </div>
          </div>
          <div class="rate-details">
            <p>{{ data().totalConversions }} inquiries from {{ data().totalEntries }} visitors</p>
          </div>
        </div>

        <!-- Funnel Visualization -->
        <div class="funnel-stages">
          @for (stage of data().stages; track stage.name; let i = $index; let isLast = $last) {
            <div class="funnel-stage">
              <div class="stage-bar-container">
                <div
                  class="stage-bar"
                  [style.width.%]="getStageWidth(stage)"
                  [class.first]="i === 0"
                  [class.last]="isLast">
                  <span class="stage-count">{{ stage.count }}</span>
                </div>
              </div>
              <div class="stage-info">
                <span class="stage-label">{{ stage.label }}</span>
                @if (i > 0) {
                  <span class="stage-conversion">
                    {{ stage.conversionRate | number:'1.0-0' }}% conversion
                  </span>
                }
              </div>

              <!-- Drop-off indicator (between stages) -->
              @if (!isLast && stage.dropOffCount > 0) {
                <div class="drop-off">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                  <span>-{{ stage.dropOffCount }} ({{ stage.dropOffRate | number:'1.0-0' }}% drop-off)</span>
                </div>
              }
            </div>
          }
        </div>

        <!-- Stage Details Table -->
        <div class="stage-table">
          <table>
            <thead>
              <tr>
                <th>Stage</th>
                <th>Count</th>
                <th>Conversion</th>
                <th>Drop-off</th>
              </tr>
            </thead>
            <tbody>
              @for (stage of data().stages; track stage.name; let i = $index) {
                <tr>
                  <td class="stage-name">{{ stage.label }}</td>
                  <td class="stage-count-cell">{{ stage.count }}</td>
                  <td class="stage-conversion-cell">
                    @if (i === 0) {
                      <span class="text-muted">-</span>
                    } @else {
                      {{ stage.conversionRate | number:'1.0-0' }}%
                    }
                  </td>
                  <td class="stage-dropoff-cell">
                    @if (stage.dropOffCount > 0) {
                      <span class="dropoff-value">{{ stage.dropOffCount }}</span>
                      <span class="dropoff-percent">({{ stage.dropOffRate | number:'1.0-0' }}%)</span>
                    } @else {
                      <span class="text-muted">-</span>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
  styles: [`
    .funnel-container {
      background: rgba(255, 255, 255, 0.05);
      backdrop-filter: blur(10px);
      border-radius: 16px;
      padding: 1.5rem;
      border: 1px solid rgba(255, 255, 255, 0.1);
    }

    .funnel-header {
      margin-bottom: 1.5rem;
    }

    .funnel-title {
      font-size: 1.2rem;
      color: #e6d7ff;
      margin: 0 0 0.5rem 0;
      font-weight: 400;
    }

    .funnel-subtitle {
      font-size: 0.9rem;
      color: #b8a9d1;
      margin: 0;
    }

    .overall-rate {
      display: flex;
      align-items: center;
      gap: 1.5rem;
      margin-bottom: 2rem;
      padding: 1rem;
      background: rgba(192, 132, 252, 0.05);
      border-radius: 12px;
    }

    .rate-circle {
      position: relative;
      width: 80px;
      height: 80px;
    }

    .circular-chart {
      width: 80px;
      height: 80px;
    }

    .circle-bg {
      fill: none;
      stroke: rgba(192, 132, 252, 0.2);
      stroke-width: 3.8;
    }

    .circle {
      fill: none;
      stroke: #c084fc;
      stroke-width: 3.8;
      stroke-linecap: round;
      animation: progress 1s ease-out forwards;
    }

    @keyframes progress {
      0% {
        stroke-dasharray: 0 100;
      }
    }

    .rate-text {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      text-align: center;
    }

    .rate-value {
      display: block;
      font-size: 1.1rem;
      font-weight: 500;
      color: #e6d7ff;
    }

    .rate-label {
      display: block;
      font-size: 0.65rem;
      color: #b8a9d1;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .rate-details {
      flex: 1;

      p {
        margin: 0;
        color: #b8a9d1;
        font-size: 0.95rem;
      }
    }

    .funnel-stages {
      margin-bottom: 2rem;
    }

    .funnel-stage {
      margin-bottom: 1rem;

      &:last-child {
        margin-bottom: 0;
      }
    }

    .stage-bar-container {
      background: rgba(255, 255, 255, 0.05);
      border-radius: 8px;
      overflow: hidden;
      margin-bottom: 0.5rem;
    }

    .stage-bar {
      height: 40px;
      background: linear-gradient(90deg, #c084fc, #8b5cf6);
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: flex-end;
      padding-right: 1rem;
      min-width: 60px;
      transition: width 0.5s ease;

      &.first {
        background: linear-gradient(90deg, #a855f7, #7c3aed);
      }

      &.last {
        background: linear-gradient(90deg, #10b981, #059669);
      }
    }

    .stage-count {
      font-size: 1rem;
      font-weight: 500;
      color: white;
    }

    .stage-info {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .stage-label {
      font-size: 0.9rem;
      color: #e6d7ff;
    }

    .stage-conversion {
      font-size: 0.8rem;
      color: #b8a9d1;
    }

    .drop-off {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      padding: 0.5rem 0;
      color: #ef4444;
      font-size: 0.8rem;

      svg {
        opacity: 0.7;
      }
    }

    .stage-table {
      overflow-x: auto;

      table {
        width: 100%;
        border-collapse: collapse;

        thead {
          background: rgba(192, 132, 252, 0.1);

          th {
            padding: 0.75rem 1rem;
            text-align: left;
            color: #e6d7ff;
            font-weight: 500;
            font-size: 0.85rem;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            border-bottom: 2px solid rgba(192, 132, 252, 0.3);
          }
        }

        tbody {
          tr {
            border-bottom: 1px solid rgba(255, 255, 255, 0.05);

            &:hover {
              background: rgba(192, 132, 252, 0.05);
            }
          }

          td {
            padding: 0.75rem 1rem;
            color: #b8a9d1;
            font-size: 0.9rem;
          }
        }
      }
    }

    .stage-name {
      color: #e6d7ff;
      font-weight: 500;
    }

    .stage-count-cell {
      color: #c084fc;
      font-weight: 600;
    }

    .dropoff-value {
      color: #ef4444;
    }

    .dropoff-percent {
      color: #8b7aa8;
      font-size: 0.8rem;
    }

    .text-muted {
      opacity: 0.5;
    }

    .empty-state {
      text-align: center;
      padding: 3rem 1.5rem;
      color: #b8a9d1;

      p {
        font-size: 1rem;
        margin: 0 0 0.5rem 0;
        color: #e6d7ff;
      }

      small {
        font-size: 0.875rem;
        opacity: 0.7;
      }
    }
  `]
})
export class FunnelChartComponent {
  data = input.required<FunnelData>();

  getStageWidth(stage: FunnelStage): number {
    const stages = this.data().stages;
    if (stages.length === 0) return 0;

    const maxCount = stages[0].count;
    if (maxCount === 0) return 10;

    return Math.max(10, (stage.count / maxCount) * 100);
  }
}
