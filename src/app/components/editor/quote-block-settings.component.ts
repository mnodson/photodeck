import { Component, input, output, effect, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ContentBlock, QuoteBlockConfig } from '../../models/page-layout.model';

@Component({
  selector: 'app-quote-block-settings',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="settings-form">
      <!-- Quote Content Section -->
      <div class="section-card">
        <div class="section-label">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V21c0 0 0 0 0 0z"/>
            <path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 0 0 0 0 0z"/>
          </svg>
          <span>Quote</span>
        </div>
        <div class="setting-group">
          <label>Quote Text</label>
          <textarea
            class="setting-input"
            [(ngModel)]="config.quote"
            (ngModelChange)="emitChanges()"
            placeholder="Enter your quote..."
            rows="3"></textarea>
        </div>
      </div>

      <!-- Author Section -->
      <div class="section-card">
        <div class="section-label">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
            <circle cx="12" cy="7" r="4"/>
          </svg>
          <span>Author</span>
        </div>
        <div class="setting-group">
          <label>Name</label>
          <input
            type="text"
            class="setting-input"
            [(ngModel)]="config.author"
            (ngModelChange)="emitChanges()"
            placeholder="John Doe">
        </div>
        <div class="setting-group">
          <label>Title/Company</label>
          <input
            type="text"
            class="setting-input"
            [(ngModel)]="config.authorTitle"
            (ngModelChange)="emitChanges()"
            placeholder="CEO, Company Name">
        </div>
        <div class="setting-group">
          <label>Image URL (Optional)</label>
          <input
            type="text"
            class="setting-input"
            [(ngModel)]="config.authorImageUrl"
            (ngModelChange)="emitChanges()"
            placeholder="https://...">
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
          <label>Quote Style</label>
          <div class="button-group">
            <button type="button" class="option-btn" [class.active]="config.quoteStyle === 'default'" (click)="config.quoteStyle = 'default'; emitChanges()">Default</button>
            <button type="button" class="option-btn" [class.active]="config.quoteStyle === 'bordered'" (click)="config.quoteStyle = 'bordered'; emitChanges()">Bordered</button>
            <button type="button" class="option-btn" [class.active]="config.quoteStyle === 'highlighted'" (click)="config.quoteStyle = 'highlighted'; emitChanges()">Highlight</button>
          </div>
        </div>
        <div class="setting-group">
          <label>Alignment</label>
          <div class="button-group">
            <button type="button" class="option-btn icon-btn" [class.active]="config.alignment === 'left'" (click)="setAlignment('left')" title="Left">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="17" y1="10" x2="3" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="17" y1="18" x2="3" y2="18"/></svg>
            </button>
            <button type="button" class="option-btn icon-btn" [class.active]="config.alignment === 'center'" (click)="setAlignment('center')" title="Center">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="10" x2="6" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="18" y1="18" x2="6" y2="18"/></svg>
            </button>
            <button type="button" class="option-btn icon-btn" [class.active]="config.alignment === 'right'" (click)="setAlignment('right')" title="Right">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="21" y1="10" x2="7" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="21" y1="18" x2="7" y2="18"/></svg>
            </button>
          </div>
        </div>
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

      .setting-input {
        width: 100%;
        padding: 0.6rem 0.75rem;
        background: rgba(15, 10, 25, 0.6);
        border: 1px solid rgba(192, 132, 252, 0.2);
        border-radius: 6px;
        color: var(--light-purple);
        font-size: 0.9rem;
        font-family: inherit;
        resize: vertical;

        &:focus {
          outline: none;
          border-color: var(--primary-purple);
          background: rgba(15, 10, 25, 0.8);
        }

        &::placeholder { color: rgba(184, 169, 209, 0.4); }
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

      &:hover {
        background: rgba(192, 132, 252, 0.1);
        color: var(--light-purple);
      }

      &.active {
        background: var(--primary-purple);
        color: white;
      }

      &.icon-btn {
        padding: 0.5rem;
        display: flex;
        align-items: center;
        justify-content: center;

        svg {
          width: 16px;
          height: 16px;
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
