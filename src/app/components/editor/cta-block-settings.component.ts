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
      <!-- Content Section -->
      <div class="section-card">
        <div class="section-label">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
          </svg>
          <span>Content</span>
        </div>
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
            rows="3"
            [(ngModel)]="config.message"
            (ngModelChange)="onConfigChange()"
            placeholder="Enter your call-to-action message"></textarea>
        </div>
      </div>

      <!-- Style Section -->
      <div class="section-card">
        <div class="section-label">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/>
            <path d="m16 12-4-4-4 4M12 16V8"/>
          </svg>
          <span>Style</span>
        </div>
        <div class="setting-group">
          <label>Alignment</label>
          <div class="button-group">
            @for (alignment of alignmentOptions; track alignment) {
              <button
                type="button"
                class="option-btn"
                [class.active]="config.textAlignment === alignment"
                (click)="setAlignment(alignment)">
                {{ alignment }}
              </button>
            }
          </div>
        </div>
        <div class="setting-group">
          <label>Background</label>
          <div class="button-group">
            <button type="button" class="option-btn" [class.active]="config.backgroundStyle === 'solid'" (click)="config.backgroundStyle = 'solid'; onConfigChange()">Solid</button>
            <button type="button" class="option-btn" [class.active]="config.backgroundStyle === 'gradient'" (click)="config.backgroundStyle = 'gradient'; onConfigChange()">Gradient</button>
            <button type="button" class="option-btn" [class.active]="config.backgroundStyle === 'image'" (click)="config.backgroundStyle = 'image'; onConfigChange()">Image</button>
          </div>
        </div>
        @if (config.backgroundStyle === 'image') {
          <div class="setting-group">
            <label>Image URL</label>
            <input
              type="text"
              class="setting-input"
              [(ngModel)]="config.backgroundImageUrl"
              (ngModelChange)="onConfigChange()"
              placeholder="https://example.com/image.jpg">
          </div>
        }
      </div>

      <!-- Buttons Section -->
      <div class="section-card">
        <div class="section-label">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="8" width="18" height="8" rx="2"/>
            <line x1="12" y1="8" x2="12" y2="16"/>
          </svg>
          <span>Buttons</span>
        </div>
        <div class="buttons-list">
          @for (button of config.buttons; track $index; let i = $index) {
            <div class="button-item">
              <div class="button-header">
                <span class="button-number">Button {{ i + 1 }}</span>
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
              <div class="button-inputs">
                <div class="input-group">
                  <label>Text</label>
                  <input
                    type="text"
                    class="setting-input"
                    [(ngModel)]="button.text"
                    (ngModelChange)="onConfigChange()"
                    placeholder="Button text">
                </div>
                <div class="input-group">
                  <label>URL / Route</label>
                  <input
                    type="text"
                    class="setting-input"
                    [(ngModel)]="button.url"
                    (ngModelChange)="onConfigChange()"
                    placeholder="/contact or https://...">
                </div>
                <div class="input-group">
                  <label>Style</label>
                  <select
                    class="setting-input"
                    [(ngModel)]="button.style"
                    (ngModelChange)="onConfigChange()">
                    <option value="primary">Primary</option>
                    <option value="secondary">Secondary</option>
                  </select>
                </div>
              </div>
            </div>
          }
        </div>
        @if (config.buttons.length < 2) {
          <button type="button" class="btn-add" (click)="addButton()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="12" y1="5" x2="12" y2="19"/>
              <line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            Add Button
          </button>
        }
      </div>
    </div>
  `,
  styles: [`
    .settings-form {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .section-card {
      padding: 1rem;
      background: linear-gradient(135deg, rgba(20, 10, 35, 0.85), rgba(30, 15, 50, 0.75));
      border: 1px solid rgba(192, 132, 252, 0.3);
      border-radius: 12px;
      margin-bottom: 0.75rem;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25), inset 0 1px 0 rgba(192, 132, 252, 0.1);

      &:last-child {
        margin-bottom: 0;
      }
    }

    .section-label {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin-bottom: 0.875rem;
      padding-bottom: 0.625rem;
      border-bottom: 1px solid rgba(192, 132, 252, 0.2);

      svg {
        width: 18px;
        height: 18px;
        color: var(--primary-purple);
      }

      span {
        font-size: 0.8rem;
        font-weight: 600;
        color: var(--light-purple);
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }
    }

    .setting-group {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
      margin-bottom: 0.75rem;

      &:last-child { margin-bottom: 0; }

      label {
        color: var(--text-muted);
        font-size: 0.8rem;
        font-weight: 500;
      }
    }

    .setting-input {
      width: 100%;
      padding: 0.6rem 0.75rem;
      background: rgba(15, 10, 25, 0.6);
      border: 1px solid rgba(192, 132, 252, 0.2);
      border-radius: 6px;
      color: var(--light-purple, #e9d5ff);
      font-size: 0.9rem;
      font-family: inherit;
      resize: vertical;
      box-sizing: border-box;

      &:focus {
        outline: none;
        border-color: var(--primary-purple, #a855f7);
        background: rgba(15, 10, 25, 0.8);
      }

      &::placeholder {
        color: rgba(184, 169, 209, 0.4);
      }
    }

    select.setting-input {
      cursor: pointer;
      appearance: none;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23c084fc' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E");
      background-repeat: no-repeat;
      background-position: right 0.75rem center;
      padding-right: 2.5rem;

      option {
        background: #1a0a2e;
        color: #e9d5ff;
        padding: 0.5rem;
      }
    }

    .button-group {
      display: flex;
      gap: 0.25rem;
      background: rgba(15, 10, 25, 0.5);
      padding: 0.2rem;
      border-radius: 6px;
    }

    .option-btn {
      flex: 1;
      padding: 0.4rem 0.5rem;
      background: transparent;
      border: none;
      border-radius: 4px;
      color: var(--text-muted);
      font-size: 0.75rem;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.15s;
      text-transform: capitalize;

      &:hover {
        background: rgba(192, 132, 252, 0.1);
        color: var(--light-purple);
      }

      &.active {
        background: var(--primary-purple);
        color: white;
      }
    }

    .buttons-list {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      margin-bottom: 0.5rem;
    }

    .button-item {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      padding: 0.75rem;
      background: rgba(15, 10, 25, 0.4);
      border: 1px solid rgba(192, 132, 252, 0.15);
      border-radius: 8px;

      .button-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding-bottom: 0.5rem;
        border-bottom: 1px solid rgba(192, 132, 252, 0.1);

        .button-number {
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--primary-purple);
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
      }

      .button-inputs {
        display: flex;
        flex-direction: column;
        gap: 0.6rem;
      }

      .input-group {
        display: flex;
        flex-direction: column;
        gap: 0.3rem;

        label {
          font-size: 0.7rem;
          font-weight: 500;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.3px;
        }
      }
    }

    .btn-add {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.4rem;
      width: 100%;
      padding: 0.5rem;
      background: transparent;
      color: var(--text-muted);
      border: 1px dashed rgba(192, 132, 252, 0.3);
      border-radius: 6px;
      cursor: pointer;
      font-size: 0.8rem;
      font-weight: 500;
      transition: all 0.2s;

      svg { width: 14px; height: 14px; }

      &:hover {
        background: rgba(192, 132, 252, 0.1);
        border-color: var(--primary-purple);
        color: var(--light-purple);
      }
    }

    .btn-icon {
      padding: 0.4rem;
      background: transparent;
      border: none;
      color: var(--text-muted);
      cursor: pointer;
      border-radius: 4px;
      transition: all 0.2s;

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

  setAlignment(alignment: string) {
    this.config.textAlignment = alignment as 'left' | 'center' | 'right';
    this.onConfigChange();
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
