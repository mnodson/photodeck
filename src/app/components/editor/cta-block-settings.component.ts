import { Component, input, output, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ContentBlock, CTABlockConfig } from '../../models/page-layout.model';

/**
 * CTA Block Settings Component
 * Form controls for editing call-to-action block
 */
@Component({
  selector: 'app-cta-block-settings',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="settings-form">
      <div class="setting-group">
        <label for="cta-heading">Heading</label>
        <input
          id="cta-heading"
          type="text"
          class="setting-input"
          [(ngModel)]="config.heading"
          (ngModelChange)="onConfigChange()"
          placeholder="Enter heading">
      </div>

      <div class="setting-group">
        <label for="cta-message">Message</label>
        <textarea
          id="cta-message"
          class="setting-input"
          rows="4"
          [(ngModel)]="config.message"
          (ngModelChange)="onConfigChange()"
          placeholder="Enter your call-to-action message"></textarea>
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
        <label>Background Style</label>
        <select
          class="setting-input"
          [(ngModel)]="config.backgroundStyle"
          (ngModelChange)="onConfigChange()">
          <option value="solid">Solid Color</option>
          <option value="gradient">Gradient</option>
          <option value="image">Image</option>
        </select>
      </div>

      @if (config.backgroundStyle === 'image') {
        <div class="setting-group">
          <label for="cta-bg-image">Background Image URL</label>
          <input
            id="cta-bg-image"
            type="text"
            class="setting-input"
            [(ngModel)]="config.backgroundImageUrl"
            (ngModelChange)="onConfigChange()"
            placeholder="https://example.com/image.jpg">
        </div>
      }

      <div class="setting-group">
        <label>Buttons</label>
        <div class="buttons-list">
          @for (button of config.buttons; track $index; let i = $index) {
            <div class="button-item">
              <div class="button-inputs">
                <input
                  type="text"
                  class="setting-input"
                  [(ngModel)]="button.text"
                  (ngModelChange)="onConfigChange()"
                  placeholder="Button text">
                <input
                  type="text"
                  class="setting-input"
                  [(ngModel)]="button.url"
                  (ngModelChange)="onConfigChange()"
                  placeholder="Button URL">
                <select
                  class="setting-input"
                  [(ngModel)]="button.style"
                  (ngModelChange)="onConfigChange()">
                  <option value="primary">Primary</option>
                  <option value="secondary">Secondary</option>
                </select>
              </div>
              <button
                type="button"
                class="btn-icon btn-danger"
                (click)="removeButton(i)"
                title="Remove button">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
          }
        </div>
        @if (config.buttons.length < 2) {
          <button
            type="button"
            class="btn-secondary btn-small"
            (click)="addButton()">
            + Add Button
          </button>
        }
      </div>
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

        &::placeholder {
          color: rgba(184, 169, 209, 0.5);
        }
      }

      textarea.setting-input {
        resize: vertical;
        min-height: 100px;
      }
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

    .buttons-list {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      margin-bottom: 0.5rem;
    }

    .button-item {
      display: flex;
      gap: 0.5rem;
      align-items: flex-start;

      .button-inputs {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
      }
    }

    .btn-secondary {
      padding: 0.5rem 1rem;
      background: transparent;
      color: var(--light-purple);
      border: 1px solid rgba(192, 132, 252, 0.4);
      border-radius: 6px;
      cursor: pointer;
      font-size: 0.9rem;
      transition: all 0.3s;

      &:hover {
        background: rgba(192, 132, 252, 0.1);
        border-color: var(--primary-purple);
      }

      &.btn-small {
        padding: 0.5rem 0.75rem;
        font-size: 0.85rem;
      }
    }

    .btn-icon {
      padding: 0.5rem;
      background: transparent;
      border: none;
      color: var(--text-muted);
      cursor: pointer;
      border-radius: 4px;
      transition: all 0.3s;

      &:hover {
        background: rgba(192, 132, 252, 0.1);
        color: var(--light-purple);
      }

      &.btn-danger:hover {
        background: rgba(239, 68, 68, 0.1);
        color: #ef4444;
      }
    }
  `]
})
export class CTABlockSettingsComponent {
  block = input.required<ContentBlock>();
  blockChange = output<ContentBlock>();

  config!: CTABlockConfig;
  alignmentOptions = ['left', 'center', 'right'];

  constructor() {
    effect(() => {
      const block = this.block();
      this.config = { ...block.config } as CTABlockConfig;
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

  addButton() {
    this.config.buttons.push({
      id: crypto.randomUUID(),
      text: 'New Button',
      url: '#',
      style: 'primary'
    });
    this.onConfigChange();
  }

  removeButton(index: number) {
    this.config.buttons.splice(index, 1);
    this.onConfigChange();
  }
}
