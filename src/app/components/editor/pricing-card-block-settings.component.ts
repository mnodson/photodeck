import { Component, input, output, effect, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ContentBlock, PricingCardBlockConfig, PricingFeature } from '../../models/page-layout.model';

@Component({
  selector: 'app-pricing-card-block-settings',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="block-settings-form">
      <h4>Pricing Card Settings</h4>

      <div class="setting-group">
        <label>Package Name</label>
        <input
          type="text"
          class="setting-input"
          [(ngModel)]="config.packageName"
          (ngModelChange)="emitChanges()"
          placeholder="Basic Package">
      </div>

      <div class="setting-group">
        <label>Price</label>
        <input
          type="number"
          class="setting-input"
          [(ngModel)]="config.price"
          (ngModelChange)="emitChanges()"
          placeholder="299"
          min="0"
          step="1">
        <small class="help-text">
          Price in USD (currency symbol will be displayed as $)
        </small>
      </div>

      <div class="setting-group">
        <label>Package ID</label>
        <div class="package-id-display">
          <code class="package-id-value">{{ config.packageId }}</code>
          <small class="help-text">
            Auto-generated unique ID used for promotion targeting
          </small>
        </div>
      </div>

      <div class="setting-group">
        <label>Description</label>
        <textarea
          class="setting-textarea"
          [(ngModel)]="config.description"
          (ngModelChange)="emitChanges()"
          placeholder="Perfect for getting started"
          rows="2"></textarea>
      </div>

      <div class="setting-group">
        <label>Badge (Optional)</label>
        <input
          type="text"
          class="setting-input"
          [(ngModel)]="config.badge"
          (ngModelChange)="emitChanges()"
          placeholder="Popular">
        <small class="help-text">
          Leave empty for no badge
        </small>
      </div>

      <div class="setting-group">
        <label>
          <input
            type="checkbox"
            [(ngModel)]="config.isHighlighted"
            (ngModelChange)="emitChanges()">
          Highlight this card
        </label>
        <small class="help-text">
          Make this card stand out with special styling
        </small>
      </div>

      <div class="setting-group">
        <label>Card Style</label>
        <select
          class="setting-select"
          [(ngModel)]="config.cardStyle"
          (ngModelChange)="emitChanges()">
          <option value="default">Default</option>
          <option value="highlighted">Highlighted</option>
          <option value="minimal">Minimal</option>
        </select>
      </div>

      <div class="setting-group">
        <label>Features</label>
        <div class="features-list">
          @for (feature of getSortedFeatures(); track feature.id; let i = $index) {
            <div class="feature-item">
              <div class="feature-controls">
                <input
                  type="text"
                  class="feature-input"
                  [(ngModel)]="feature.text"
                  (ngModelChange)="emitChanges()"
                  placeholder="Feature description">
                <button
                  type="button"
                  class="btn-icon btn-danger"
                  (click)="removeFeature(i)"
                  title="Remove feature">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                  </svg>
                </button>
              </div>
            </div>
          }
        </div>
        <button
          type="button"
          class="btn-secondary btn-small"
          (click)="addFeature()">
          + Add Feature
        </button>
      </div>

      <div class="setting-group">
        <label>Button Text</label>
        <input
          type="text"
          class="setting-input"
          [(ngModel)]="config.buttonText"
          (ngModelChange)="emitChanges()"
          placeholder="Get Started">
      </div>

      <div class="setting-group">
        <label>Button URL</label>
        <input
          type="text"
          class="setting-input"
          [(ngModel)]="config.buttonUrl"
          (ngModelChange)="emitChanges()"
          placeholder="https://...">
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

        input[type="checkbox"] {
          margin-right: 0.5rem;
        }
      }

      .setting-input,
      .setting-textarea,
      .setting-select {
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

      .setting-textarea {
        resize: vertical;
        font-family: inherit;
        line-height: 1.5;
      }

      .help-text {
        display: block;
        color: var(--text-muted);
        font-size: 0.75rem;
        margin-top: 0.5rem;
        line-height: 1.4;
      }

      .package-id-display {
        background: rgba(15, 10, 25, 0.4);
        border: 1px solid rgba(192, 132, 252, 0.15);
        border-radius: 6px;
        padding: 0.75rem;

        .package-id-value {
          display: block;
          font-family: 'Courier New', monospace;
          font-size: 0.8rem;
          color: var(--primary-purple);
          background: rgba(192, 132, 252, 0.1);
          padding: 0.5rem;
          border-radius: 4px;
          word-break: break-all;
          margin-bottom: 0.5rem;
        }
      }
    }

    .features-list {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      margin-bottom: 0.75rem;
    }

    .feature-item {
      background: rgba(15, 10, 25, 0.4);
      border: 1px solid rgba(192, 132, 252, 0.15);
      border-radius: 8px;
      padding: 0.75rem;
    }

    .feature-controls {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .checkbox-label {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      color: var(--text-muted);
      font-size: 0.85rem;
      cursor: pointer;

      input[type="checkbox"] {
        cursor: pointer;
      }
    }

    .feature-input {
      flex: 1;
      padding: 0.5rem;
      background: rgba(15, 10, 25, 0.6);
      border: 1px solid rgba(192, 132, 252, 0.3);
      border-radius: 6px;
      color: var(--light-purple);
      font-size: 0.9rem;

      &:focus {
        outline: none;
        border-color: var(--primary-purple);
      }

      &::placeholder {
        color: var(--text-muted);
        opacity: 0.5;
      }
    }

    .btn-secondary {
      width: 100%;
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
      align-self: flex-end;

      &:hover {
        background: rgba(192, 132, 252, 0.1);
        color: var(--light-purple);
      }

      &.btn-danger:hover {
        background: rgba(239, 68, 68, 0.1);
        color: #ef4444;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PricingCardBlockSettingsComponent {
  block = input.required<ContentBlock>();
  blockChange = output<ContentBlock>();

  config!: PricingCardBlockConfig;

  constructor() {
    effect(() => {
      const block = this.block();
      this.config = { ...block.config } as PricingCardBlockConfig;
      // Ensure features is an array
      if (!this.config.features) {
        this.config.features = [];
      }
    });
  }

  getSortedFeatures(): PricingFeature[] {
    return [...this.config.features].sort((a, b) => a.order - b.order);
  }

  addFeature() {
    const newFeature: PricingFeature = {
      id: crypto.randomUUID(),
      text: 'New Feature',
      order: this.config.features.length
    };
    this.config.features.push(newFeature);
    this.emitChanges();
  }

  removeFeature(index: number) {
    const sortedFeatures = this.getSortedFeatures();
    const featureToRemove = sortedFeatures[index];
    const originalIndex = this.config.features.findIndex(f => f.id === featureToRemove.id);
    if (originalIndex !== -1) {
      this.config.features.splice(originalIndex, 1);
      // Reorder remaining features
      this.config.features.forEach((f, i) => f.order = i);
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
