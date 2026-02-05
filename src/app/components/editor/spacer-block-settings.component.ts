import { Component, input, output, effect, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ContentBlock, SpacerBlockConfig } from '../../models/page-layout.model';

@Component({
  selector: 'app-spacer-block-settings',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="block-settings-form">
      <!-- Visual Height Selector -->
      <div class="spacer-hero">
        <div class="height-visual">
          <div class="visual-bars">
            <button
              class="bar-btn"
              [class.active]="config.height === 'small' && !config.customHeight"
              (click)="setHeight('small')"
              title="Small (32px)">
              <div class="bar" style="height: 20%"></div>
              <span class="bar-label">S</span>
            </button>
            <button
              class="bar-btn"
              [class.active]="config.height === 'medium' && !config.customHeight"
              (click)="setHeight('medium')"
              title="Medium (64px)">
              <div class="bar" style="height: 40%"></div>
              <span class="bar-label">M</span>
            </button>
            <button
              class="bar-btn"
              [class.active]="config.height === 'large' && !config.customHeight"
              (click)="setHeight('large')"
              title="Large (96px)">
              <div class="bar" style="height: 65%"></div>
              <span class="bar-label">L</span>
            </button>
            <button
              class="bar-btn"
              [class.active]="config.height === 'xlarge' && !config.customHeight"
              (click)="setHeight('xlarge')"
              title="X-Large (128px)">
              <div class="bar" style="height: 90%"></div>
              <span class="bar-label">XL</span>
            </button>
          </div>
        </div>

        <div class="height-display">
          <span class="height-value">{{ getPreviewHeight() }}</span>
          <span class="height-unit">px</span>
        </div>
      </div>

      <!-- Custom Height with Stepper -->
      <div class="custom-height-section">
        <label>Custom Height</label>
        <div class="stepper-input">
          <button class="step-btn" (click)="decrementHeight()" [disabled]="getPreviewHeight() <= 8">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
          </button>
          <input
            type="number"
            [(ngModel)]="config.customHeight"
            (ngModelChange)="emitChanges()"
            [placeholder]="getPresetHeight() + ''"
            min="8"
            step="8">
          <button class="step-btn" (click)="incrementHeight()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="12" y1="5" x2="12" y2="19"/>
              <line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
          </button>
        </div>
      </div>

      <!-- Compact Preview -->
      <div class="spacer-preview-section">
        <div class="preview-container">
          <div class="preview-line top"></div>
          <div class="spacer-preview" [style.height.px]="Math.min(getPreviewHeight(), 100)">
            <span class="preview-text">{{ getPreviewHeight() }}px</span>
          </div>
          <div class="preview-line bottom"></div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .block-settings-form {
      padding: 0;
    }

    /* Spacer Hero Section */
    .spacer-hero {
      display: flex;
      align-items: center;
      gap: 1.5rem;
      padding: 1.25rem;
      background: linear-gradient(135deg, rgba(59, 130, 246, 0.15), rgba(99, 102, 241, 0.1));
      border: 1px solid rgba(59, 130, 246, 0.3);
      border-radius: 12px;
      margin-bottom: 1rem;
    }

    .height-visual {
      flex: 1;
    }

    .visual-bars {
      display: flex;
      align-items: flex-end;
      justify-content: space-around;
      gap: 0.5rem;
      height: 80px;
      padding: 0.5rem;
      background: rgba(15, 10, 25, 0.4);
      border-radius: 8px;
    }

    .bar-btn {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-end;
      gap: 0.35rem;
      height: 100%;
      padding: 0;
      background: transparent;
      border: none;
      cursor: pointer;
      transition: all 0.2s;

      .bar {
        width: 100%;
        max-width: 28px;
        background: rgba(59, 130, 246, 0.3);
        border: 1px solid rgba(59, 130, 246, 0.4);
        border-radius: 4px 4px 0 0;
        transition: all 0.2s;
      }

      .bar-label {
        font-size: 0.7rem;
        font-weight: 600;
        color: var(--text-muted);
        transition: color 0.2s;
      }

      &:hover .bar {
        background: rgba(59, 130, 246, 0.5);
        border-color: rgba(59, 130, 246, 0.6);
      }

      &:hover .bar-label {
        color: var(--light-purple);
      }

      &.active .bar {
        background: linear-gradient(180deg, #3b82f6, #6366f1);
        border-color: #3b82f6;
        box-shadow: 0 0 12px rgba(59, 130, 246, 0.4);
      }

      &.active .bar-label {
        color: #3b82f6;
        font-weight: 700;
      }
    }

    .height-display {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 0.75rem 1rem;
      background: rgba(15, 10, 25, 0.5);
      border-radius: 10px;
      min-width: 80px;

      .height-value {
        font-size: 2rem;
        font-weight: 600;
        color: #3b82f6;
        line-height: 1;
      }

      .height-unit {
        font-size: 0.75rem;
        font-weight: 500;
        color: var(--text-muted);
        text-transform: uppercase;
        letter-spacing: 1px;
      }
    }

    /* Custom Height Section */
    .custom-height-section {
      margin-bottom: 1rem;

      label {
        display: block;
        font-size: 0.75rem;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        color: var(--text-muted);
        margin-bottom: 0.5rem;
      }
    }

    .stepper-input {
      display: flex;
      align-items: center;
      gap: 0;
      background: rgba(15, 10, 25, 0.6);
      border: 1px solid rgba(192, 132, 252, 0.2);
      border-radius: 8px;
      overflow: hidden;

      .step-btn {
        width: 44px;
        height: 44px;
        padding: 0;
        background: rgba(30, 20, 40, 0.6);
        border: none;
        color: var(--light-purple);
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s;

        svg {
          width: 18px;
          height: 18px;
        }

        &:hover:not(:disabled) {
          background: rgba(59, 130, 246, 0.2);
          color: #3b82f6;
        }

        &:disabled {
          opacity: 0.3;
          cursor: not-allowed;
        }
      }

      input {
        flex: 1;
        height: 44px;
        padding: 0 0.75rem;
        background: transparent;
        border: none;
        border-left: 1px solid rgba(192, 132, 252, 0.15);
        border-right: 1px solid rgba(192, 132, 252, 0.15);
        color: var(--light-purple);
        font-size: 1rem;
        text-align: center;

        &:focus {
          outline: none;
          background: rgba(59, 130, 246, 0.05);
        }

        &::placeholder {
          color: var(--text-muted);
          opacity: 0.5;
        }

        /* Hide number spinners */
        &::-webkit-outer-spin-button,
        &::-webkit-inner-spin-button {
          -webkit-appearance: none;
          margin: 0;
        }
        -moz-appearance: textfield;
      }
    }

    /* Compact Preview */
    .spacer-preview-section {
      padding: 0.75rem;
      background: rgba(30, 20, 40, 0.4);
      border: 1px solid rgba(192, 132, 252, 0.15);
      border-radius: 8px;
    }

    .preview-container {
      display: flex;
      flex-direction: column;
      align-items: stretch;
    }

    .preview-line {
      height: 2px;
      background: linear-gradient(90deg, transparent, rgba(59, 130, 246, 0.5), transparent);

      &.top {
        border-radius: 2px 2px 0 0;
      }

      &.bottom {
        border-radius: 0 0 2px 2px;
      }
    }

    .spacer-preview {
      display: flex;
      align-items: center;
      justify-content: center;
      background: repeating-linear-gradient(
        -45deg,
        rgba(59, 130, 246, 0.08),
        rgba(59, 130, 246, 0.08) 8px,
        rgba(59, 130, 246, 0.03) 8px,
        rgba(59, 130, 246, 0.03) 16px
      );
      border-left: 2px dashed rgba(59, 130, 246, 0.3);
      border-right: 2px dashed rgba(59, 130, 246, 0.3);
      transition: height 0.2s ease;

      .preview-text {
        font-size: 0.75rem;
        font-weight: 600;
        color: rgba(59, 130, 246, 0.7);
        background: rgba(15, 10, 25, 0.6);
        padding: 0.2rem 0.5rem;
        border-radius: 4px;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SpacerBlockSettingsComponent {
  block = input.required<ContentBlock>();
  blockChange = output<ContentBlock>();

  config!: SpacerBlockConfig;
  Math = Math; // Expose Math for template

  private readonly heightMap: Record<string, number> = {
    'small': 32,
    'medium': 64,
    'large': 96,
    'xlarge': 128
  };

  constructor() {
    effect(() => {
      const block = this.block();
      this.config = { ...block.config } as SpacerBlockConfig;
    });
  }

  setHeight(height: 'small' | 'medium' | 'large' | 'xlarge') {
    this.config.height = height;
    this.config.customHeight = undefined;
    this.emitChanges();
  }

  getPresetHeight(): number {
    return this.heightMap[this.config.height];
  }

  getPreviewHeight(): number {
    if (this.config.customHeight) {
      return this.config.customHeight;
    }
    return this.heightMap[this.config.height];
  }

  incrementHeight() {
    const current = this.getPreviewHeight();
    this.config.customHeight = current + 8;
    this.emitChanges();
  }

  decrementHeight() {
    const current = this.getPreviewHeight();
    if (current > 8) {
      this.config.customHeight = current - 8;
      this.emitChanges();
    }
  }

  emitChanges() {
    const updatedBlock: ContentBlock = {
      ...this.block(),
      config: this.config,
      updatedAt: new Date()
    };
    this.blockChange.emit(updatedBlock);
  }
}
