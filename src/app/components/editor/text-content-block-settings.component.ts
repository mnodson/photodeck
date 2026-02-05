import { Component, input, output, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ContentBlock, TextContentBlockConfig } from '../../models/page-layout.model';
import { ColorPickerAlphaComponent } from './color-picker-alpha.component';

/**
 * Text Content Block Settings Component
 * Form controls for editing text content block
 */
@Component({
  selector: 'app-text-content-block-settings',
  imports: [CommonModule, FormsModule, ColorPickerAlphaComponent],
  template: `
    <div class="settings-form">
      <div class="setting-group">
        <label for="text-heading">Heading</label>
        <input
          id="text-heading"
          type="text"
          class="setting-input"
          [(ngModel)]="config.heading"
          (ngModelChange)="onConfigChange()"
          placeholder="Enter heading">
      </div>

      <div class="setting-group">
        <label>Heading Level</label>
        <select
          class="setting-input"
          [(ngModel)]="config.headingLevel"
          (ngModelChange)="onConfigChange()">
          <option value="h1">H1</option>
          <option value="h2">H2</option>
          <option value="h3">H3</option>
          <option value="h4">H4</option>
        </select>
      </div>

      <div class="setting-group">
        <label for="text-content">Content</label>
        <textarea
          id="text-content"
          class="setting-input content-textarea"
          rows="10"
          [(ngModel)]="config.content"
          (ngModelChange)="onConfigChange()"
          placeholder="Enter your content... (HTML is supported)"></textarea>
        <small class="help-text">You can use basic HTML tags like &lt;p&gt;, &lt;strong&gt;, &lt;em&gt;, &lt;ul&gt;, &lt;li&gt;, etc.</small>
      </div>

      <!-- Columns Control -->
      <div class="section-card">
        <div class="card-header">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="card-icon">
            <rect x="3" y="3" width="7" height="18" rx="1"/>
            <rect x="14" y="3" width="7" height="18" rx="1"/>
          </svg>
          <span>Columns</span>
        </div>
        <div class="button-row">
          @for (col of columnOptions; track col) {
            <button
              type="button"
              class="option-btn"
              [class.active]="config.columnCount === col"
              (click)="setColumns(col)">
              <span class="btn-icon">
                @if (col === 1) {
                  <svg viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="4" width="16" height="16" rx="2"/></svg>
                } @else if (col === 2) {
                  <svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="4" width="7" height="16" rx="1"/><rect x="14" y="4" width="7" height="16" rx="1"/></svg>
                } @else {
                  <svg viewBox="0 0 24 24" fill="currentColor"><rect x="2" y="4" width="5" height="16" rx="1"/><rect x="9.5" y="4" width="5" height="16" rx="1"/><rect x="17" y="4" width="5" height="16" rx="1"/></svg>
                }
              </span>
              <span class="btn-label">{{ col }}</span>
            </button>
          }
        </div>
      </div>

      <!-- Text Alignment Control -->
      <div class="section-card">
        <div class="card-header">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="card-icon">
            <line x1="3" y1="6" x2="21" y2="6"/>
            <line x1="3" y1="12" x2="15" y2="12"/>
            <line x1="3" y1="18" x2="18" y2="18"/>
          </svg>
          <span>Text Alignment</span>
        </div>
        <div class="button-row alignment-row">
          @for (alignment of alignmentOptions; track alignment) {
            <button
              type="button"
              class="option-btn"
              [class.active]="config.textAlignment === alignment"
              (click)="setAlignment(alignment)"
              [title]="alignment">
              <span class="btn-icon">
                @if (alignment === 'left') {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="15" y2="12"/><line x1="3" y1="18" x2="18" y2="18"/></svg>
                } @else if (alignment === 'center') {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="6" y1="12" x2="18" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>
                } @else if (alignment === 'right') {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="9" y1="12" x2="21" y2="12"/><line x1="6" y1="18" x2="21" y2="18"/></svg>
                } @else {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
                }
              </span>
              <span class="btn-label">{{ alignment }}</span>
            </button>
          }
        </div>
      </div>

      <div class="setting-group">
        <label class="checkbox-label">
          <input
            type="checkbox"
            [(ngModel)]="config.cardStyle"
            (ngModelChange)="onConfigChange()">
          <span>Enable Card Style</span>
        </label>
        <small class="help-text">Add borders and background to create a card effect</small>
      </div>

      @if (config.cardStyle) {
        <div class="card-settings">
          <app-color-picker-alpha
            [value]="config.cardBackground"
            [label]="'Card Background Color'"
            [defaultColor]="'rgba(15, 10, 25, 0.6)'"
            [helpText]="''"
            [clearable]="true"
            (valueChange)="onCardBackgroundChange($event)">
          </app-color-picker-alpha>

          <app-color-picker-alpha
            [value]="config.cardBorderColor"
            [label]="'Border Color'"
            [defaultColor]="'rgba(192, 132, 252, 0.3)'"
            [helpText]="''"
            [clearable]="true"
            (valueChange)="onCardBorderColorChange($event)">
          </app-color-picker-alpha>

          <div class="setting-group">
            <label for="card-border-width">Border Width</label>
            <select
              id="card-border-width"
              class="setting-input"
              [(ngModel)]="config.cardBorderWidth"
              (ngModelChange)="onConfigChange()">
              <option value="">None</option>
              <option value="1px">1px</option>
              <option value="2px">2px</option>
              <option value="3px">3px</option>
              <option value="4px">4px</option>
            </select>
          </div>

          <div class="setting-group">
            <label for="card-radius">Border Radius</label>
            <select
              id="card-radius"
              class="setting-input"
              [(ngModel)]="config.cardBorderRadius"
              (ngModelChange)="onConfigChange()">
              <option value="0">None</option>
              <option value="4px">Small (4px)</option>
              <option value="8px">Medium (8px)</option>
              <option value="12px">Large (12px)</option>
              <option value="16px">X-Large (16px)</option>
            </select>
          </div>

          <div class="setting-group">
            <label for="card-padding">Card Padding</label>
            <select
              id="card-padding"
              class="setting-input"
              [(ngModel)]="config.cardPadding"
              (ngModelChange)="onConfigChange()">
              <option value="1rem">Small (1rem)</option>
              <option value="2rem">Medium (2rem)</option>
              <option value="3rem">Large (3rem)</option>
              <option value="4rem">X-Large (4rem)</option>
            </select>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .settings-form {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }

    .setting-group {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;

      label {
        color: var(--light-purple);
        font-size: 0.9rem;
        font-weight: 500;
      }

      .setting-input {
        width: 100%;
        padding: 0.75rem;
        background: rgba(15, 10, 25, 0.6);
        border: 1px solid rgba(192, 132, 252, 0.3);
        border-radius: 6px;
        color: var(--light-purple);
        font-size: 0.95rem;
        font-family: inherit;

        &:focus {
          outline: none;
          border-color: var(--primary-purple);
          background: rgba(15, 10, 25, 0.8);
        }
      }
    }

    textarea.setting-input {
      resize: vertical;
      min-height: 100px;
      font-family: 'Courier New', monospace;
      line-height: 1.6;
    }

    .content-textarea {
      min-height: 200px;
    }

    .help-text {
      color: var(--text-muted);
      font-size: 0.75rem;
      line-height: 1.4;
      margin-top: 0.25rem;
    }

    /* Section Cards */
    .section-card {
      padding: 0.875rem;
      background: linear-gradient(135deg, rgba(20, 10, 35, 0.85), rgba(30, 15, 50, 0.75));
      border: 1px solid rgba(192, 132, 252, 0.3);
      border-radius: 10px;
      margin-bottom: 0.5rem;
      box-shadow: 0 3px 10px rgba(0, 0, 0, 0.2), inset 0 1px 0 rgba(192, 132, 252, 0.1);
    }

    .card-header {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin-bottom: 0.75rem;
      padding-bottom: 0.5rem;
      border-bottom: 1px solid rgba(192, 132, 252, 0.15);

      .card-icon {
        width: 16px;
        height: 16px;
        color: var(--primary-purple);
        opacity: 0.8;
      }

      span {
        font-size: 0.75rem;
        font-weight: 600;
        color: var(--light-purple);
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }
    }

    .button-row {
      display: flex;
      gap: 0.5rem;

      &.alignment-row {
        gap: 0.35rem;
      }
    }

    .option-btn {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.35rem;
      padding: 0.75rem 0.5rem;
      background: rgba(15, 10, 25, 0.5);
      border: 1px solid rgba(192, 132, 252, 0.2);
      border-radius: 8px;
      color: var(--text-muted);
      cursor: pointer;
      transition: all 0.2s ease;

      .btn-icon {
        width: 24px;
        height: 24px;
        display: flex;
        align-items: center;
        justify-content: center;
        opacity: 0.6;
        transition: opacity 0.2s;

        svg {
          width: 100%;
          height: 100%;
        }
      }

      .btn-label {
        font-size: 0.7rem;
        font-weight: 600;
        text-transform: capitalize;
        letter-spacing: 0.3px;
      }

      &:hover {
        background: rgba(192, 132, 252, 0.15);
        border-color: rgba(192, 132, 252, 0.4);
        color: var(--light-purple);

        .btn-icon {
          opacity: 0.8;
        }
      }

      &.active {
        background: linear-gradient(135deg, rgba(139, 92, 246, 0.3), rgba(168, 85, 247, 0.2));
        border-color: var(--primary-purple);
        color: var(--light-purple);
        box-shadow: 0 2px 8px rgba(139, 92, 246, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.1);

        .btn-icon {
          opacity: 1;
          color: var(--primary-purple);
        }

        .btn-label {
          color: white;
        }
      }
    }

    .checkbox-label {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      cursor: pointer;
      color: var(--light-purple);
      font-size: 0.95rem;

      input[type="checkbox"] {
        cursor: pointer;
        width: 18px;
        height: 18px;
      }
    }

    .card-settings {
      display: flex;
      flex-direction: column;
      gap: 1rem;
      padding: 1rem;
      background: rgba(192, 132, 252, 0.05);
      border: 1px solid rgba(192, 132, 252, 0.2);
      border-radius: 8px;
      margin-top: 0.5rem;
    }
  `]
})
export class TextContentBlockSettingsComponent {
  block = input.required<ContentBlock>();
  blockChange = output<ContentBlock>();

  config!: TextContentBlockConfig;
  columnOptions: (1 | 2 | 3)[] = [1, 2, 3];
  alignmentOptions: ('left' | 'center' | 'right' | 'justify')[] = ['left', 'center', 'right', 'justify'];

  constructor() {
    effect(() => {
      const block = this.block();
      this.config = { ...block.config } as TextContentBlockConfig;
    });
  }

  onConfigChange() {
    const updatedBlock: ContentBlock = {
      ...this.block(),
      config: this.config,
      updatedAt: new Date()
    };
    this.blockChange.emit(updatedBlock);
  }

  onCardBackgroundChange(color: string | undefined) {
    this.config.cardBackground = color;
    this.onConfigChange();
  }

  onCardBorderColorChange(color: string | undefined) {
    this.config.cardBorderColor = color;
    this.onConfigChange();
  }

  setColumns(count: 1 | 2 | 3) {
    this.config.columnCount = count;
    this.onConfigChange();
  }

  setAlignment(alignment: 'left' | 'center' | 'right' | 'justify') {
    this.config.textAlignment = alignment;
    this.onConfigChange();
  }
}
