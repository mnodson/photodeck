import { Component, input, output, effect, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ContentBlock, SpacerBlockConfig } from '../../models/page-layout.model';

@Component({
  selector: 'app-spacer-block-settings',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="block-settings-form">
      <h4>Spacer Settings</h4>

      <div class="setting-group">
        <label>Height</label>
        <div class="height-selector">
          <button
            class="height-btn"
            [class.active]="config.height === 'small'"
            (click)="setHeight('small')">
            Small
            <span class="height-value">32px</span>
          </button>
          <button
            class="height-btn"
            [class.active]="config.height === 'medium'"
            (click)="setHeight('medium')">
            Medium
            <span class="height-value">64px</span>
          </button>
          <button
            class="height-btn"
            [class.active]="config.height === 'large'"
            (click)="setHeight('large')">
            Large
            <span class="height-value">96px</span>
          </button>
          <button
            class="height-btn"
            [class.active]="config.height === 'xlarge'"
            (click)="setHeight('xlarge')">
            X-Large
            <span class="height-value">128px</span>
          </button>
        </div>
      </div>

      <div class="setting-group">
        <label>Custom Height (Optional)</label>
        <input
          type="number"
          class="setting-input"
          [(ngModel)]="config.customHeight"
          (ngModelChange)="emitChanges()"
          placeholder="Height in pixels"
          min="0"
          step="8">
        <small class="help-text">
          Leave empty to use preset height
        </small>
      </div>

      <div class="preview-box">
        <div class="preview-label">Preview:</div>
        <div class="spacer-preview" [style.height.px]="getPreviewHeight()"></div>
        <div class="preview-height">{{ getPreviewHeight() }}px</div>
      </div>
    </div>
  `,
  styles: [`
    .block-settings-form {
      padding: 0;
    }

    h4 {
      color: var(--primary-purple);
      font-size: 1rem;
      font-weight: 500;
      margin: 0 0 1.5rem 0;
    }

    .setting-group {
      margin-bottom: 1.5rem;

      label {
        display: block;
        color: var(--light-purple);
        font-size: 0.9rem;
        font-weight: 400;
        margin-bottom: 0.5rem;
      }

      .setting-input {
        width: 100%;
        padding: 0.75rem;
        background: rgba(15, 10, 25, 0.6);
        border: 1px solid rgba(192, 132, 252, 0.3);
        border-radius: 6px;
        color: var(--light-purple);
        font-size: 0.95rem;

        &:focus {
          outline: none;
          border-color: var(--primary-purple);
          background: rgba(15, 10, 25, 0.8);
        }

        &::placeholder {
          color: var(--text-muted);
          opacity: 0.5;
        }
      }

      .help-text {
        display: block;
        color: var(--text-muted);
        font-size: 0.75rem;
        margin-top: 0.5rem;
        line-height: 1.4;
      }
    }

    .height-selector {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;

      .height-btn {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 0.75rem 1rem;
        background: rgba(30, 20, 40, 0.6);
        border: 2px solid rgba(192, 132, 252, 0.2);
        border-radius: 6px;
        color: var(--text-muted);
        cursor: pointer;
        transition: all 0.3s;
        font-size: 0.95rem;

        .height-value {
          font-size: 0.85rem;
          opacity: 0.7;
        }

        &:hover {
          background: rgba(30, 20, 40, 0.8);
          border-color: rgba(192, 132, 252, 0.4);
          color: var(--light-purple);
        }

        &.active {
          background: var(--gradient-primary);
          border-color: var(--primary-purple);
          color: white;
          font-weight: 500;

          .height-value {
            opacity: 1;
          }
        }
      }
    }

    .preview-box {
      margin-top: 2rem;
      padding: 1rem;
      background: rgba(30, 20, 40, 0.4);
      border: 1px solid rgba(192, 132, 252, 0.2);
      border-radius: 8px;

      .preview-label {
        color: var(--light-purple);
        font-size: 0.85rem;
        font-weight: 500;
        margin-bottom: 0.75rem;
      }

      .spacer-preview {
        width: 100%;
        background: repeating-linear-gradient(
          45deg,
          rgba(192, 132, 252, 0.1),
          rgba(192, 132, 252, 0.1) 10px,
          rgba(192, 132, 252, 0.05) 10px,
          rgba(192, 132, 252, 0.05) 20px
        );
        border-radius: 4px;
        border: 1px dashed rgba(192, 132, 252, 0.3);
      }

      .preview-height {
        text-align: center;
        color: var(--primary-purple);
        font-size: 0.85rem;
        font-weight: 500;
        margin-top: 0.5rem;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SpacerBlockSettingsComponent {
  block = input.required<ContentBlock>();
  blockChange = output<ContentBlock>();

  config!: SpacerBlockConfig;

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

  getPreviewHeight(): number {
    if (this.config.customHeight) {
      return this.config.customHeight;
    }

    const heightMap = {
      'small': 32,
      'medium': 64,
      'large': 96,
      'xlarge': 128
    };

    return heightMap[this.config.height];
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
