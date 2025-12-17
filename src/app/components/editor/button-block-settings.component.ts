import { Component, input, output, effect, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ContentBlock, ButtonBlockConfig } from '../../models/page-layout.model';
import { PageLayoutService } from '../../services/page-layout.service';

@Component({
  selector: 'app-button-block-settings',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="block-settings-form">
      <h4>Button Settings</h4>

      <!-- Button Text -->
      <div class="setting-group">
        <label>Button Text</label>
        <input
          type="text"
          class="setting-input"
          [(ngModel)]="config.text"
          (ngModelChange)="emitChanges()"
          placeholder="Enter button text">
      </div>

      <!-- Button Variant -->
      <div class="setting-group">
        <label>Style Variant</label>
        <div class="variant-selector">
          <button
            class="variant-btn"
            [class.active]="config.variant === 'primary'"
            (click)="setVariant('primary')">
            <span class="variant-preview primary"></span>
            Primary
          </button>
          <button
            class="variant-btn"
            [class.active]="config.variant === 'secondary'"
            (click)="setVariant('secondary')">
            <span class="variant-preview secondary"></span>
            Secondary
          </button>
          <button
            class="variant-btn"
            [class.active]="config.variant === 'outline'"
            (click)="setVariant('outline')">
            <span class="variant-preview outline"></span>
            Outline
          </button>
          <button
            class="variant-btn"
            [class.active]="config.variant === 'ghost'"
            (click)="setVariant('ghost')">
            <span class="variant-preview ghost"></span>
            Ghost
          </button>
        </div>
      </div>

      <!-- Button Size -->
      <div class="setting-group">
        <label>Size</label>
        <div class="size-selector">
          <button
            class="size-btn"
            [class.active]="config.size === 'small'"
            (click)="setSize('small')">
            Small
          </button>
          <button
            class="size-btn"
            [class.active]="config.size === 'medium'"
            (click)="setSize('medium')">
            Medium
          </button>
          <button
            class="size-btn"
            [class.active]="config.size === 'large'"
            (click)="setSize('large')">
            Large
          </button>
        </div>
      </div>

      <!-- Full Width Toggle -->
      <div class="setting-group">
        <label class="checkbox-label">
          <input
            type="checkbox"
            [(ngModel)]="config.fullWidth"
            (ngModelChange)="emitChanges()"
            class="setting-checkbox">
          <span>Full Width</span>
        </label>
        <small class="help-text">Make button span the full container width</small>
      </div>

      <!-- Button Alignment (only shown when not full width) -->
      @if (!config.fullWidth) {
        <div class="setting-group">
          <label>Button Position</label>
          <div class="alignment-selector">
            <button
              class="align-btn"
              [class.active]="config.buttonAlign === 'left'"
              (click)="setButtonAlign('left')"
              title="Align left">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="3" y1="6" x2="21" y2="6"></line>
                <line x1="3" y1="12" x2="15" y2="12"></line>
                <line x1="3" y1="18" x2="18" y2="18"></line>
              </svg>
            </button>
            <button
              class="align-btn"
              [class.active]="config.buttonAlign === 'center' || !config.buttonAlign"
              (click)="setButtonAlign('center')"
              title="Align center">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="3" y1="6" x2="21" y2="6"></line>
                <line x1="7" y1="12" x2="17" y2="12"></line>
                <line x1="5" y1="18" x2="19" y2="18"></line>
              </svg>
            </button>
            <button
              class="align-btn"
              [class.active]="config.buttonAlign === 'right'"
              (click)="setButtonAlign('right')"
              title="Align right">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="3" y1="6" x2="21" y2="6"></line>
                <line x1="9" y1="12" x2="21" y2="12"></line>
                <line x1="6" y1="18" x2="21" y2="18"></line>
              </svg>
            </button>
          </div>
          <small class="help-text">Position of button within this block</small>
        </div>
      }

      <div class="settings-divider"></div>

      <!-- Link Settings -->
      <h4>Link Settings</h4>

      <!-- Link Type -->
      <div class="setting-group">
        <label>Link Type</label>
        <div class="link-type-selector">
          <button
            class="link-type-btn"
            [class.active]="config.linkType === 'page'"
            (click)="setLinkType('page')">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
              <polyline points="9 22 9 12 15 12 15 22"></polyline>
            </svg>
            Page
          </button>
          <button
            class="link-type-btn"
            [class.active]="config.linkType === 'url'"
            (click)="setLinkType('url')">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
              <polyline points="15 3 21 3 21 9"></polyline>
              <line x1="10" y1="14" x2="21" y2="3"></line>
            </svg>
            URL
          </button>
          <button
            class="link-type-btn"
            [class.active]="config.linkType === 'anchor'"
            (click)="setLinkType('anchor')">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="5" r="3"></circle>
              <line x1="12" y1="22" x2="12" y2="8"></line>
              <path d="M5 12H2a10 10 0 0 0 20 0h-3"></path>
            </svg>
            Anchor
          </button>
        </div>
      </div>

      <!-- Page Route (shown when linkType is 'page') -->
      @if (config.linkType === 'page') {
        <div class="setting-group">
          <label>Page Route</label>
          <select
            class="setting-select"
            [(ngModel)]="config.pageRoute"
            (ngModelChange)="emitChanges()">
            <optgroup label="Core Pages">
              @for (page of corePages; track page.route) {
                <option [value]="page.route">{{ page.title }}</option>
              }
            </optgroup>
            @if (customPages().length > 0) {
              <optgroup label="Custom Pages">
                @for (page of customPages(); track page.slug) {
                  <option [value]="'/' + page.slug">{{ page.title }}</option>
                }
              </optgroup>
            }
          </select>
          <small class="help-text">Select a page to link to</small>
        </div>
      }

      <!-- External URL (shown when linkType is 'url') -->
      @if (config.linkType === 'url') {
        <div class="setting-group">
          <label>External URL</label>
          <input
            type="url"
            class="setting-input"
            [(ngModel)]="config.externalUrl"
            (ngModelChange)="emitChanges()"
            placeholder="https://example.com">
          <small class="help-text">Full URL including https://</small>
        </div>
      }

      <!-- Anchor ID (shown when linkType is 'anchor') -->
      @if (config.linkType === 'anchor') {
        <div class="setting-group">
          <label>Anchor ID</label>
          <input
            type="text"
            class="setting-input"
            [(ngModel)]="config.anchorId"
            (ngModelChange)="emitChanges()"
            placeholder="section-name">
          <small class="help-text">ID of the element to scroll to (without #)</small>
        </div>
      }

      <!-- Open in New Tab -->
      @if (config.linkType !== 'anchor') {
        <div class="setting-group">
          <label class="checkbox-label">
            <input
              type="checkbox"
              [(ngModel)]="config.openInNewTab"
              (ngModelChange)="emitChanges()"
              class="setting-checkbox">
            <span>Open in New Tab</span>
          </label>
        </div>
      }

      <div class="settings-divider"></div>

      <!-- Icon Settings -->
      <h4>Icon (Optional)</h4>

      <div class="setting-group">
        <label>Icon</label>
        <div class="icon-selector">
          <button
            class="icon-btn"
            [class.active]="config.icon === 'none'"
            (click)="setIcon('none')">
            None
          </button>
          <button
            class="icon-btn"
            [class.active]="config.icon === 'arrow-right'"
            (click)="setIcon('arrow-right')">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="5" y1="12" x2="19" y2="12"></line>
              <polyline points="12 5 19 12 12 19"></polyline>
            </svg>
          </button>
          <button
            class="icon-btn"
            [class.active]="config.icon === 'external-link'"
            (click)="setIcon('external-link')">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
              <polyline points="15 3 21 3 21 9"></polyline>
              <line x1="10" y1="14" x2="21" y2="3"></line>
            </svg>
          </button>
          <button
            class="icon-btn"
            [class.active]="config.icon === 'download'"
            (click)="setIcon('download')">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="7 10 12 15 17 10"></polyline>
              <line x1="12" y1="15" x2="12" y2="3"></line>
            </svg>
          </button>
        </div>
      </div>

      @if (config.icon !== 'none') {
        <div class="setting-group">
          <label>Icon Position</label>
          <div class="position-selector">
            <button
              class="position-btn"
              [class.active]="config.iconPosition === 'left'"
              (click)="setIconPosition('left')">
              Left
            </button>
            <button
              class="position-btn"
              [class.active]="config.iconPosition === 'right'"
              (click)="setIconPosition('right')">
              Right
            </button>
          </div>
        </div>
      }

      <!-- Preview -->
      <div class="preview-box">
        <div class="preview-label">Preview:</div>
        <div class="button-preview">
          <span class="preview-btn" [class]="getPreviewClasses()">
            @if (config.icon !== 'none' && config.iconPosition === 'left') {
              <span class="preview-icon">*</span>
            }
            {{ config.text || 'Button Text' }}
            @if (config.icon !== 'none' && config.iconPosition === 'right') {
              <span class="preview-icon">*</span>
            }
          </span>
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
      margin: 0 0 1rem 0;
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

      .setting-select {
        cursor: pointer;

        option {
          background: #1a1025;
          color: var(--light-purple);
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

    .checkbox-label {
      display: flex !important;
      align-items: center;
      gap: 0.75rem;
      cursor: pointer;

      .setting-checkbox {
        width: 18px;
        height: 18px;
        accent-color: var(--primary-purple);
        cursor: pointer;
      }

      span {
        color: var(--light-purple);
        font-size: 0.9rem;
      }
    }

    .settings-divider {
      height: 1px;
      background: rgba(192, 132, 252, 0.2);
      margin: 1.5rem 0;
    }

    .variant-selector {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 0.5rem;

      .variant-btn {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.6rem 0.75rem;
        background: rgba(30, 20, 40, 0.6);
        border: 2px solid rgba(192, 132, 252, 0.2);
        border-radius: 6px;
        color: var(--text-muted);
        cursor: pointer;
        transition: all 0.3s;
        font-size: 0.85rem;

        &:hover {
          background: rgba(30, 20, 40, 0.8);
          border-color: rgba(192, 132, 252, 0.4);
          color: var(--light-purple);
        }

        &.active {
          background: rgba(139, 92, 246, 0.2);
          border-color: var(--primary-purple);
          color: var(--light-purple);
        }

        .variant-preview {
          width: 16px;
          height: 16px;
          border-radius: 4px;

          &.primary {
            background: linear-gradient(135deg, #8b5cf6, #c084fc);
          }

          &.secondary {
            background: rgba(192, 132, 252, 0.3);
            border: 1px solid rgba(192, 132, 252, 0.5);
          }

          &.outline {
            background: transparent;
            border: 2px solid var(--primary-purple);
          }

          &.ghost {
            background: transparent;
            border: 1px dashed var(--text-muted);
          }
        }
      }
    }

    .size-selector,
    .position-selector {
      display: flex;
      gap: 0.5rem;

      .size-btn,
      .position-btn {
        flex: 1;
        padding: 0.6rem;
        background: rgba(30, 20, 40, 0.6);
        border: 2px solid rgba(192, 132, 252, 0.2);
        border-radius: 6px;
        color: var(--text-muted);
        cursor: pointer;
        transition: all 0.3s;
        font-size: 0.85rem;

        &:hover {
          background: rgba(30, 20, 40, 0.8);
          border-color: rgba(192, 132, 252, 0.4);
          color: var(--light-purple);
        }

        &.active {
          background: rgba(139, 92, 246, 0.2);
          border-color: var(--primary-purple);
          color: var(--light-purple);
        }
      }
    }

    .alignment-selector {
      display: flex;
      gap: 0.5rem;

      .align-btn {
        flex: 1;
        display: flex;
        justify-content: center;
        align-items: center;
        padding: 0.6rem;
        background: rgba(30, 20, 40, 0.6);
        border: 2px solid rgba(192, 132, 252, 0.2);
        border-radius: 6px;
        color: var(--text-muted);
        cursor: pointer;
        transition: all 0.3s;

        &:hover {
          background: rgba(30, 20, 40, 0.8);
          border-color: rgba(192, 132, 252, 0.4);
          color: var(--light-purple);
        }

        &.active {
          background: rgba(139, 92, 246, 0.2);
          border-color: var(--primary-purple);
          color: var(--light-purple);
        }
      }
    }

    .link-type-selector {
      display: flex;
      gap: 0.5rem;

      .link-type-btn {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 0.25rem;
        padding: 0.75rem 0.5rem;
        background: rgba(30, 20, 40, 0.6);
        border: 2px solid rgba(192, 132, 252, 0.2);
        border-radius: 6px;
        color: var(--text-muted);
        cursor: pointer;
        transition: all 0.3s;
        font-size: 0.8rem;

        &:hover {
          background: rgba(30, 20, 40, 0.8);
          border-color: rgba(192, 132, 252, 0.4);
          color: var(--light-purple);
        }

        &.active {
          background: rgba(139, 92, 246, 0.2);
          border-color: var(--primary-purple);
          color: var(--light-purple);
        }
      }
    }

    .icon-selector {
      display: flex;
      gap: 0.5rem;

      .icon-btn {
        flex: 1;
        display: flex;
        justify-content: center;
        align-items: center;
        padding: 0.6rem;
        background: rgba(30, 20, 40, 0.6);
        border: 2px solid rgba(192, 132, 252, 0.2);
        border-radius: 6px;
        color: var(--text-muted);
        cursor: pointer;
        transition: all 0.3s;
        font-size: 0.85rem;

        &:hover {
          background: rgba(30, 20, 40, 0.8);
          border-color: rgba(192, 132, 252, 0.4);
          color: var(--light-purple);
        }

        &.active {
          background: rgba(139, 92, 246, 0.2);
          border-color: var(--primary-purple);
          color: var(--light-purple);
        }
      }
    }

    .preview-box {
      margin-top: 1.5rem;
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

      .button-preview {
        display: flex;
        justify-content: center;
        padding: 0.5rem 0;
      }

      .preview-btn {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.5rem 1rem;
        border-radius: 6px;
        font-size: 0.9rem;

        &.preview-primary {
          background: linear-gradient(135deg, #8b5cf6, #c084fc);
          color: white;
        }

        &.preview-secondary {
          background: rgba(192, 132, 252, 0.2);
          color: var(--light-purple);
          border: 1px solid rgba(192, 132, 252, 0.3);
        }

        &.preview-outline {
          background: transparent;
          color: var(--primary-purple);
          border: 2px solid var(--primary-purple);
        }

        &.preview-ghost {
          background: transparent;
          color: var(--light-purple);
        }

        &.preview-small {
          padding: 0.375rem 0.75rem;
          font-size: 0.8rem;
        }

        &.preview-large {
          padding: 0.625rem 1.25rem;
          font-size: 1rem;
        }

        &.preview-full-width {
          width: 100%;
          justify-content: center;
        }

        .preview-icon {
          opacity: 0.7;
        }
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ButtonBlockSettingsComponent {
  block = input.required<ContentBlock>();
  blockChange = output<ContentBlock>();

  private pageLayoutService = inject(PageLayoutService);

  config!: ButtonBlockConfig;

  // Core pages that are always available (hardcoded routes)
  corePages: Array<{ route: string; title: string }> = [
    { route: '/', title: 'Home' },
    { route: '/about', title: 'About Us' },
    { route: '/packages', title: 'Packages & Pricing' },
    { route: '/contact', title: 'Contact Us' },
    { route: '/gallery', title: 'Gallery' }
  ];

  // Custom pages loaded from the database (using signal for change detection)
  customPages = signal<Array<{ slug: string; title: string }>>([]);

  constructor() {
    effect(() => {
      const block = this.block();
      this.config = { ...block.config } as ButtonBlockConfig;
    });

    // Load custom pages from database
    this.loadCustomPages();
  }

  private loadCustomPages() {
    // Load custom pages (non-core pages) from the database
    this.pageLayoutService.getCustomPages().subscribe({
      next: (pages) => {
        const mapped = pages
          .map(p => ({
            slug: p.pageSlug,
            title: p.pageTitle
          }))
          .sort((a, b) => a.title.localeCompare(b.title));
        this.customPages.set(mapped);
      },
      error: (err) => {
        console.error('Error loading custom pages:', err);
        this.customPages.set([]);
      }
    });
  }

  setVariant(variant: 'primary' | 'secondary' | 'outline' | 'ghost') {
    this.config.variant = variant;
    this.emitChanges();
  }

  setSize(size: 'small' | 'medium' | 'large') {
    this.config.size = size;
    this.emitChanges();
  }

  setButtonAlign(align: 'left' | 'center' | 'right') {
    this.config.buttonAlign = align;
    this.emitChanges();
  }

  setLinkType(linkType: 'page' | 'url' | 'anchor') {
    this.config.linkType = linkType;
    this.emitChanges();
  }

  setIcon(icon: 'none' | 'arrow-right' | 'external-link' | 'download') {
    this.config.icon = icon;
    this.emitChanges();
  }

  setIconPosition(position: 'left' | 'right') {
    this.config.iconPosition = position;
    this.emitChanges();
  }

  getPreviewClasses(): string {
    const classes: string[] = [];
    classes.push(`preview-${this.config.variant}`);
    classes.push(`preview-${this.config.size || 'medium'}`);
    if (this.config.fullWidth) {
      classes.push('preview-full-width');
    }
    return classes.join(' ');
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
