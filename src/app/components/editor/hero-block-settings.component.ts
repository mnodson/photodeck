import { Component, input, output, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ContentBlock, HeroBlockConfig } from '../../models/page-layout.model';
import { AssetSelectorComponent } from '../asset-selector/asset-selector.component';

/**
 * Hero Block Settings Component
 * Form controls for editing hero block content
 */
@Component({
  selector: 'app-hero-block-settings',
  imports: [CommonModule, FormsModule, AssetSelectorComponent],
  template: `
    <div class="settings-form">
      <div class="setting-group">
        <label for="hero-title">Title</label>
        <input
          id="hero-title"
          type="text"
          class="setting-input"
          [(ngModel)]="config.title"
          (ngModelChange)="onConfigChange()"
          placeholder="Enter hero title">
      </div>

      <div class="setting-group">
        <label for="hero-subtitle">Subtitle</label>
        <textarea
          id="hero-subtitle"
          class="setting-input"
          rows="3"
          [(ngModel)]="config.subtitle"
          (ngModelChange)="onConfigChange()"
          placeholder="Enter hero subtitle"></textarea>
      </div>

      <div class="setting-group">
        <label for="hero-image">Background Image URL</label>
        <div class="input-with-button">
          <input
            id="hero-image"
            type="text"
            class="setting-input"
            [(ngModel)]="config.backgroundImageUrl"
            (ngModelChange)="onConfigChange()"
            placeholder="https://example.com/image.jpg">
          <button
            type="button"
            class="btn-asset-picker"
            (click)="openAssetSelector()"
            title="Select from asset library">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
              <circle cx="8.5" cy="8.5" r="1.5"></circle>
              <polyline points="21 15 16 10 5 21"></polyline>
            </svg>
          </button>
        </div>
        <small class="help-text">Enter a URL or select from asset library</small>
      </div>

      <div class="setting-group">
        <label>Height</label>
        <div class="radio-group">
          @for (height of heightOptions; track height) {
            <label class="radio-option">
              <input
                type="radio"
                name="height"
                [value]="height"
                [(ngModel)]="config.height"
                (ngModelChange)="onConfigChange()">
              <span>{{ height }}</span>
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
        <label>Call-to-Action Buttons</label>
        <div class="buttons-list">
          @if (config.buttons) {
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
          }
        </div>
        @if (!config.buttons || config.buttons.length < 2) {
          <button
            type="button"
            class="btn-secondary btn-small"
            (click)="addButton()">
            + Add Button
          </button>
        }
      </div>
    </div>

    @if (showAssetSelector()) {
      <app-asset-selector
        (assetSelected)="onAssetSelected($event)"
        (cancelled)="closeAssetSelector()" />
    }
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
        min-height: 80px;
      }

      .help-text {
        color: var(--text-muted);
        font-size: 0.8rem;
      }

      .input-with-button {
        display: flex;
        gap: 0.5rem;

        .setting-input {
          flex: 1;
        }

        .btn-asset-picker {
          padding: 0.75rem;
          background: rgba(192, 132, 252, 0.1);
          border: 1px solid rgba(192, 132, 252, 0.3);
          border-radius: 6px;
          color: var(--primary-purple);
          cursor: pointer;
          transition: all 0.3s;
          display: flex;
          align-items: center;
          justify-content: center;

          &:hover {
            background: rgba(192, 132, 252, 0.2);
            border-color: var(--primary-purple);
          }

          svg {
            display: block;
          }
        }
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
export class HeroBlockSettingsComponent {
  block = input.required<ContentBlock>();
  blockChange = output<ContentBlock>();

  config!: HeroBlockConfig;
  heightOptions = ['small', 'medium', 'large', 'fullscreen'];
  alignmentOptions = ['left', 'center', 'right'];
  showAssetSelector = signal(false);

  constructor() {
    effect(() => {
      const block = this.block();
      this.config = { ...block.config } as HeroBlockConfig;
      // Initialize buttons array if undefined
      if (!this.config.buttons) {
        this.config.buttons = [];
      }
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
    if (!this.config.buttons) {
      this.config.buttons = [];
    }
    this.config.buttons.push({
      id: crypto.randomUUID(),
      text: 'New Button',
      url: '#',
      style: 'primary'
    });
    this.onConfigChange();
  }

  removeButton(index: number) {
    if (this.config.buttons) {
      this.config.buttons.splice(index, 1);
      this.onConfigChange();
    }
  }

  openAssetSelector() {
    this.showAssetSelector.set(true);
  }

  closeAssetSelector() {
    this.showAssetSelector.set(false);
  }

  onAssetSelected(url: string) {
    this.config.backgroundImageUrl = url;
    this.onConfigChange();
    this.closeAssetSelector();
  }
}
