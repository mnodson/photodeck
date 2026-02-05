import { Component, input, output, effect, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BlockStyling } from '../../models/page-layout.model';

@Component({
  selector: 'app-spacing-control',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="spacing-control">
      <div class="section-header">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="section-icon">
          <rect x="3" y="3" width="18" height="18" rx="2"/>
          <rect x="7" y="7" width="10" height="10" rx="1"/>
        </svg>
        <span>Spacing</span>
      </div>

      <!-- Visual Spacing Preview -->
      <div class="section-card preview-card">
        <div class="preview-label">Preview</div>
        <div class="spacing-preview">
          <!-- Margin Top -->
          <div class="spacing-zone margin-zone"
               [class.active]="localStyling.marginTop && localStyling.marginTop !== 'none'"
               [style.height.px]="getZoneHeight(localStyling.marginTop)">
            @if (localStyling.marginTop && localStyling.marginTop !== 'none') {
              <span class="zone-label">margin: {{ getDisplayValue(localStyling.marginTop) }}</span>
            }
          </div>

          <!-- Padding Top -->
          <div class="spacing-zone padding-zone"
               [class.active]="localStyling.paddingTop && localStyling.paddingTop !== 'none'"
               [style.height.px]="getZoneHeight(localStyling.paddingTop)">
            @if (localStyling.paddingTop && localStyling.paddingTop !== 'none') {
              <span class="zone-label">padding: {{ getDisplayValue(localStyling.paddingTop) }}</span>
            }
          </div>

          <!-- Content Block -->
          <div class="content-block">
            <span class="content-text">Content</span>
          </div>

          <!-- Padding Bottom -->
          <div class="spacing-zone padding-zone"
               [class.active]="localStyling.paddingBottom && localStyling.paddingBottom !== 'none'"
               [style.height.px]="getZoneHeight(localStyling.paddingBottom)">
            @if (localStyling.paddingBottom && localStyling.paddingBottom !== 'none') {
              <span class="zone-label">padding: {{ getDisplayValue(localStyling.paddingBottom) }}</span>
            }
          </div>

          <!-- Margin Bottom -->
          <div class="spacing-zone margin-zone"
               [class.active]="localStyling.marginBottom && localStyling.marginBottom !== 'none'"
               [style.height.px]="getZoneHeight(localStyling.marginBottom)">
            @if (localStyling.marginBottom && localStyling.marginBottom !== 'none') {
              <span class="zone-label">margin: {{ getDisplayValue(localStyling.marginBottom) }}</span>
            }
          </div>
        </div>
        <div class="preview-legend">
          <span class="legend-item margin"><span class="dot"></span>Margin</span>
          <span class="legend-item padding"><span class="dot"></span>Padding</span>
        </div>
      </div>

      <!-- Margin Controls -->
      <div class="section-card">
        <div class="card-label margin">Margin</div>
        <div class="control-row">
          <div class="control-item">
            <span class="item-label">Top</span>
            <div class="size-buttons">
              @for (size of sizes; track size.value) {
                <button
                  class="size-btn"
                  [class.active]="(localStyling.marginTop || 'none') === size.value"
                  (click)="setSpacing('marginTop', size.value)"
                  [title]="size.label">
                  {{ size.short }}
                </button>
              }
            </div>
          </div>
          <div class="control-item">
            <span class="item-label">Bottom</span>
            <div class="size-buttons">
              @for (size of sizes; track size.value) {
                <button
                  class="size-btn"
                  [class.active]="(localStyling.marginBottom || 'none') === size.value"
                  (click)="setSpacing('marginBottom', size.value)"
                  [title]="size.label">
                  {{ size.short }}
                </button>
              }
            </div>
          </div>
        </div>
      </div>

      <!-- Padding Controls -->
      <div class="section-card">
        <div class="card-label padding">Padding</div>
        <div class="control-row">
          <div class="control-item">
            <span class="item-label">Top</span>
            <div class="size-buttons">
              @for (size of sizes; track size.value) {
                <button
                  class="size-btn"
                  [class.active]="(localStyling.paddingTop || 'none') === size.value"
                  (click)="setSpacing('paddingTop', size.value)"
                  [title]="size.label">
                  {{ size.short }}
                </button>
              }
            </div>
          </div>
          <div class="control-item">
            <span class="item-label">Bottom</span>
            <div class="size-buttons">
              @for (size of sizes; track size.value) {
                <button
                  class="size-btn"
                  [class.active]="(localStyling.paddingBottom || 'none') === size.value"
                  (click)="setSpacing('paddingBottom', size.value)"
                  [title]="size.label">
                  {{ size.short }}
                </button>
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .spacing-control {
      padding: 0;
    }

    /* Section Header */
    .section-header {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin-bottom: 0.75rem;
      padding-bottom: 0.5rem;
      border-bottom: 1px solid rgba(192, 132, 252, 0.15);

      .section-icon {
        width: 18px;
        height: 18px;
        color: var(--primary-purple);
        opacity: 0.7;
      }

      span {
        font-size: 0.85rem;
        font-weight: 600;
        color: var(--light-purple);
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }
    }

    /* Section Cards */
    .section-card {
      padding: 0.875rem;
      background: linear-gradient(135deg, rgba(20, 10, 35, 0.85), rgba(30, 15, 50, 0.75));
      border: 1px solid rgba(192, 132, 252, 0.3);
      border-radius: 10px;
      margin-bottom: 0.625rem;
      box-shadow: 0 3px 10px rgba(0, 0, 0, 0.2), inset 0 1px 0 rgba(192, 132, 252, 0.1);

      &:last-child {
        margin-bottom: 0;
      }
    }

    .card-label {
      font-size: 0.7rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 0.5rem;
      padding: 0.2rem 0.5rem;
      border-radius: 4px;
      display: inline-block;

      &.margin {
        background: rgba(251, 191, 36, 0.15);
        color: #fbbf24;
        border: 1px solid rgba(251, 191, 36, 0.25);
      }

      &.padding {
        background: rgba(34, 197, 94, 0.15);
        color: #22c55e;
        border: 1px solid rgba(34, 197, 94, 0.25);
      }
    }

    /* Preview Card */
    .preview-card {
      padding: 0.75rem;
    }

    .preview-label {
      font-size: 0.65rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: var(--text-muted);
      margin-bottom: 0.5rem;
    }

    .spacing-preview {
      display: flex;
      flex-direction: column;
      width: 100%;
      background: rgba(10, 5, 20, 0.5);
      border-radius: 8px;
      overflow: hidden;
      border: 1px solid rgba(192, 132, 252, 0.15);
    }

    .spacing-zone {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      min-height: 0;
      transition: height 0.25s ease, background 0.2s;
      overflow: hidden;

      .zone-label {
        font-size: 0.6rem;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.3px;
        opacity: 0.9;
      }

      &:not(.active) {
        height: 0 !important;
      }
    }

    .margin-zone {
      background: rgba(251, 191, 36, 0.25);
      border-bottom: 1px dashed rgba(251, 191, 36, 0.4);

      &:last-child {
        border-bottom: none;
        border-top: 1px dashed rgba(251, 191, 36, 0.4);
      }

      .zone-label {
        color: #fbbf24;
      }

      &.active {
        background: rgba(251, 191, 36, 0.3);
      }
    }

    .padding-zone {
      background: rgba(34, 197, 94, 0.2);
      border-bottom: 1px dashed rgba(34, 197, 94, 0.35);

      &:nth-of-type(4) {
        border-bottom: none;
        border-top: 1px dashed rgba(34, 197, 94, 0.35);
      }

      .zone-label {
        color: #22c55e;
      }

      &.active {
        background: rgba(34, 197, 94, 0.25);
      }
    }

    .content-block {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1rem 0.75rem;
      background: linear-gradient(135deg, rgba(139, 92, 246, 0.2), rgba(168, 85, 247, 0.15));
      border-top: 2px solid rgba(139, 92, 246, 0.4);
      border-bottom: 2px solid rgba(139, 92, 246, 0.4);

      .content-text {
        font-size: 0.75rem;
        font-weight: 600;
        color: var(--light-purple);
        text-transform: uppercase;
        letter-spacing: 1px;
      }
    }

    .preview-legend {
      display: flex;
      justify-content: center;
      gap: 1.25rem;
      margin-top: 0.625rem;
      padding-top: 0.5rem;
      border-top: 1px solid rgba(192, 132, 252, 0.1);
    }

    .legend-item {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      font-size: 0.65rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;

      .dot {
        width: 10px;
        height: 10px;
        border-radius: 3px;
      }

      &.margin {
        color: #fbbf24;
        .dot { background: #fbbf24; }
      }

      &.padding {
        color: #22c55e;
        .dot { background: #22c55e; }
      }
    }

    /* Compact Controls */
    .control-row {
      display: flex;
      gap: 0.75rem;
    }

    .control-item {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
    }

    .item-label {
      font-size: 0.65rem;
      font-weight: 500;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }

    .size-buttons {
      display: flex;
      gap: 2px;
      background: rgba(15, 10, 25, 0.5);
      border-radius: 6px;
      padding: 2px;
    }

    .size-btn {
      flex: 1;
      padding: 0.35rem 0.25rem;
      background: transparent;
      border: none;
      border-radius: 4px;
      color: var(--text-muted);
      font-size: 0.7rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s;

      &:hover {
        background: rgba(192, 132, 252, 0.15);
        color: var(--light-purple);
      }

      &.active {
        background: var(--primary-purple);
        color: white;
        box-shadow: 0 2px 4px rgba(139, 92, 246, 0.3);
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SpacingControlComponent {
  styling = input.required<BlockStyling>();
  stylingChange = output<BlockStyling>();

  localStyling!: BlockStyling;

  sizes = [
    { value: 'none', short: '0', label: 'None (0)' },
    { value: 'small', short: 'S', label: 'Small (1rem)' },
    { value: 'medium', short: 'M', label: 'Medium (2rem)' },
    { value: 'large', short: 'L', label: 'Large (4rem)' }
  ];

  constructor() {
    effect(() => {
      const styling = this.styling();
      this.localStyling = { ...styling };
    });
  }

  getZoneHeight(value?: 'none' | 'small' | 'medium' | 'large'): number {
    switch (value) {
      case 'small': return 16;
      case 'medium': return 28;
      case 'large': return 44;
      default: return 0;
    }
  }

  getDisplayValue(value?: 'none' | 'small' | 'medium' | 'large'): string {
    switch (value) {
      case 'small': return '1rem';
      case 'medium': return '2rem';
      case 'large': return '4rem';
      default: return '0';
    }
  }

  setSpacing(property: 'marginTop' | 'marginBottom' | 'paddingTop' | 'paddingBottom', value: string) {
    this.localStyling[property] = value as 'none' | 'small' | 'medium' | 'large';
    this.emitChanges();
  }

  emitChanges() {
    this.stylingChange.emit(this.localStyling);
  }
}
