import { Component, input, output, effect, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BlockStyling } from '../../models/page-layout.model';

@Component({
  selector: 'app-spacing-control',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="spacing-control">
      <h4>Spacing</h4>

      <!-- Visual Box Model Diagram -->
      <div class="box-model-diagram">
        <div class="margin-layer" [class]="'margin-' + (localStyling.marginTop || 'none') + '-' + (localStyling.marginBottom || 'none')">
          <div class="margin-label margin-top">
            Margin Top: {{ getSpacingValue(localStyling.marginTop) }}
          </div>

          <div class="padding-layer" [class]="'padding-' + (localStyling.paddingTop || 'none') + '-' + (localStyling.paddingBottom || 'none')">
            <div class="padding-label padding-top">
              Padding Top: {{ getSpacingValue(localStyling.paddingTop) }}
            </div>

            <div class="content-box">
              Content
            </div>

            <div class="padding-label padding-bottom">
              Padding Bottom: {{ getSpacingValue(localStyling.paddingBottom) }}
            </div>
          </div>

          <div class="margin-label margin-bottom">
            Margin Bottom: {{ getSpacingValue(localStyling.marginBottom) }}
          </div>
        </div>
      </div>

      <!-- Padding Controls -->
      <div class="spacing-section">
        <label class="section-label">Padding</label>

        <div class="spacing-row">
          <label>Top</label>
          <select
            class="spacing-select"
            [(ngModel)]="localStyling.paddingTop"
            (ngModelChange)="emitChanges()">
            <option value="none">None</option>
            <option value="small">Small (1rem)</option>
            <option value="medium">Medium (2rem)</option>
            <option value="large">Large (4rem)</option>
          </select>
        </div>

        <div class="spacing-row">
          <label>Bottom</label>
          <select
            class="spacing-select"
            [(ngModel)]="localStyling.paddingBottom"
            (ngModelChange)="emitChanges()">
            <option value="none">None</option>
            <option value="small">Small (1rem)</option>
            <option value="medium">Medium (2rem)</option>
            <option value="large">Large (4rem)</option>
          </select>
        </div>
      </div>

      <!-- Margin Controls -->
      <div class="spacing-section">
        <label class="section-label">Margin</label>

        <div class="spacing-row">
          <label>Top</label>
          <select
            class="spacing-select"
            [(ngModel)]="localStyling.marginTop"
            (ngModelChange)="emitChanges()">
            <option value="none">None</option>
            <option value="small">Small (1rem)</option>
            <option value="medium">Medium (2rem)</option>
            <option value="large">Large (4rem)</option>
          </select>
        </div>

        <div class="spacing-row">
          <label>Bottom</label>
          <select
            class="spacing-select"
            [(ngModel)]="localStyling.marginBottom"
            (ngModelChange)="emitChanges()">
            <option value="none">None</option>
            <option value="small">Small (1rem)</option>
            <option value="medium">Medium (2rem)</option>
            <option value="large">Large (4rem)</option>
          </select>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .spacing-control {
      padding: 0;
    }

    h4 {
      color: var(--primary-purple);
      font-size: 1rem;
      font-weight: 500;
      margin: 0 0 1.5rem 0;
    }

    .box-model-diagram {
      margin-bottom: 1.5rem;
      background: rgba(15, 10, 25, 0.4);
      border-radius: 8px;
      padding: 0.5rem;
      overflow: hidden;
    }

    .margin-layer {
      background: rgba(251, 191, 36, 0.1);
      border: 1px dashed rgba(251, 191, 36, 0.3);
      border-radius: 6px;
      padding: 0.5rem;
      transition: padding 0.3s;

      &.margin-none-none { padding: 0.5rem; }
      &.margin-small-none { padding-top: 1.5rem; }
      &.margin-medium-none { padding-top: 2.5rem; }
      &.margin-large-none { padding-top: 4.5rem; }
      &.margin-none-small { padding-bottom: 1.5rem; }
      &.margin-none-medium { padding-bottom: 2.5rem; }
      &.margin-none-large { padding-bottom: 4.5rem; }
      &.margin-small-small { padding: 1.5rem 0.5rem; }
      &.margin-small-medium { padding: 1.5rem 0.5rem 2.5rem; }
      &.margin-small-large { padding: 1.5rem 0.5rem 4.5rem; }
      &.margin-medium-small { padding: 2.5rem 0.5rem 1.5rem; }
      &.margin-medium-medium { padding: 2.5rem 0.5rem; }
      &.margin-medium-large { padding: 2.5rem 0.5rem 4.5rem; }
      &.margin-large-small { padding: 4.5rem 0.5rem 1.5rem; }
      &.margin-large-medium { padding: 4.5rem 0.5rem 2.5rem; }
      &.margin-large-large { padding: 4.5rem 0.5rem; }
    }

    .padding-layer {
      background: rgba(34, 197, 94, 0.1);
      border: 1px dashed rgba(34, 197, 94, 0.3);
      border-radius: 4px;
      padding: 0.5rem;
      transition: padding 0.3s;

      &.padding-none-none { padding: 0.5rem; }
      &.padding-small-none { padding-top: 1.5rem; }
      &.padding-medium-none { padding-top: 2.5rem; }
      &.padding-large-none { padding-top: 4.5rem; }
      &.padding-none-small { padding-bottom: 1.5rem; }
      &.padding-none-medium { padding-bottom: 2.5rem; }
      &.padding-none-large { padding-bottom: 4.5rem; }
      &.padding-small-small { padding: 1.5rem 0.5rem; }
      &.padding-small-medium { padding: 1.5rem 0.5rem 2.5rem; }
      &.padding-small-large { padding: 1.5rem 0.5rem 4.5rem; }
      &.padding-medium-small { padding: 2.5rem 0.5rem 1.5rem; }
      &.padding-medium-medium { padding: 2.5rem 0.5rem; }
      &.padding-medium-large { padding: 2.5rem 0.5rem 4.5rem; }
      &.padding-large-small { padding: 4.5rem 0.5rem 1.5rem; }
      &.padding-large-medium { padding: 4.5rem 0.5rem 2.5rem; }
      &.padding-large-large { padding: 4.5rem 0.5rem; }
    }

    .content-box {
      background: rgba(139, 92, 246, 0.2);
      border: 1px solid rgba(139, 92, 246, 0.4);
      border-radius: 4px;
      padding: 1rem;
      text-align: center;
      color: var(--primary-purple);
      font-size: 0.85rem;
      font-weight: 500;
    }

    .margin-label,
    .padding-label {
      font-size: 0.7rem;
      font-weight: 500;
      text-align: center;
      opacity: 0.8;
    }

    .margin-label {
      color: rgba(251, 191, 36, 0.9);
      padding: 0.25rem;
    }

    .padding-label {
      color: rgba(34, 197, 94, 0.9);
      padding: 0.25rem;
    }

    .spacing-section {
      margin-bottom: 1.5rem;

      .section-label {
        display: block;
        color: var(--light-purple);
        font-size: 0.9rem;
        font-weight: 500;
        margin-bottom: 0.75rem;
      }
    }

    .spacing-row {
      display: flex;
      align-items: center;
      gap: 1rem;
      margin-bottom: 0.75rem;

      label {
        flex: 0 0 70px;
        color: var(--text-muted);
        font-size: 0.85rem;
      }

      .spacing-select {
        flex: 1;
        padding: 0.5rem;
        background: rgba(15, 10, 25, 0.6);
        border: 1px solid rgba(192, 132, 252, 0.3);
        border-radius: 6px;
        color: var(--light-purple);
        font-size: 0.85rem;

        &:focus {
          outline: none;
          border-color: var(--primary-purple);
          background: rgba(15, 10, 25, 0.8);
        }
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SpacingControlComponent {
  styling = input.required<BlockStyling>();
  stylingChange = output<BlockStyling>();

  localStyling!: BlockStyling;

  constructor() {
    effect(() => {
      const styling = this.styling();
      this.localStyling = { ...styling };
    });
  }

  getSpacingValue(value?: 'none' | 'small' | 'medium' | 'large'): string {
    switch (value) {
      case 'none':
        return '0';
      case 'small':
        return '1rem (16px)';
      case 'medium':
        return '2rem (32px)';
      case 'large':
        return '4rem (64px)';
      default:
        return '0';
    }
  }

  emitChanges() {
    this.stylingChange.emit(this.localStyling);
  }
}
