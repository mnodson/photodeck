import { Component, signal, output, computed, input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GalleryTheme, DEFAULT_GALLERY_THEME } from '../../models/gallery.model';
import { GALLERY_PRESET_THEMES, GalleryPresetTheme } from '../../config/gallery-preset-themes';

@Component({
  selector: 'app-gallery-theme-settings',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="gallery-theme-settings">
      <div class="section-header">
        <h4>
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"></circle>
            <circle cx="12" cy="12" r="4"></circle>
            <line x1="21.17" y1="8" x2="12" y2="8"></line>
            <line x1="3.95" y1="6.06" x2="8.54" y2="14"></line>
            <line x1="10.88" y1="21.94" x2="15.46" y2="14"></line>
          </svg>
          Gallery Style
        </h4>
        <p class="section-description">Choose a visual theme for your client gallery</p>
      </div>

      <!-- Header Style Tabs -->
      <div class="category-tabs">
        @for (cat of categories; track cat.id) {
          <button
            class="category-tab"
            [class.active]="selectedCategory() === cat.id"
            (click)="selectCategory(cat.id)">
            <span class="tab-icon">{{ cat.icon }}</span>
            {{ cat.label }}
          </button>
        }
      </div>

      <!-- Layout Type Filter -->
      <div class="layout-filters">
        @for (layout of layoutTypes; track layout.id) {
          <button
            class="layout-filter"
            [class.active]="selectedLayout() === layout.id || selectedLayout() === 'all'"
            (click)="selectLayout(layout.id)">
            <div class="layout-icon" [innerHTML]="layout.icon"></div>
            <span class="layout-label">{{ layout.label }}</span>
          </button>
        }
      </div>

      <!-- Theme Presets Grid -->
      <div class="presets-grid">
        @for (preset of filteredPresets(); track preset.id) {
          <button
            class="preset-card"
            [class.selected]="selectedPresetId() === preset.id"
            (click)="selectPreset(preset)">
            <div class="preset-preview" [style.background]="preset.preview.background">
              <!-- Header Preview -->
              @if (preset.category === 'cover') {
                <div class="preview-header cover-header" [style.background]="'linear-gradient(180deg, ' + preset.preview.text + '20 0%, transparent 100%)'">
                  <div class="header-text" [style.background]="preset.preview.text"></div>
                </div>
              } @else {
                <div class="preview-header minimal-header">
                  <div class="header-text" [style.background]="preset.preview.text"></div>
                </div>
              }

              <!-- Layout Preview -->
              <div class="preview-layout" [class]="'layout-' + preset.layoutType">
                @switch (preset.layoutType) {
                  @case ('masonry-portrait') {
                    <div class="masonry-preview portrait">
                      @for (i of [1, 2, 3, 4]; track i) {
                        <div class="masonry-item"
                             [style.background]="preset.preview.text"
                             [style.height.px]="getMasonryHeight(i, 'portrait')">
                        </div>
                      }
                    </div>
                  }
                  @case ('masonry-landscape') {
                    <div class="masonry-preview landscape">
                      @for (i of [1, 2, 3]; track i) {
                        <div class="masonry-item"
                             [style.background]="preset.preview.text"
                             [style.height.px]="getMasonryHeight(i, 'landscape')">
                        </div>
                      }
                    </div>
                  }
                  @case ('grid') {
                    <div class="grid-preview">
                      @for (i of [1, 2, 3, 4, 5, 6]; track i) {
                        <div class="grid-item" [style.background]="preset.preview.text"></div>
                      }
                    </div>
                  }
                  @case ('stacked') {
                    <div class="stacked-preview">
                      @for (i of [1, 2]; track i) {
                        <div class="stacked-item" [style.background]="preset.preview.text"></div>
                      }
                    </div>
                  }
                }
              </div>

              <div class="preview-accent" [style.background]="preset.preview.accent"></div>
            </div>
            <div class="preset-info">
              <span class="preset-name">{{ preset.name }}</span>
              <span class="preset-desc">{{ getColorName(preset) }}</span>
            </div>
            @if (selectedPresetId() === preset.id) {
              <div class="selected-badge">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
              </div>
            }
          </button>
        }
      </div>

      <!-- Default Option -->
      <button
        class="preset-card default-card"
        [class.selected]="!selectedPresetId()"
        (click)="selectDefault()">
        <div class="preset-preview default-preview">
          <div class="preview-header minimal-header">
            <div class="header-text"></div>
          </div>
          <div class="preview-layout layout-masonry-portrait">
            <div class="masonry-preview portrait">
              @for (i of [1, 2, 3, 4]; track i) {
                <div class="masonry-item default-item" [style.height.px]="getMasonryHeight(i, 'portrait')"></div>
              }
            </div>
          </div>
        </div>
        <div class="preset-info">
          <span class="preset-name">Default</span>
          <span class="preset-desc">Classic masonry layout</span>
        </div>
        @if (!selectedPresetId()) {
          <div class="selected-badge">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </div>
        }
      </button>
    </div>
  `,
  styleUrls: ['./gallery-theme-settings.component.scss'],
})
export class GalleryThemeSettingsComponent {
  /** Initial theme value */
  initialTheme = input<GalleryTheme | undefined>();

  /** Emits when theme selection changes */
  themeChange = output<GalleryTheme | undefined>();

  /** Currently selected preset ID */
  selectedPresetId = signal<string | undefined>(undefined);

  /** Currently selected category */
  selectedCategory = signal<'cover' | 'minimal'>('cover');

  /** Currently selected layout filter */
  selectedLayout = signal<'all' | 'masonry-portrait' | 'masonry-landscape' | 'grid' | 'stacked'>('all');

  /** Available preset themes */
  presets = GALLERY_PRESET_THEMES;

  /** Category options */
  categories = [
    { id: 'cover' as const, label: 'With Cover', icon: '🖼️' },
    { id: 'minimal' as const, label: 'Title Only', icon: '📝' },
  ];

  /** Layout type options */
  layoutTypes = [
    {
      id: 'all' as const,
      label: 'All',
      icon: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><rect x="1" y="1" width="6" height="6" rx="1"/><rect x="9" y="1" width="6" height="6" rx="1"/><rect x="1" y="9" width="6" height="6" rx="1"/><rect x="9" y="9" width="6" height="6" rx="1"/></svg>'
    },
    {
      id: 'masonry-portrait' as const,
      label: 'Portrait',
      icon: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><rect x="1" y="1" width="4" height="7" rx="1"/><rect x="6" y="1" width="4" height="5" rx="1"/><rect x="11" y="1" width="4" height="8" rx="1"/><rect x="1" y="9" width="4" height="6" rx="1"/><rect x="6" y="7" width="4" height="8" rx="1"/><rect x="11" y="10" width="4" height="5" rx="1"/></svg>'
    },
    {
      id: 'masonry-landscape' as const,
      label: 'Landscape',
      icon: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><rect x="1" y="1" width="7" height="4" rx="1"/><rect x="9" y="1" width="6" height="4" rx="1"/><rect x="1" y="6" width="5" height="4" rx="1"/><rect x="7" y="6" width="8" height="4" rx="1"/><rect x="1" y="11" width="6" height="4" rx="1"/><rect x="8" y="11" width="7" height="4" rx="1"/></svg>'
    },
    {
      id: 'grid' as const,
      label: 'Grid',
      icon: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><rect x="1" y="1" width="4" height="4" rx="1"/><rect x="6" y="1" width="4" height="4" rx="1"/><rect x="11" y="1" width="4" height="4" rx="1"/><rect x="1" y="6" width="4" height="4" rx="1"/><rect x="6" y="6" width="4" height="4" rx="1"/><rect x="11" y="6" width="4" height="4" rx="1"/><rect x="1" y="11" width="4" height="4" rx="1"/><rect x="6" y="11" width="4" height="4" rx="1"/><rect x="11" y="11" width="4" height="4" rx="1"/></svg>'
    },
    {
      id: 'stacked' as const,
      label: 'Stacked',
      icon: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><rect x="2" y="1" width="12" height="6" rx="1"/><rect x="2" y="9" width="12" height="6" rx="1"/></svg>'
    },
  ];

  /** Filtered presets based on selected category and layout */
  filteredPresets = computed(() => {
    let filtered = this.presets.filter(p => p.category === this.selectedCategory());
    if (this.selectedLayout() !== 'all') {
      filtered = filtered.filter(p => p.layoutType === this.selectedLayout());
    }
    return filtered;
  });

  constructor() {
    // Initialize from input if provided
    const initial = this.initialTheme();
    if (initial?.presetId) {
      this.selectedPresetId.set(initial.presetId);
      // Set category based on preset
      const preset = this.presets.find(p => p.id === initial.presetId);
      if (preset) {
        this.selectedCategory.set(preset.category);
      }
    }
  }

  selectCategory(category: 'cover' | 'minimal') {
    this.selectedCategory.set(category);
  }

  selectLayout(layout: 'all' | 'masonry-portrait' | 'masonry-landscape' | 'grid' | 'stacked') {
    this.selectedLayout.set(layout);
  }

  selectPreset(preset: GalleryPresetTheme) {
    this.selectedPresetId.set(preset.id);
    this.themeChange.emit(preset.theme);
  }

  selectDefault() {
    this.selectedPresetId.set(undefined);
    this.themeChange.emit(undefined);
  }

  getMasonryHeight(index: number, type: 'portrait' | 'landscape'): number {
    if (type === 'portrait') {
      const heights = [35, 25, 40, 30];
      return heights[(index - 1) % heights.length];
    } else {
      const heights = [20, 18, 22];
      return heights[(index - 1) % heights.length];
    }
  }

  getColorName(preset: GalleryPresetTheme): string {
    const bg = preset.preview.background.toLowerCase();
    if (bg === '#ffffff') return 'White background';
    if (bg === '#f0f0f0' || bg === '#f5f5f5') return 'Grey background';
    if (bg === '#faf8f5') return 'Cream background';
    if (bg === '#0f0f0f' || bg === '#1a1a1a') return 'Black background';
    return 'Custom colors';
  }

  getPreviewBorderRadius(theme: GalleryTheme): number {
    switch (theme.layout.borderRadius) {
      case 'none': return 0;
      case 'small': return 2;
      case 'medium': return 4;
      case 'large': return 8;
      case 'full': return 12;
      default: return 2;
    }
  }
}
