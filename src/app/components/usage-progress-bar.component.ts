import { Component, input, computed } from '@angular/core';
import { DecimalPipe } from '@angular/common';

/**
 * Reusable progress bar component for displaying usage metrics
 * Shows used/limit values with percentage and color-coded status
 */
@Component({
  selector: 'app-usage-progress-bar',
  imports: [DecimalPipe],
  template: `
    <div class="usage-bar-container">
      <div class="usage-bar-header">
        <span class="usage-label">{{ label() }}</span>
        <span class="usage-value">{{ usedFormatted() }} / {{ limitFormatted() }}</span>
      </div>
      <div class="usage-bar-track">
        <div
          class="usage-bar-fill"
          [class.warning]="status() === 'warning'"
          [class.critical]="status() === 'critical'"
          [style.width.%]="percentage()">
        </div>
      </div>
      @if (status() !== 'normal') {
        <div class="usage-warning" [class]="status()">
          @if (status() === 'warning') {
            <span>Approaching limit ({{ percentage() | number:'1.0-0' }}%)</span>
          } @else {
            <span>Near limit - consider upgrading ({{ percentage() | number:'1.0-0' }}%)</span>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .usage-bar-container {
      margin-bottom: 1rem;
    }

    .usage-bar-header {
      display: flex;
      justify-content: space-between;
      margin-bottom: 0.5rem;
    }

    .usage-label {
      color: var(--text-light, #e6d7ff);
      font-weight: 500;
      font-size: 0.9rem;
    }

    .usage-value {
      color: var(--text-muted, #8e7fa5);
      font-size: 0.85rem;
    }

    .usage-bar-track {
      height: 8px;
      background: rgba(255, 255, 255, 0.1);
      border-radius: 4px;
      overflow: hidden;
    }

    .usage-bar-fill {
      height: 100%;
      background: linear-gradient(90deg, #10b981, #34d399);
      border-radius: 4px;
      transition: width 0.3s ease;

      &.warning {
        background: linear-gradient(90deg, #f59e0b, #fbbf24);
      }

      &.critical {
        background: linear-gradient(90deg, #ef4444, #f87171);
      }
    }

    .usage-warning {
      margin-top: 0.5rem;
      font-size: 0.8rem;

      &.warning {
        color: #f59e0b;
      }

      &.critical {
        color: #ef4444;
      }
    }
  `]
})
export class UsageProgressBarComponent {
  /** Label for the metric (e.g., "Storage", "Galleries") */
  label = input.required<string>();

  /** Current usage value */
  used = input.required<number>();

  /** Maximum allowed value */
  limit = input.required<number>();

  /** Status for color coding */
  status = input<'normal' | 'warning' | 'critical'>('normal');

  /** Optional format function for displaying values */
  formatFn = input<(value: number) => string>();

  /** Calculate percentage */
  percentage = computed(() => {
    const l = this.limit();
    return l > 0 ? Math.min(100, (this.used() / l) * 100) : 0;
  });

  /** Format used value */
  usedFormatted = computed(() => {
    const fn = this.formatFn();
    return fn ? fn(this.used()) : this.used().toString();
  });

  /** Format limit value */
  limitFormatted = computed(() => {
    const fn = this.formatFn();
    return fn ? fn(this.limit()) : this.limit().toString();
  });
}
