import { Component, input, output, signal, computed, effect, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GalleryLayoutConfig, PortfolioImage } from '../../models/gallery.model';
import { PortfolioAdminService } from '../../services/portfolio-admin.service';
import { getThumbnailUrl } from '../../utils/thumbnail.utils';

/**
 * Default portfolio layout configuration
 */
const DEFAULT_PORTFOLIO_LAYOUT: GalleryLayoutConfig = {
  type: 'masonry',
  columns: 3,
  spacing: 'small',
  borderRadius: 'small',
};

/**
 * Component for configuring portfolio gallery layout
 * Allows tenants to customize how their portfolio displays
 */
@Component({
  selector: 'app-portfolio-layout-settings',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="layout-settings">
      <div class="settings-header">
        <h3>Portfolio Layout</h3>
        <p class="description">Customize how your portfolio gallery displays to visitors</p>
      </div>

      <div class="settings-grid">
        <!-- Layout Type -->
        <div class="setting-group">
          <label class="setting-label">Layout Style</label>
          <div class="layout-options">
            <!-- Masonry Option -->
            <button
              type="button"
              class="layout-option"
              [class.selected]="currentLayout().type === 'masonry'"
              (click)="updateLayout({ type: 'masonry' })">
              <div class="option-preview masonry-preview">
                <div class="masonry-col">
                  <div class="block b1"></div>
                  <div class="block b2"></div>
                  <div class="block b3"></div>
                </div>
                <div class="masonry-col">
                  <div class="block b4"></div>
                  <div class="block b5"></div>
                  <div class="block b6"></div>
                </div>
              </div>
              <span class="option-label">Masonry</span>
              <span class="option-description">Pinterest-style varied heights</span>
            </button>

            <!-- Grid Option -->
            <button
              type="button"
              class="layout-option"
              [class.selected]="currentLayout().type === 'grid'"
              (click)="updateLayout({ type: 'grid' })">
              <div class="option-preview grid-preview">
                <div class="block"></div>
                <div class="block"></div>
                <div class="block"></div>
                <div class="block"></div>
                <div class="block"></div>
                <div class="block"></div>
              </div>
              <span class="option-label">Grid</span>
              <span class="option-description">Uniform square tiles</span>
            </button>

            <!-- Stacked Option -->
            <button
              type="button"
              class="layout-option"
              [class.selected]="currentLayout().type === 'stacked'"
              (click)="updateLayout({ type: 'stacked' })">
              <div class="option-preview stacked-preview">
                <div class="block"></div>
                <div class="block"></div>
                <div class="block"></div>
              </div>
              <span class="option-label">Stacked</span>
              <span class="option-description">Full-width vertical scroll</span>
            </button>
          </div>
        </div>

        <!-- Columns (hidden for stacked layout) -->
        @if (currentLayout().type !== 'stacked') {
          <div class="setting-group">
            <label class="setting-label">Columns</label>
            <div class="column-options">
              @for (col of columnOptions; track col) {
                <button
                  type="button"
                  class="column-option"
                  [class.selected]="currentLayout().columns === col"
                  (click)="updateLayout({ columns: col })">
                  {{ col }}
                </button>
              }
            </div>
            <p class="setting-hint">Number of columns on desktop. Automatically adjusts for smaller screens.</p>
          </div>
        }

        <!-- Spacing -->
        <div class="setting-group">
          <label class="setting-label">Spacing</label>
          <select
            class="setting-select"
            [ngModel]="currentLayout().spacing"
            (ngModelChange)="updateLayout({ spacing: $event })">
            @for (option of spacingOptions; track option.value) {
              <option [value]="option.value">{{ option.label }}</option>
            }
          </select>
        </div>

        <!-- Border Radius -->
        <div class="setting-group">
          <label class="setting-label">Corner Rounding</label>
          <select
            class="setting-select"
            [ngModel]="currentLayout().borderRadius"
            (ngModelChange)="updateLayout({ borderRadius: $event })">
            @for (option of borderRadiusOptions; track option.value) {
              <option [value]="option.value">{{ option.label }}</option>
            }
          </select>
        </div>
      </div>

      <!-- Preview -->
      <div class="preview-section">
        <label class="setting-label">Preview</label>
        @if (previewImages().length === 0) {
          <div class="preview-empty">
            <p>No portfolio images available for preview</p>
          </div>
        } @else {
          <!-- Masonry layout with JS-distributed columns -->
          @if (currentLayout().type === 'masonry') {
            <div
              class="layout-preview layout-masonry"
              [class.spacing-none]="currentLayout().spacing === 'none'"
              [class.spacing-compact]="currentLayout().spacing === 'compact'"
              [class.spacing-small]="currentLayout().spacing === 'small'"
              [class.spacing-medium]="currentLayout().spacing === 'medium'"
              [class.spacing-large]="currentLayout().spacing === 'large'"
              [class.radius-none]="currentLayout().borderRadius === 'none'"
              [class.radius-small]="currentLayout().borderRadius === 'small'"
              [class.radius-medium]="currentLayout().borderRadius === 'medium'"
              [class.radius-large]="currentLayout().borderRadius === 'large'"
              [class.radius-full]="currentLayout().borderRadius === 'full'">
              @for (column of masonryColumns(); track $index) {
                <div class="masonry-column">
                  @for (image of column; track image.id) {
                    <div class="preview-item">
                      <img
                        [src]="getThumbUrl(image.thumbnailUrl || image.url)"
                        [alt]="image.caption || 'Portfolio image'"
                        loading="lazy"
                        (error)="onImageError($event, image.url)">
                    </div>
                  }
                </div>
              }
            </div>
          } @else {
            <!-- Grid and Stacked layouts -->
            <div
              class="layout-preview"
              [class.layout-grid]="currentLayout().type === 'grid'"
              [class.layout-stacked]="currentLayout().type === 'stacked'"
              [class.columns-2]="currentLayout().columns === 2"
              [class.columns-3]="currentLayout().columns === 3"
              [class.columns-4]="currentLayout().columns === 4"
              [class.columns-5]="currentLayout().columns === 5"
              [class.spacing-none]="currentLayout().spacing === 'none'"
              [class.spacing-compact]="currentLayout().spacing === 'compact'"
              [class.spacing-small]="currentLayout().spacing === 'small'"
              [class.spacing-medium]="currentLayout().spacing === 'medium'"
              [class.spacing-large]="currentLayout().spacing === 'large'"
              [class.radius-none]="currentLayout().borderRadius === 'none'"
              [class.radius-small]="currentLayout().borderRadius === 'small'"
              [class.radius-medium]="currentLayout().borderRadius === 'medium'"
              [class.radius-large]="currentLayout().borderRadius === 'large'"
              [class.radius-full]="currentLayout().borderRadius === 'full'">
              @for (image of previewImages(); track image.id) {
                <div class="preview-item">
                  <img
                    [src]="getThumbUrl(image.thumbnailUrl || image.url)"
                    [alt]="image.caption || 'Portfolio image'"
                    loading="lazy"
                    (error)="onImageError($event, image.url)">
                </div>
              }
            </div>
          }
        }
      </div>

      <!-- Actions -->
      <div class="settings-actions">
        <button type="button" class="btn-secondary" (click)="resetToDefault()">
          Reset to Default
        </button>
        <button
          type="button"
          class="btn-primary"
          [disabled]="!hasChanges() || saving()"
          (click)="saveChanges()">
          {{ saving() ? 'Saving...' : 'Save Changes' }}
        </button>
      </div>
    </div>
  `,
  styles: [`
    .layout-settings {
      padding: 1.5rem;
      background: rgba(30, 20, 40, 0.6);
      border-radius: 12px;
      border: 1px solid rgba(192, 132, 252, 0.2);
    }

    .settings-header {
      margin-bottom: 1.5rem;

      h3 {
        margin: 0 0 0.5rem;
        color: var(--text-light, #e6d7ff);
        font-size: 1.25rem;
        font-weight: 500;
      }

      .description {
        margin: 0;
        color: var(--text-muted, #b8a9d1);
        font-size: 0.9rem;
      }
    }

    .settings-grid {
      display: grid;
      gap: 1.5rem;
    }

    .setting-group {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .setting-label {
      color: var(--text-light, #e6d7ff);
      font-size: 0.9rem;
      font-weight: 500;
    }

    .setting-hint {
      margin: 0.25rem 0 0;
      color: var(--text-muted, #b8a9d1);
      font-size: 0.8rem;
    }

    .layout-options {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 1rem;
    }

    .layout-option {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.75rem;
      padding: 1rem;
      background: rgba(255, 255, 255, 0.05);
      border: 2px solid rgba(255, 255, 255, 0.1);
      border-radius: 12px;
      cursor: pointer;
      transition: all 0.2s ease;

      &:hover {
        background: rgba(255, 255, 255, 0.1);
        border-color: rgba(192, 132, 252, 0.4);
        transform: translateY(-2px);

        .option-preview .block {
          background: rgba(192, 132, 252, 0.5);
        }
      }

      &.selected {
        background: rgba(192, 132, 252, 0.15);
        border-color: var(--primary-purple, #c084fc);

        .option-preview .block {
          background: var(--primary-purple, #c084fc);
        }
        box-shadow: 0 0 20px rgba(192, 132, 252, 0.2);

        .option-label {
          color: var(--text-light, #e6d7ff);
        }
      }

      .option-preview {
        width: 72px;
        height: 52px;
        padding: 4px;
        box-sizing: border-box;
        background: rgba(0, 0, 0, 0.3);
        border-radius: 4px;
        overflow: hidden;

        .block {
          background: rgba(255, 255, 255, 0.3);
          border-radius: 2px;
          transition: background 0.2s ease;
        }
      }

      // Masonry preview - two columns with varied height blocks
      .masonry-preview {
        display: flex;
        gap: 3px;
        width: 100%;
        height: 100%;
        box-sizing: border-box;
        overflow: hidden;

        .masonry-col {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .b1 { height: 18px; }
        .b2 { height: 12px; }
        .b3 { height: 14px; }
        .b4 { height: 14px; }
        .b5 { height: 18px; }
        .b6 { height: 12px; }
      }

      // Grid preview - uniform squares in 3x2
      .grid-preview {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        grid-template-rows: repeat(2, 1fr);
        gap: 2px;
        width: 100%;
        height: 100%;

        .block {
          width: 100%;
          height: 100%;
        }
      }

      // Stacked preview - full width horizontal bars
      .stacked-preview {
        display: flex;
        flex-direction: column;
        gap: 3px;
        width: 100%;
        height: 100%;
        justify-content: center;

        .block {
          width: 100%;
          height: 12px;
          flex-shrink: 0;
        }
      }

      .option-label {
        font-size: 0.9rem;
        font-weight: 500;
        color: var(--text-light, #e6d7ff);
      }

      .option-description {
        font-size: 0.7rem;
        color: var(--text-muted, #b8a9d1);
        text-align: center;
        line-height: 1.3;
      }
    }

    .column-options {
      display: flex;
      gap: 0.5rem;
    }

    .column-option {
      width: 48px;
      height: 48px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(255, 255, 255, 0.05);
      border: 2px solid transparent;
      border-radius: 8px;
      color: var(--text-light, #e6d7ff);
      font-size: 1rem;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s ease;

      &:hover {
        background: rgba(255, 255, 255, 0.1);
        border-color: rgba(192, 132, 252, 0.3);
      }

      &.selected {
        background: rgba(192, 132, 252, 0.2);
        border-color: var(--primary-purple, #c084fc);
        color: var(--primary-purple, #c084fc);
      }
    }

    .setting-select {
      padding: 0.75rem 1rem;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      color: var(--text-light, #e6d7ff);
      font-size: 0.9rem;
      cursor: pointer;

      &:focus {
        outline: none;
        border-color: var(--primary-purple, #c084fc);
      }

      option {
        background: #1e1428;
        color: var(--text-light, #e6d7ff);
      }
    }

    .preview-section {
      margin-top: 1.5rem;
      padding-top: 1.5rem;
      border-top: 1px solid rgba(255, 255, 255, 0.1);
    }

    .layout-preview {
      margin-top: 0.75rem;
      padding: 1rem;
      background: rgba(0, 0, 0, 0.3);
      border-radius: 8px;
      min-height: 250px;
      max-height: 500px;
      overflow-y: auto;
      width: 100%;
      box-sizing: border-box;
    }

    // Base preview item styles
    .layout-preview .preview-item {
      overflow: hidden;
      background: rgba(30, 20, 40, 0.5);
    }

    .layout-preview .preview-item img {
      width: 100%;
      height: auto;
      display: block;
      object-fit: cover;
      transition: transform 0.3s ease;
    }

    .layout-preview .preview-item:hover img {
      transform: scale(1.02);
    }

    // Grid layout - maintains aspect ratio
    .layout-preview.layout-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
    }

    .layout-preview.layout-grid .preview-item img {
      width: 100%;
      aspect-ratio: 4/3;
      object-fit: cover;
    }

    // Masonry layout - flexbox columns
    .layout-preview.layout-masonry {
      --masonry-gap: 0.5rem;
      display: flex;
      gap: var(--masonry-gap);
      align-items: flex-start;
    }

    .layout-preview.layout-masonry .masonry-column {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: var(--masonry-gap);
    }

    .layout-preview.layout-masonry .preview-item {
      width: 100%;
    }

    .layout-preview.layout-masonry .preview-item img {
      display: block;
      width: 100%;
      height: auto;
    }

    // Stacked layout - single column, comfortable viewing height
    .layout-preview.layout-stacked {
      display: flex;
      flex-direction: column;
    }

    .layout-preview.layout-stacked .preview-item {
      width: 100%;
      flex: 0 0 150px;
      min-height: 150px;
    }

    .layout-preview.layout-stacked .preview-item img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    // Column variations for grid
    .layout-preview.layout-grid.columns-2 { grid-template-columns: repeat(2, 1fr); }
    .layout-preview.layout-grid.columns-3 { grid-template-columns: repeat(3, 1fr); }
    .layout-preview.layout-grid.columns-4 { grid-template-columns: repeat(4, 1fr); }
    .layout-preview.layout-grid.columns-5 { grid-template-columns: repeat(5, 1fr); }

    // Column count for masonry is handled by JS (masonryColumns computed signal)

    // Spacing variations for grid
    .layout-preview.layout-grid.spacing-none { gap: 0; }
    .layout-preview.layout-grid.spacing-compact { gap: 0.25rem; }
    .layout-preview.layout-grid.spacing-small { gap: 0.5rem; }
    .layout-preview.layout-grid.spacing-medium { gap: 1rem; }
    .layout-preview.layout-grid.spacing-large { gap: 1.5rem; }

    // Spacing variations for masonry (sets CSS variable for consistent gaps)
    .layout-preview.layout-masonry.spacing-none { --masonry-gap: 0; }
    .layout-preview.layout-masonry.spacing-compact { --masonry-gap: 0.25rem; }
    .layout-preview.layout-masonry.spacing-small { --masonry-gap: 0.5rem; }
    .layout-preview.layout-masonry.spacing-medium { --masonry-gap: 1rem; }
    .layout-preview.layout-masonry.spacing-large { --masonry-gap: 1.5rem; }

    // Spacing variations for stacked
    .layout-preview.layout-stacked.spacing-none { gap: 0; }
    .layout-preview.layout-stacked.spacing-compact { gap: 0.25rem; }
    .layout-preview.layout-stacked.spacing-small { gap: 0.5rem; }
    .layout-preview.layout-stacked.spacing-medium { gap: 1rem; }
    .layout-preview.layout-stacked.spacing-large { gap: 1.5rem; }

    // Border radius variations
    .layout-preview.radius-none .preview-item,
    .layout-preview.radius-none .preview-item img { border-radius: 0; }
    .layout-preview.radius-small .preview-item,
    .layout-preview.radius-small .preview-item img { border-radius: 4px; }
    .layout-preview.radius-medium .preview-item,
    .layout-preview.radius-medium .preview-item img { border-radius: 8px; }
    .layout-preview.radius-large .preview-item,
    .layout-preview.radius-large .preview-item img { border-radius: 16px; }
    .layout-preview.radius-full .preview-item,
    .layout-preview.radius-full .preview-item img { border-radius: 24px; }

    .preview-empty {
      margin-top: 0.75rem;
      padding: 2rem;
      background: rgba(0, 0, 0, 0.3);
      border-radius: 8px;
      text-align: center;

      p {
        color: var(--text-muted, #b8a9d1);
        margin: 0;
      }
    }

    .settings-actions {
      display: flex;
      justify-content: flex-end;
      gap: 1rem;
      margin-top: 1.5rem;
      padding-top: 1.5rem;
      border-top: 1px solid rgba(255, 255, 255, 0.1);
    }

    .btn-secondary {
      padding: 0.75rem 1.5rem;
      background: transparent;
      border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 8px;
      color: var(--text-light, #e6d7ff);
      font-size: 0.9rem;
      cursor: pointer;
      transition: all 0.2s ease;

      &:hover {
        background: rgba(255, 255, 255, 0.05);
        border-color: rgba(255, 255, 255, 0.3);
      }
    }

    .btn-primary {
      padding: 0.75rem 1.5rem;
      background: var(--gradient-primary, linear-gradient(135deg, #c084fc, #8b5cf6));
      border: none;
      border-radius: 8px;
      color: white;
      font-size: 0.9rem;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s ease;

      &:hover:not(:disabled) {
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(192, 132, 252, 0.3);
      }

      &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    }
  `]
})
export class PortfolioLayoutSettingsComponent implements OnInit {
  private portfolioService = inject(PortfolioAdminService);

  /** Initial layout configuration */
  initialLayout = input<GalleryLayoutConfig | undefined>();

  /** Emitted when layout changes should be saved */
  layoutSave = output<GalleryLayoutConfig>();

  /** Current layout state */
  currentLayout = signal<GalleryLayoutConfig>(DEFAULT_PORTFOLIO_LAYOUT);

  /** Saving state */
  saving = signal(false);

  /** Portfolio images for preview */
  previewImages = signal<PortfolioImage[]>([]);

  /** Layout type options with visual block previews */
  layoutTypes = [
    {
      value: 'masonry' as const,
      label: 'Masonry',
      description: 'Pinterest-style varied heights'
    },
    {
      value: 'grid' as const,
      label: 'Grid',
      description: 'Uniform square tiles'
    },
    {
      value: 'stacked' as const,
      label: 'Stacked',
      description: 'Full-width vertical scroll'
    }
  ];

  /** Column options */
  columnOptions: (2 | 3 | 4 | 5)[] = [2, 3, 4, 5];

  /** Spacing options */
  spacingOptions = [
    { value: 'none', label: 'None' },
    { value: 'compact', label: 'Compact' },
    { value: 'small', label: 'Small' },
    { value: 'medium', label: 'Medium' },
    { value: 'large', label: 'Large' }
  ];

  /** Border radius options */
  borderRadiusOptions = [
    { value: 'none', label: 'None (Square)' },
    { value: 'small', label: 'Small' },
    { value: 'medium', label: 'Medium' },
    { value: 'large', label: 'Large' },
    { value: 'full', label: 'Full (Rounded)' }
  ];

  /** Check if there are unsaved changes */
  hasChanges = computed(() => {
    const initial = this.initialLayout() || DEFAULT_PORTFOLIO_LAYOUT;
    const current = this.currentLayout();
    return JSON.stringify(initial) !== JSON.stringify(current);
  });

  /** Distribute images into columns for masonry layout */
  masonryColumns = computed(() => {
    const images = this.previewImages();
    const columnCount = this.currentLayout().columns || 3;

    // Initialize empty columns
    const columns: PortfolioImage[][] = Array.from({ length: columnCount }, () => []);

    // Distribute images round-robin into columns
    // This creates a balanced distribution for masonry
    images.forEach((image, index) => {
      const columnIndex = index % columnCount;
      columns[columnIndex].push(image);
    });

    return columns;
  });

  constructor() {
    // Initialize from input when available
    effect(() => {
      const initial = this.initialLayout();
      if (initial) {
        this.currentLayout.set({ ...DEFAULT_PORTFOLIO_LAYOUT, ...initial });
      }
    }, { allowSignalWrites: true });
  }

  ngOnInit(): void {
    this.loadPreviewImages();
  }

  /** Load portfolio images for preview */
  private loadPreviewImages(): void {
    this.portfolioService.queryImages({
      visibleOnly: true,
      orderBy: 'order',
      orderDirection: 'asc',
      limit: 12
    }).subscribe({
      next: (images) => {
        this.previewImages.set(images);
      },
      error: (error) => {
        console.error('Error loading preview images:', error);
        this.previewImages.set([]);
      }
    });
  }

  /** Get thumbnail URL for preview */
  getThumbUrl(url: string): string {
    return getThumbnailUrl(url);
  }

  /** Handle image load error - fallback to original URL */
  onImageError(event: Event, originalUrl: string): void {
    const img = event.target as HTMLImageElement;
    if (img.src !== originalUrl) {
      img.src = originalUrl;
    }
  }

  /** Update layout with partial changes */
  updateLayout(changes: Partial<GalleryLayoutConfig>): void {
    this.currentLayout.update(current => ({
      ...current,
      ...changes
    }));
  }

  /** Reset to default layout */
  resetToDefault(): void {
    this.currentLayout.set({ ...DEFAULT_PORTFOLIO_LAYOUT });
  }

  /** Save changes */
  saveChanges(): void {
    this.saving.set(true);
    this.layoutSave.emit(this.currentLayout());
    // Parent will handle the actual save and call back when done
  }

  /** Called by parent when save is complete */
  onSaveComplete(): void {
    this.saving.set(false);
  }
}
