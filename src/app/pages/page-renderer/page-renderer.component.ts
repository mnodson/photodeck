import { Component, OnInit, OnDestroy, signal, inject, ChangeDetectionStrategy, computed, effect, DOCUMENT } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PageLayout, ContentBlock } from '../../models/page-layout.model';
import { PageLayoutService } from '../../services/page-layout.service';
import { ThemeService } from '../../services/theme.service';
import { BlockRendererComponent } from '../../components/blocks/block-renderer.component';

/**
 * Page Renderer Component
 * Renders a published page layout with all its content blocks
 */
@Component({
  selector: 'app-page-renderer',
  imports: [CommonModule, RouterLink, BlockRendererComponent],
  templateUrl: './page-renderer.component.html',
  styleUrls: ['./page-renderer.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PageRendererComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private pageLayoutService = inject(PageLayoutService);
  private themeService = inject(ThemeService);
  private document = inject(DOCUMENT);

  pageLayout = signal<PageLayout | null>(null);
  loading = signal(true);
  error = signal<string | null>(null);

  constructor() {
    // Effect to apply theme CSS variables to document root for global inheritance
    effect(() => {
      const styles = this.themeStyles();
      const root = document.documentElement;

      // Apply all theme CSS variables to :root so they're available globally
      Object.entries(styles).forEach(([property, value]) => {
        root.style.setProperty(property, value as string);
      });
    });
  }

  ngOnDestroy() {
    // Clean up theme CSS variables from document root
    const root = document.documentElement;
    const styles = this.themeStyles();
    Object.keys(styles).forEach(property => {
      root.style.removeProperty(property);
    });
  }

  async ngOnInit() {
    try {
      this.loading.set(true);
      this.error.set(null);

      // Get page slug from route data (for core pages) or route params (for custom pages)
      let pageSlug = this.route.snapshot.data['pageSlug'] as string;

      if (!pageSlug) {
        // Try to get slug from route parameter (for custom pages)
        pageSlug = this.route.snapshot.params['slug'] as string;
      }

      if (!pageSlug) {
        throw new Error('Page slug not provided');
      }

      // Load published page layout
      this.pageLayoutService.getPublishedPageBySlug(pageSlug).subscribe({
        next: (layout) => {
          if (!layout) {
            this.error.set('Page not found');
          } else {
            this.pageLayout.set(layout);
          }
          this.loading.set(false);
        },
        error: (err) => {
          console.error('Error loading page layout:', err);
          this.error.set('Failed to load page');
          this.loading.set(false);
        }
      });
    } catch (err) {
      console.error('Error in page renderer:', err);
      this.error.set('An error occurred while loading the page');
      this.loading.set(false);
    }
  }

  /**
   * Computed: Layout mode (linear or grid)
   */
  layoutMode = computed(() => {
    const layout = this.pageLayout();
    return layout?.layoutMode || 'linear';
  });

  /**
   * Computed: Sorted blocks for linear layout
   */
  sortedBlocks = computed(() => {
    const layout = this.pageLayout();
    if (!layout) return [];
    return [...layout.blocks]
      .filter(block => block.isVisible)
      .sort((a, b) => a.order - b.order);
  });

  /**
   * Computed: Blocks organized by grid rows
   */
  gridRows = computed(() => {
    const layout = this.pageLayout();
    if (!layout || layout.layoutMode !== 'grid') return [];

    const blocks = layout.blocks.filter(block => block.isVisible);
    const rows: Map<number, ContentBlock[]> = new Map();

    blocks.forEach(block => {
      const row = block.gridRow ?? 0;
      if (!rows.has(row)) {
        rows.set(row, []);
      }
      rows.get(row)!.push(block);
    });

    // Sort blocks within each row by gridColumn
    rows.forEach(rowBlocks => {
      rowBlocks.sort((a, b) => (a.gridColumn ?? 0) - (b.gridColumn ?? 0));
    });

    // Convert to array sorted by row number
    return Array.from(rows.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([_, blocks]) => blocks);
  });

  /**
   * Group blocks by rows for rendering with row-level styling
   * For linear mode: each block is its own row (based on order)
   * For grid mode: blocks are grouped by gridRow property
   */
  rowsWithStyling = computed(() => {
    const layout = this.pageLayout();
    if (!layout) return [];

    const mode = layout.layoutMode || 'linear';
    const visibleBlocks = layout.blocks.filter(block => block.isVisible);
    const rowStylingMap = layout.rowStyling || {};

    if (mode === 'linear') {
      // In linear mode, each block is its own row
      return visibleBlocks
        .sort((a, b) => a.order - b.order)
        .map((block, index) => ({
          rowNumber: index,
          blocks: [block],
          styling: rowStylingMap[index] || {}
        }));
    } else {
      // In grid mode, group blocks by gridRow
      const rows: Map<number, ContentBlock[]> = new Map();

      visibleBlocks.forEach(block => {
        const row = block.gridRow ?? 0;
        if (!rows.has(row)) rows.set(row, []);
        rows.get(row)!.push(block);
      });

      // Sort blocks within each row by gridColumn
      rows.forEach(rowBlocks => {
        rowBlocks.sort((a, b) => (a.gridColumn ?? 0) - (b.gridColumn ?? 0));
      });

      // Convert to array and add styling
      return Array.from(rows.entries())
        .sort((a, b) => a[0] - b[0])
        .map(([rowNumber, blocks]) => ({
          rowNumber,
          blocks,
          styling: rowStylingMap[rowNumber] || {}
        }));
    }
  });

  /**
   * Get effective grid column based on horizontal alignment
   * Using 6-column grid system where:
   * - User's "1 column" = 2 grid columns
   * - User's "2 columns" = 4 grid columns
   * - User's "3 columns" = 6 grid columns
   *
   * Alignment works for ALL blocks - constraints handled by positioning
   */
  getEffectiveGridColumn(block: ContentBlock): number {
    const span = block.columnSpan || 1;
    const alignment = block.horizontalAlignment || 'left';

    // 3-column blocks (6 grid columns - full width)
    if (span >= 3) {
      // Even full-width blocks respect alignment for flexibility
      // Though left/center/right all start at 0 for full width
      return 0;
    }

    // 2-column blocks (4 grid columns)
    if (span === 2) {
      switch (alignment) {
        case 'center':
          return 1; // Perfectly centered!
        case 'right':
          return 2; // Right-aligned
        default: // 'left'
          return 0;
      }
    }

    // 1-column blocks (2 grid columns)
    switch (alignment) {
      case 'center':
        return 2; // Center column
      case 'right':
        return 4; // Right column
      default: // 'left'
        return 0;
    }
  }

  /**
   * Get grid column span in the 6-column grid
   * User's columnSpan * 2 = actual grid columns
   */
  getGridColumnSpan(block: ContentBlock): number {
    const userSpan = block.columnSpan || 1;
    return Math.min(userSpan * 2, 6);
  }

  /**
   * Generate CSS variables from theme
   */
  themeCSS = computed(() => {
    const theme = this.pageLayout()?.theme;
    if (!theme) return '';

    const vars: string[] = [];

    if (theme.primaryColor) vars.push(`--primary-color: ${theme.primaryColor};`);
    if (theme.secondaryColor) vars.push(`--secondary-color: ${theme.secondaryColor};`);
    if (theme.accentColor) vars.push(`--accent-color: ${theme.accentColor};`);
    if (theme.backgroundColor) vars.push(`--page-bg-color: ${theme.backgroundColor};`);
    if (theme.textColor) vars.push(`--page-text-color: ${theme.textColor};`);
    if (theme.headingColor) vars.push(`--page-heading-color: ${theme.headingColor};`);
    if (theme.fontFamily && theme.fontFamily !== 'system') vars.push(`--page-font-family: ${theme.fontFamily};`);
    if (theme.headingFontFamily) vars.push(`--page-heading-font-family: ${theme.headingFontFamily};`);
    if (theme.fontSize) vars.push(`--page-font-size: ${theme.fontSize};`);

    // Spacing
    const spacingMap = {
      'compact': '3rem',
      'normal': '5rem',
      'spacious': '8rem'
    };
    if (theme.sectionSpacing) {
      vars.push(`--section-spacing: ${spacingMap[theme.sectionSpacing]};`);
    }

    // Border radius
    const radiusMap = {
      'none': '0',
      'small': '4px',
      'medium': '8px',
      'large': '16px'
    };
    if (theme.borderRadius) {
      vars.push(`--page-border-radius: ${radiusMap[theme.borderRadius]};`);
    }

    // Custom variables
    if (theme.customVariables) {
      Object.entries(theme.customVariables).forEach(([key, value]) => {
        vars.push(`${key}: ${value};`);
      });
    }

    return vars.length > 0 ? `:root { ${vars.join(' ')} }` : '';
  });

  /**
   * Get custom CSS
   */
  customCSS = computed(() => {
    const css = this.pageLayout()?.customCSS;
    return (css?.enabled && css?.css) ? css.css : '';
  });

  /**
   * Helper to get computed CSS variable value from :root
   */
  private getCssVar(varName: string, fallback: string): string {
    const value = getComputedStyle(this.document.documentElement).getPropertyValue(varName).trim();
    return value || fallback;
  }

  /**
   * Generate inline style object for theme variables
   * Uses tenant theme (from ThemeService) as fallback, then hardcoded defaults
   */
  themeStyles = computed(() => {
    const pageTheme = this.pageLayout()?.theme || {};
    const tenantTheme = this.themeService.currentTheme();
    const tenantColors = tenantTheme?.colors || {};

    // Build defaults from tenant theme, falling back to hardcoded values
    // This bridges tenant variables (--primary-purple) to page variables (--primary-color)
    const defaults: Record<string, string> = {
      '--primary-color': tenantColors.primaryPurple || this.getCssVar('--primary-purple', '#c084fc'),
      '--secondary-color': tenantColors.secondaryPurple || this.getCssVar('--secondary-purple', '#a855f7'),
      '--accent-color': tenantColors.secondaryPurple || this.getCssVar('--secondary-purple', '#8b5cf6'),
      '--page-bg-color': tenantColors.darkBg || this.getCssVar('--dark-bg', '#0f0a19'),
      '--page-text-color': tenantColors.textMuted || this.getCssVar('--text-muted', '#b8a9d1'),
      '--page-heading-color': tenantColors.textLight || this.getCssVar('--text-light', '#e6d7ff'),
      '--page-font-family': 'system-ui, -apple-system, sans-serif',
      '--page-heading-font-family': 'inherit',
      '--page-font-size': '16px',
      '--section-spacing': '5rem',
      '--page-border-radius': '8px',
      // Also set semantic colors based on tenant theme
      '--surface-color': tenantColors.darkSurface || this.getCssVar('--dark-surface', '#1e1428'),
      '--surface-alt-color': tenantColors.darkSurfaceAlt || this.getCssVar('--dark-surface-alt', '#2a1f3d'),
    };

    // Apply tenant font if set
    if (tenantTheme?.fonts?.primary?.family) {
      defaults['--page-font-family'] = tenantTheme.fonts.primary.family + ', system-ui, -apple-system, sans-serif';
    }
    if (tenantTheme?.fonts?.decorative?.family) {
      defaults['--page-heading-font-family'] = tenantTheme.fonts.decorative.family;
    }

    const spacingMap: Record<string, string> = { 'compact': '3rem', 'normal': '5rem', 'spacious': '8rem' };
    const radiusMap: Record<string, string> = { 'none': '0', 'small': '4px', 'medium': '8px', 'large': '16px' };

    // Override defaults with page-level theme values if they exist
    const styles: Record<string, string> = { ...defaults };

    if (pageTheme.primaryColor) styles['--primary-color'] = pageTheme.primaryColor;
    if (pageTheme.secondaryColor) styles['--secondary-color'] = pageTheme.secondaryColor;
    if (pageTheme.accentColor) styles['--accent-color'] = pageTheme.accentColor;
    if (pageTheme.backgroundColor) styles['--page-bg-color'] = pageTheme.backgroundColor;
    if (pageTheme.textColor) styles['--page-text-color'] = pageTheme.textColor;
    if (pageTheme.headingColor) styles['--page-heading-color'] = pageTheme.headingColor;
    if (pageTheme.fontFamily && pageTheme.fontFamily !== 'system') styles['--page-font-family'] = pageTheme.fontFamily;
    if (pageTheme.headingFontFamily) styles['--page-heading-font-family'] = pageTheme.headingFontFamily;
    if (pageTheme.fontSize) styles['--page-font-size'] = pageTheme.fontSize;
    if (pageTheme.sectionSpacing) styles['--section-spacing'] = spacingMap[pageTheme.sectionSpacing];
    if (pageTheme.borderRadius) styles['--page-border-radius'] = radiusMap[pageTheme.borderRadius];

    return styles;
  });
}
