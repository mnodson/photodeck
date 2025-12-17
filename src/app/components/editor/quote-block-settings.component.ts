import { Component, input, output, effect, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ContentBlock, QuoteBlockConfig } from '../../models/page-layout.model';

@Component({
  selector: 'app-quote-block-settings',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="block-settings-form">
      <h4>Quote Settings</h4>

      <div class="setting-group">
        <label>Quote Text</label>
        <textarea
          class="setting-textarea"
          [(ngModel)]="config.quote"
          (ngModelChange)="emitChanges()"
          placeholder="Enter your quote..."
          rows="4"></textarea>
      </div>

      <div class="setting-group">
        <label>Author Name</label>
        <input
          type="text"
          class="setting-input"
          [(ngModel)]="config.author"
          (ngModelChange)="emitChanges()"
          placeholder="John Doe">
      </div>

      <div class="setting-group">
        <label>Author Title/Company</label>
        <input
          type="text"
          class="setting-input"
          [(ngModel)]="config.authorTitle"
          (ngModelChange)="emitChanges()"
          placeholder="CEO, Company Name">
      </div>

      <div class="setting-group">
        <label>Author Image URL (Optional)</label>
        <input
          type="text"
          class="setting-input"
          [(ngModel)]="config.authorImageUrl"
          (ngModelChange)="emitChanges()"
          placeholder="https://...">
        <small class="help-text">
          URL to author's profile photo
        </small>
      </div>

      <div class="setting-group">
        <label>Quote Style</label>
        <select
          class="setting-select"
          [(ngModel)]="config.quoteStyle"
          (ngModelChange)="emitChanges()">
          <option value="default">Default</option>
          <option value="bordered">Bordered (Left accent)</option>
          <option value="highlighted">Highlighted (Background)</option>
        </select>
      </div>

      <div class="setting-group">
        <label>Alignment</label>
        <div class="alignment-selector">
          <button
            class="align-btn"
            [class.active]="config.alignment === 'left'"
            (click)="setAlignment('left')"
            title="Align Left">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="17" y1="10" x2="3" y2="10"></line>
              <line x1="21" y1="6" x2="3" y2="6"></line>
              <line x1="21" y1="14" x2="3" y2="14"></line>
              <line x1="17" y1="18" x2="3" y2="18"></line>
            </svg>
          </button>
          <button
            class="align-btn"
            [class.active]="config.alignment === 'center'"
            (click)="setAlignment('center')"
            title="Align Center">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="10" x2="6" y2="10"></line>
              <line x1="21" y1="6" x2="3" y2="6"></line>
              <line x1="21" y1="14" x2="3" y2="14"></line>
              <line x1="18" y1="18" x2="6" y2="18"></line>
            </svg>
          </button>
          <button
            class="align-btn"
            [class.active]="config.alignment === 'right'"
            (click)="setAlignment('right')"
            title="Align Right">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="21" y1="10" x2="7" y2="10"></line>
              <line x1="21" y1="6" x2="3" y2="6"></line>
              <line x1="21" y1="14" x2="3" y2="14"></line>
              <line x1="21" y1="18" x2="7" y2="18"></line>
            </svg>
          </button>
        </div>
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
    }

    .alignment-selector {
      display: flex;
      gap: 0.5rem;

      .align-btn {
        flex: 1;
        padding: 0.75rem;
        background: rgba(30, 20, 40, 0.6);
        border: 2px solid rgba(192, 132, 252, 0.2);
        border-radius: 6px;
        color: var(--text-muted);
        cursor: pointer;
        transition: all 0.3s;
        display: flex;
        align-items: center;
        justify-content: center;

        &:hover {
          background: rgba(30, 20, 40, 0.8);
          border-color: rgba(192, 132, 252, 0.4);
          color: var(--light-purple);
        }

        &.active {
          background: var(--gradient-primary);
          border-color: var(--primary-purple);
          color: white;

          svg {
            stroke: white;
          }
        }
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class QuoteBlockSettingsComponent {
  block = input.required<ContentBlock>();
  blockChange = output<ContentBlock>();

  config!: QuoteBlockConfig;

  constructor() {
    effect(() => {
      const block = this.block();
      this.config = { ...block.config } as QuoteBlockConfig;
    });
  }

  setAlignment(alignment: 'left' | 'center' | 'right') {
    this.config.alignment = alignment;
    this.emitChanges();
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
