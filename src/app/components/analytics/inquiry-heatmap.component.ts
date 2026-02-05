import { Component, input, computed, OnInit, OnDestroy, ViewChild, ElementRef, AfterViewInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HeatmapConfig, HeatmapData } from '../../models/analytics-pro.model';

@Component({
  selector: 'app-inquiry-heatmap',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  template: `
    <div class="heatmap-container">
      <div class="heatmap-header">
        <h3 class="heatmap-title">Peak Inquiry Times</h3>
        <p class="heatmap-subtitle">When inquiries are most likely to come in</p>
      </div>

      @if (config().totalCount === 0) {
        <div class="empty-state">
          <p>No inquiry data available for this period</p>
          <small>Inquiries will appear here once you start receiving them</small>
        </div>
      } @else {
        <div class="heatmap-grid">
          <!-- Hour labels (top) -->
          <div class="hour-labels">
            <div class="corner-cell"></div>
            @for (hour of hourLabels; track hour) {
              <div class="hour-label">{{ hour }}</div>
            }
          </div>

          <!-- Grid rows (one per day) -->
          @for (day of dayLabels; track day; let dayIndex = $index) {
            <div class="heatmap-row">
              <div class="day-label">{{ day }}</div>
              @for (hour of hours; track hour) {
                <div
                  class="heatmap-cell"
                  [style.background-color]="getCellColor(dayIndex, hour)"
                  [title]="getCellTooltip(dayIndex, hour)">
                </div>
              }
            </div>
          }
        </div>

        <!-- Legend -->
        <div class="heatmap-legend">
          <span class="legend-label">Less</span>
          <div class="legend-gradient">
            @for (level of [0, 1, 2, 3, 4]; track level) {
              <div
                class="legend-cell"
                [style.background-color]="getLegendColor(level)">
              </div>
            }
          </div>
          <span class="legend-label">More</span>
        </div>

        <div class="heatmap-summary">
          <p>{{ config().totalCount }} total inquiries in this period</p>
        </div>
      }
    </div>
  `,
  styles: [`
    .heatmap-container {
      background: rgba(255, 255, 255, 0.05);
      backdrop-filter: blur(10px);
      border-radius: 16px;
      padding: 1.5rem;
      border: 1px solid rgba(255, 255, 255, 0.1);
    }

    .heatmap-header {
      margin-bottom: 1.5rem;
    }

    .heatmap-title {
      font-size: 1.2rem;
      color: #e6d7ff;
      margin: 0 0 0.5rem 0;
      font-weight: 400;
    }

    .heatmap-subtitle {
      font-size: 0.9rem;
      color: #b8a9d1;
      margin: 0;
    }

    .heatmap-grid {
      overflow-x: auto;
      margin-bottom: 1rem;
    }

    .hour-labels {
      display: flex;
      gap: 2px;
      margin-bottom: 2px;
    }

    .corner-cell {
      width: 50px;
      flex-shrink: 0;
    }

    .hour-label {
      width: 24px;
      height: 20px;
      font-size: 0.65rem;
      color: #b8a9d1;
      text-align: center;
      flex-shrink: 0;
    }

    .heatmap-row {
      display: flex;
      gap: 2px;
      margin-bottom: 2px;
    }

    .day-label {
      width: 50px;
      font-size: 0.8rem;
      color: #b8a9d1;
      display: flex;
      align-items: center;
      flex-shrink: 0;
    }

    .heatmap-cell {
      width: 24px;
      height: 24px;
      border-radius: 4px;
      flex-shrink: 0;
      cursor: pointer;
      transition: transform 0.2s ease, box-shadow 0.2s ease;

      &:hover {
        transform: scale(1.2);
        box-shadow: 0 0 8px rgba(192, 132, 252, 0.5);
        z-index: 1;
      }
    }

    .heatmap-legend {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      margin-top: 1rem;
    }

    .legend-label {
      font-size: 0.75rem;
      color: #b8a9d1;
    }

    .legend-gradient {
      display: flex;
      gap: 2px;
    }

    .legend-cell {
      width: 16px;
      height: 16px;
      border-radius: 3px;
    }

    .heatmap-summary {
      text-align: center;
      margin-top: 1rem;
      padding-top: 1rem;
      border-top: 1px solid rgba(255, 255, 255, 0.1);

      p {
        font-size: 0.9rem;
        color: #b8a9d1;
        margin: 0;
      }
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
export class InquiryHeatmapComponent {
  config = input.required<HeatmapConfig>();

  dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  hourLabels = ['12a', '', '', '3a', '', '', '6a', '', '', '9a', '', '', '12p', '', '', '3p', '', '', '6p', '', '', '9p', '', ''];
  hours = Array.from({ length: 24 }, (_, i) => i);

  // Color scale from light to dark purple
  private colorScale = [
    'rgba(192, 132, 252, 0.1)', // Very light (0)
    'rgba(192, 132, 252, 0.3)', // Light (1)
    'rgba(192, 132, 252, 0.5)', // Medium (2)
    'rgba(139, 92, 246, 0.7)',  // Dark (3)
    'rgba(124, 58, 237, 0.9)',  // Very dark (4)
  ];

  getCellValue(dayOfWeek: number, hourOfDay: number): number {
    const data = this.config().data;
    const cell = data.find(d => d.dayOfWeek === dayOfWeek && d.hourOfDay === hourOfDay);
    return cell?.count || 0;
  }

  getCellColor(dayOfWeek: number, hourOfDay: number): string {
    const value = this.getCellValue(dayOfWeek, hourOfDay);
    const maxCount = this.config().maxCount;

    if (value === 0 || maxCount === 0) return this.colorScale[0];

    const intensity = value / maxCount;
    const colorIndex = Math.min(Math.floor(intensity * 5), 4);
    return this.colorScale[colorIndex];
  }

  getCellTooltip(dayOfWeek: number, hourOfDay: number): string {
    const value = this.getCellValue(dayOfWeek, hourOfDay);
    const day = this.dayLabels[dayOfWeek];
    const hour = hourOfDay === 0 ? '12 AM' : hourOfDay === 12 ? '12 PM' : hourOfDay < 12 ? `${hourOfDay} AM` : `${hourOfDay - 12} PM`;

    return `${day} at ${hour}: ${value} ${value === 1 ? 'inquiry' : 'inquiries'}`;
  }

  getLegendColor(level: number): string {
    return this.colorScale[level];
  }
}
