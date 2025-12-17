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

      <div class="setting-group">
        <label>Columns</label>
        <div class="radio-group">
          @for (col of columnOptions; track col) {
            <label class="radio-option">
              <input
                type="radio"
                name="columns"
                [value]="col"
                [(ngModel)]="config.columnCount"
                (ngModelChange)="onConfigChange()">
              <span>{{ col }} Column{{ col > 1 ? 's' : '' }}</span>
            </label>
          }
        </div>
      </div>

      <div class="setting-group">
        <label>Text Alignment</label>
        <div class="radio-group">
          @for (alignment of alignmentOptions; track alignment) {
            <label class="radio-option">
              <input
                type="radio"
                name="alignment"
                [value]="alignment"
                [(ngModel)]="config.textAlignment"
                (ngModelChange)="onConfigChange()">
              <span>{{ alignment }}</span>
            </label>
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

    .radio-group {
      display: flex;
      gap: 1rem;
      flex-wrap: wrap;

      .radio-option {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        cursor: pointer;

        input[type="radio"] {
          cursor: pointer;
        }

        span {
          color: var(--light-purple);
          font-size: 0.9rem;
          text-transform: capitalize;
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
  columnOptions = [1, 2, 3];
  alignmentOptions = ['left', 'center', 'right', 'justify'];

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
}
