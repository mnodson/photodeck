import { Component, OnInit, OnDestroy, signal, computed, inject, ChangeDetectionStrategy, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CdkDragDrop, moveItemInArray, DragDropModule } from '@angular/cdk/drag-drop';
import { debounceTime, Subject, firstValueFrom, Subscription } from 'rxjs';
import {
  PageLayout,
  ContentBlock,
  RowStyling,
  createDefaultHeroBlock,
  createDefaultTextContentBlock,
  createDefaultGalleryBlock,
  createDefaultCTABlock,
  createDefaultVideoBlock,
  createDefaultSpacerBlock,
  createDefaultQuoteBlock,
  createDefaultPricingCardBlock,
  createDefaultFormBlock,
  createDefaultProcessStepsBlock,
  createDefaultGridBlock,
  createDefaultButtonBlock
} from '../../models/page-layout.model';
import { PageLayoutService } from '../../services/page-layout.service';
import { HeroBlockSettingsComponent } from '../../components/editor/hero-block-settings.component';
import { TextContentBlockSettingsComponent } from '../../components/editor/text-content-block-settings.component';
import { GalleryBlockSettingsComponent } from '../../components/editor/gallery-block-settings.component';
import { CTABlockSettingsComponent } from '../../components/editor/cta-block-settings.component';
import { VideoBlockSettingsComponent } from '../../components/editor/video-block-settings.component';
import { SpacerBlockSettingsComponent } from '../../components/editor/spacer-block-settings.component';
import { QuoteBlockSettingsComponent } from '../../components/editor/quote-block-settings.component';
import { PricingCardBlockSettingsComponent } from '../../components/editor/pricing-card-block-settings.component';
import { FormBlockSettingsComponent } from '../../components/editor/form-block-settings.component';
import { ProcessStepsBlockSettingsComponent } from '../../components/editor/process-steps-block-settings.component';
import { GridBlockSettingsComponent } from '../../components/editor/grid-block-settings.component';
import { ButtonBlockSettingsComponent } from '../../components/editor/button-block-settings.component';
import { SpacingControlComponent } from '../../components/editor/spacing-control.component';
import { RowStylingControlComponent } from '../../components/editor/row-styling-control.component';
import { BlockRendererComponent } from '../../components/blocks/block-renderer.component';
import { TemplateSelectorComponent } from '../../components/editor/template-selector.component';

/**
 * Page Editor Component
 * Main interface for editing page layouts with drag-and-drop blocks
 */
@Component({
  selector: 'app-page-editor',
  imports: [
    CommonModule,
    FormsModule,
    DragDropModule,
    HeroBlockSettingsComponent,
    TextContentBlockSettingsComponent,
    GalleryBlockSettingsComponent,
    CTABlockSettingsComponent,
    VideoBlockSettingsComponent,
    SpacerBlockSettingsComponent,
    QuoteBlockSettingsComponent,
    PricingCardBlockSettingsComponent,
    FormBlockSettingsComponent,
    ProcessStepsBlockSettingsComponent,
    GridBlockSettingsComponent,
    ButtonBlockSettingsComponent,
    SpacingControlComponent,
    RowStylingControlComponent,
    BlockRendererComponent,
    TemplateSelectorComponent
  ],
  templateUrl: './page-editor.component.html',
  styleUrls: ['./page-editor.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PageEditorComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private pageLayoutService = inject(PageLayoutService);

  // State signals
  pageLayout = signal<PageLayout | null>(null);
  blocks = signal<ContentBlock[]>([]);
  selectedBlockId = signal<string | null>(null);
  selectedRow = signal<number | null>(null);
  layoutMode = signal<'linear' | 'grid'>('linear');
  previewMode = signal(false);
  splitViewMode = signal(false); // Live preview alongside editor
  settingsPanelOpen = signal(true); // Settings panel visibility in split view
  previewDevice = signal<'desktop' | 'tablet' | 'mobile'>('desktop');
  loading = signal(true);
  saving = signal(false);
  error = signal<string | null>(null);

  // Save state tracking
  hasUnsavedChanges = signal(false);
  lastSavedAt = signal<Date | null>(null);
  saveStatus = signal<'unsaved' | 'saving' | 'saved' | 'published'>('saved');

  // Grid constraint error
  gridConstraintError = signal<string | null>(null);

  // UI section toggles
  showCustomCSSSection = signal(false);

  // Template selector
  showTemplateSelector = signal(false);

  // Track when hovering over multi-block rows to expand panel
  isHoveringMultiBlockRow = signal(false);

  // Track when asset selector is open (to expand panel in split view)
  assetSelectorOpen = signal(false);

  // Auto-save
  private saveSubject = new Subject<void>();
  private autoSaveSubscription?: Subscription;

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

  // Computed values
  selectedBlock = computed(() => {
    const blockId = this.selectedBlockId();
    if (!blockId) return null;
    return this.blocks().find(b => b.id === blockId) || null;
  });

  // For preview mode - sorted blocks for linear layout
  sortedBlocks = computed(() => {
    return [...this.blocks()]
      .filter(block => block.isVisible)
      .sort((a, b) => a.order - b.order);
  });

  // For preview mode - grid rows
  gridRows = computed(() => {
    if (this.layoutMode() !== 'grid') return [];

    const blocks = this.blocks().filter(block => block.isVisible);
    const rows: Map<number, ContentBlock[]> = new Map();

    blocks.forEach(block => {
      const row = block.gridRow ?? 0;
      if (!rows.has(row)) rows.set(row, []);
      rows.get(row)!.push(block);
    });

    rows.forEach(rowBlocks => {
      rowBlocks.sort((a, b) => (a.gridColumn ?? 0) - (b.gridColumn ?? 0));
    });

    return Array.from(rows.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([_, blocks]) => blocks);
  });

  // Group blocks by rows for rendering with row-level styling
  // For linear mode: each block is its own row (based on order)
  // For grid mode: blocks are grouped by gridRow property
  rowsWithStyling = computed(() => {
    const mode = this.layoutMode();
    const visibleBlocks = this.blocks().filter(block => block.isVisible);
    const layout = this.pageLayout();
    const rowStylingMap = layout?.rowStyling || {};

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

  // Generate CSS variables from theme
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

  // Get custom CSS
  customCSS = computed(() => {
    const css = this.pageLayout()?.customCSS;
    return (css?.enabled && css?.css) ? css.css : '';
  });

  // Generate inline style object for theme variables
  // Always set default values so CSS variables are always defined
  themeStyles = computed(() => {
    const theme = this.pageLayout()?.theme || {};

    // Default theme values - these ensure CSS variables always exist
    const defaults = {
      '--primary-color': '#c084fc',
      '--secondary-color': '#a855f7',
      '--accent-color': '#8b5cf6',
      '--page-bg-color': '#0f0a19',
      '--page-text-color': '#b8a9d1',
      '--page-heading-color': '#e6d7ff',
      '--page-font-family': 'system-ui, -apple-system, sans-serif',
      '--page-heading-font-family': 'inherit',
      '--page-font-size': '16px',
      '--section-spacing': '5rem',
      '--page-border-radius': '8px'
    };

    const spacingMap: Record<string, string> = { 'compact': '3rem', 'normal': '5rem', 'spacious': '8rem' };
    const radiusMap: Record<string, string> = { 'none': '0', 'small': '4px', 'medium': '8px', 'large': '16px' };

    // Override defaults with theme values if they exist
    const styles: Record<string, string> = { ...defaults };

    if (theme.primaryColor) styles['--primary-color'] = theme.primaryColor;
    if (theme.secondaryColor) styles['--secondary-color'] = theme.secondaryColor;
    if (theme.accentColor) styles['--accent-color'] = theme.accentColor;
    if (theme.backgroundColor) styles['--page-bg-color'] = theme.backgroundColor;
    if (theme.textColor) styles['--page-text-color'] = theme.textColor;
    if (theme.headingColor) styles['--page-heading-color'] = theme.headingColor;
    if (theme.fontFamily && theme.fontFamily !== 'system') styles['--page-font-family'] = theme.fontFamily;
    if (theme.headingFontFamily) styles['--page-heading-font-family'] = theme.headingFontFamily;
    if (theme.fontSize) styles['--page-font-size'] = theme.fontSize;
    if (theme.sectionSpacing) styles['--section-spacing'] = spacingMap[theme.sectionSpacing];
    if (theme.borderRadius) styles['--page-border-radius'] = radiusMap[theme.borderRadius];

    return styles;
  });

  async ngOnInit() {
    // Set up auto-save with 3-second debounce
    this.autoSaveSubscription = this.saveSubject.pipe(
      debounceTime(3000)
    ).subscribe(() => {
      this.saveDraft();
    });

    try {
      this.loading.set(true);
      this.error.set(null);

      // Get page ID from route params
      const pageId = this.route.snapshot.paramMap.get('id');

      if (!pageId) {
        throw new Error('Page ID not provided');
      }

      // Check if page data was passed via router state (newly created page)
      const navigationState = history.state;
      if (navigationState?.pageData) {
        console.log('Using page data from navigation state');
        const layout = navigationState.pageData as PageLayout;
        this.pageLayout.set(layout);

        // Load the appropriate blocks for editing
        const blocksToEdit = this.getEditableBlocks(layout);
        this.blocks.set([...blocksToEdit].sort((a, b) => a.order - b.order));
        this.layoutMode.set(layout.layoutMode || 'linear');

        // Set initial save status
        this.saveStatus.set(this.determineInitialStatus(layout));
        this.hasUnsavedChanges.set(false);

        this.loading.set(false);
        return;
      }

      // Load page layout from Firestore (fallback)
      this.pageLayoutService.getPageById(pageId).subscribe({
        next: (layout) => {
          if (!layout) {
            this.error.set('Page not found');
          } else {
            console.log('Loaded page layout:', layout);
            console.log('Theme from Firestore:', layout.theme);
            this.pageLayout.set(layout);

            // Load the appropriate blocks for editing
            const blocksToEdit = this.getEditableBlocks(layout);
            this.blocks.set([...blocksToEdit].sort((a, b) => a.order - b.order));
            // Set layout mode from page layout (default to linear)
            this.layoutMode.set(layout.layoutMode || 'linear');

            // Set initial save status
            this.saveStatus.set(this.determineInitialStatus(layout));
            this.hasUnsavedChanges.set(false);
          }
          this.loading.set(false);
        },
        error: (err) => {
          console.error('Error loading page:', err);
          this.error.set('Failed to load page');
          this.loading.set(false);
        }
      });
    } catch (err) {
      console.error('Error initializing page editor:', err);
      this.error.set('An error occurred');
      this.loading.set(false);
    }
  }

  /**
   * Add a new block to the page
   */
  addBlock(type: 'hero' | 'text-content' | 'image-gallery' | 'cta' | 'video' | 'spacer' | 'quote' | 'pricing-card' | 'form' | 'process-steps' | 'grid' | 'button') {
    let newBlock: ContentBlock;

    switch (type) {
      case 'hero':
        newBlock = createDefaultHeroBlock();
        break;
      case 'text-content':
        newBlock = createDefaultTextContentBlock();
        break;
      case 'image-gallery':
        newBlock = createDefaultGalleryBlock();
        break;
      case 'cta':
        newBlock = createDefaultCTABlock();
        break;
      case 'video':
        newBlock = createDefaultVideoBlock();
        break;
      case 'spacer':
        newBlock = createDefaultSpacerBlock();
        break;
      case 'quote':
        newBlock = createDefaultQuoteBlock();
        break;
      case 'pricing-card':
        newBlock = createDefaultPricingCardBlock();
        break;
      case 'form':
        newBlock = createDefaultFormBlock();
        break;
      case 'process-steps':
        newBlock = createDefaultProcessStepsBlock();
        break;
      case 'grid':
        newBlock = createDefaultGridBlock();
        break;
      case 'button':
        newBlock = createDefaultButtonBlock();
        break;
    }

    // Set order to be at the end
    newBlock.order = this.blocks().length;

    // If in grid mode, set grid properties
    if (this.layoutMode() === 'grid') {
      // Use the columnSpan from the factory function (or default to 1)
      const blockColumnSpan = newBlock.columnSpan || 1;

      const gridRows = this.getGridRows();
      if (gridRows.length > 0) {
        const lastRowData = gridRows[gridRows.length - 1];
        const lastRowIndex = lastRowData.rowNumber - 1; // Convert display number back to 0-based

        // Calculate used columns in the last row
        let usedColumns = 0;
        lastRowData.blocks.forEach((block: ContentBlock) => {
          usedColumns += block.columnSpan || 1;
        });

        // Check if block fits in the last row
        if (usedColumns + blockColumnSpan <= 3) {
          // Block fits in the last row
          newBlock.gridRow = lastRowIndex;
          newBlock.gridColumn = usedColumns;
          // Keep the columnSpan from factory function
        } else {
          // Block doesn't fit, create new row
          newBlock.gridRow = lastRowIndex + 1;
          newBlock.gridColumn = 0;
          // Keep the columnSpan from factory function
        }
      } else {
        // No rows yet, start at row 0
        newBlock.gridRow = 0;
        newBlock.gridColumn = 0;
        // Keep the columnSpan from factory function
      }
    }

    // Add to blocks array
    this.blocks.update(blocks => [...blocks, newBlock]);

    // Select the new block
    this.selectedBlockId.set(newBlock.id);

    // Trigger auto-save
    this.triggerAutoSave();
  }

  /**
   * Handle block reordering via drag-drop (linear mode)
   */
  onBlockDropped(event: CdkDragDrop<ContentBlock[]>) {
    const blocks = [...this.blocks()];
    moveItemInArray(blocks, event.previousIndex, event.currentIndex);

    // Update order property
    blocks.forEach((block, index) => {
      block.order = index;
      block.updatedAt = new Date();
    });

    this.blocks.set(blocks);
    this.triggerAutoSave();
  }

  /**
   * Handle block reordering via drag-drop (grid mode)
   */
  onGridBlockDropped(event: CdkDragDrop<{rowIndex: number}>) {
    const draggedBlock = event.item.data as ContentBlock;
    const targetRowIndex = event.container.data.rowIndex;
    const previousRowIndex = event.previousContainer.data.rowIndex;

    // Get blocks in the target row sorted by gridColumn
    const targetRowBlocks = this.blocks()
      .filter(b => (b.gridRow ?? 0) === targetRowIndex && b.id !== draggedBlock.id)
      .sort((a, b) => (a.gridColumn ?? 0) - (b.gridColumn ?? 0));

    // Check if adding this block would exceed 3 columns
    const draggedBlockSpan = draggedBlock.columnSpan || 1;
    const targetRowUsedColumns = targetRowBlocks.reduce((sum, b) => sum + (b.columnSpan || 1), 0);
    const totalColumnsAfterDrop = targetRowUsedColumns + draggedBlockSpan;

    // Prevent drop if it would overflow the row
    if (totalColumnsAfterDrop > 3) {
      this.gridConstraintError.set(
        `Cannot add ${draggedBlockSpan}-column block to this row. Only ${3 - targetRowUsedColumns} column(s) available.`
      );

      // Clear error after 4 seconds
      setTimeout(() => this.gridConstraintError.set(null), 4000);

      // Don't perform the drop - CDK will return block to original position
      return;
    }

    // Clear any previous error
    this.gridConstraintError.set(null);

    // Calculate the new column position based on drop index
    let newColumn = event.currentIndex;

    // Adjust column if blocks before it take up space
    if (targetRowBlocks.length > 0 && event.currentIndex > 0) {
      const blocksBeforeIndex = Math.min(event.currentIndex, targetRowBlocks.length);
      const blocksBeforeCursor = targetRowBlocks.slice(0, blocksBeforeIndex);
      newColumn = blocksBeforeCursor.reduce((sum, block) => sum + (block.columnSpan || 1), 0);
    }

    // Validate the new position doesn't overflow
    const columnSpan = draggedBlock.columnSpan || 1;
    if (newColumn + columnSpan > 3) {
      newColumn = 3 - columnSpan;
    }

    // Update all blocks
    const blocks = this.blocks().map(block => {
      if (block.id === draggedBlock.id) {
        return {
          ...block,
          gridRow: targetRowIndex,
          gridColumn: newColumn,
          updatedAt: new Date()
        };
      }
      return block;
    });

    this.blocks.set(blocks);
    this.triggerAutoSave();
  }

  /**
   * Select a block for editing
   */
  selectBlock(blockId: string) {
    this.selectedBlockId.set(blockId);
    this.selectedRow.set(null); // Deselect row when block is selected
    // Collapse expanded panel when selecting a block
    this.isHoveringMultiBlockRow.set(false);
    // Auto-open settings panel in split view when a block is selected
    if (this.splitViewMode()) {
      this.settingsPanelOpen.set(true);
    }
  }

  /**
   * Toggle settings panel visibility (for split view mode)
   */
  toggleSettingsPanel() {
    this.settingsPanelOpen.set(!this.settingsPanelOpen());
  }

  /**
   * Close settings panel
   */
  closeSettingsPanel() {
    this.settingsPanelOpen.set(false);
  }

  /**
   * Expand panel on hover over multi-block rows
   */
  onMultiBlockRowEnter(blocksCount: number) {
    if (blocksCount > 1) {
      this.isHoveringMultiBlockRow.set(true);
    }
  }

  /**
   * Collapse panel when mouse leaves multi-block row
   */
  onMultiBlockRowLeave() {
    this.isHoveringMultiBlockRow.set(false);
  }

  /**
   * Handle asset selector visibility change from block settings components
   * Expands the settings panel in split view when asset selector opens
   */
  onAssetSelectorVisibilityChange(isOpen: boolean) {
    this.assetSelectorOpen.set(isOpen);
  }

  /**
   * Select a row
   */
  selectRow(rowNumber: number) {
    this.selectedRow.set(rowNumber);
    this.selectedBlockId.set(null); // Deselect block when row is selected
    // Auto-open settings panel in split view when a row is selected
    if (this.splitViewMode()) {
      this.settingsPanelOpen.set(true);
    }
  }

  /**
   * Duplicate a block
   */
  duplicateBlock(blockId: string) {
    const originalBlock = this.blocks().find(b => b.id === blockId);
    if (!originalBlock) return;

    const duplicatedBlock: ContentBlock = {
      ...originalBlock,
      id: crypto.randomUUID(),
      order: originalBlock.order + 1,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const blocks = [...this.blocks()];
    const insertIndex = blocks.findIndex(b => b.id === blockId) + 1;
    blocks.splice(insertIndex, 0, duplicatedBlock);

    // Reorder all blocks after insertion
    blocks.forEach((block, index) => {
      block.order = index;
    });

    this.blocks.set(blocks);
    this.selectedBlockId.set(duplicatedBlock.id);
    this.triggerAutoSave();
  }

  /**
   * Delete a block
   */
  deleteBlock(blockId: string) {
    const blocks = this.blocks().filter(b => b.id !== blockId);

    // Reorder remaining blocks
    blocks.forEach((block, index) => {
      block.order = index;
    });

    this.blocks.set(blocks);

    // Clear selection if deleted block was selected
    if (this.selectedBlockId() === blockId) {
      this.selectedBlockId.set(null);
    }

    this.triggerAutoSave();
  }

  /**
   * Toggle block visibility
   */
  toggleBlockVisibility(blockId: string) {
    const blocks = this.blocks().map(block => {
      if (block.id === blockId) {
        return {
          ...block,
          isVisible: !block.isVisible,
          updatedAt: new Date()
        };
      }
      return block;
    });

    this.blocks.set(blocks);
    this.triggerAutoSave();
  }

  /**
   * Trigger auto-save
   */
  private triggerAutoSave() {
    this.hasUnsavedChanges.set(true);
    this.saveStatus.set('unsaved');
    this.saveSubject.next();
  }

  /**
   * Save draft (can be called manually or via auto-save)
   * For published pages, saves to draftBlocks keeping the published version live
   * For draft pages, updates blocks directly
   */
  async saveDraft() {
    const layout = this.pageLayout();
    if (!layout) return;

    // Guard: Don't save if there are no unsaved changes
    // This prevents auto-save from triggering after a publish
    if (!this.hasUnsavedChanges()) {
      console.log('Skipping save - no unsaved changes');
      return;
    }

    this.saving.set(true);
    this.saveStatus.set('saving');

    try {
      // Update blocks via service (handles draft vs published logic)
      await firstValueFrom(this.pageLayoutService.updateBlocks(layout.id, this.blocks()));

      // Update page metadata (title, slug, SEO, theme, customCSS, rowStyling)
      // Filter out undefined values to avoid Firestore errors
      const metadata: any = {
        pageTitle: layout.pageTitle,
        pageSlug: layout.pageSlug
      };
      if (layout.seo !== undefined) metadata.seo = layout.seo;
      if (layout.theme !== undefined) metadata.theme = layout.theme;
      if (layout.customCSS !== undefined) metadata.customCSS = layout.customCSS;
      if (layout.rowStyling !== undefined) {
        // Clean undefined values from rowStyling to avoid Firestore errors
        metadata.rowStyling = this.cleanUndefinedValues(layout.rowStyling);
      }

      await firstValueFrom(this.pageLayoutService.updatePageMetadata(layout.id, metadata));

      // Update local state
      if (layout.status === 'published') {
        // For published pages, mark as having draft changes
        this.pageLayout.update(p => p ? { ...p, draftBlocks: this.blocks(), hasDraftChanges: true } : p);
      }

      this.hasUnsavedChanges.set(false);
      this.lastSavedAt.set(new Date());
      this.saveStatus.set('saved'); // Shows "Draft Saved"
      console.log('Draft saved successfully');
    } catch (err) {
      console.error('Error saving draft:', err);
      this.saveStatus.set('unsaved');
      // Optionally show error to user
    } finally {
      this.saving.set(false);
    }
  }

  /**
   * Publish page
   * Saves any unsaved changes first, then publishes (copies draftBlocks to blocks)
   */
  async publishPage() {
    const layout = this.pageLayout();
    if (!layout) return;

    this.saving.set(true);
    this.saveStatus.set('saving');

    try {
      // First, save any unsaved block changes
      if (this.hasUnsavedChanges()) {
        await firstValueFrom(this.pageLayoutService.updateBlocks(layout.id, this.blocks()));
      }

      // Always save metadata before publishing to ensure theme/CSS/rowStyling are persisted
      console.log('Current pageLayout before publish:', layout);
      console.log('Current theme before publish:', layout.theme);

      const metadata: any = {
        pageTitle: layout.pageTitle,
        pageSlug: layout.pageSlug
      };
      // Use != to check for both null and undefined
      if (layout.seo != null) metadata.seo = layout.seo;
      if (layout.theme != null) metadata.theme = layout.theme;
      if (layout.customCSS != null) metadata.customCSS = layout.customCSS;
      if (layout.rowStyling != null) metadata.rowStyling = layout.rowStyling;

      console.log('Publishing with metadata:', metadata);
      console.log('Theme in metadata:', metadata.theme);

      await firstValueFrom(this.pageLayoutService.updatePageMetadata(layout.id, metadata));
      console.log('Metadata saved successfully');

      // Then publish the page (service will copy draftBlocks to blocks)
      await firstValueFrom(this.pageLayoutService.publishPage(layout.id));

      // Update the page layout status and increment version
      this.pageLayout.update(p => {
        if (!p) return p;
        const newVersion = (p.version || 1) + 1;
        return {
          ...p,
          status: 'published',
          version: newVersion,
          publishedVersion: newVersion,
          blocks: this.blocks(), // Published blocks are now the current blocks
          draftBlocks: [], // Clear draft blocks
          hasDraftChanges: false
        };
      });

      this.hasUnsavedChanges.set(false);
      this.lastSavedAt.set(new Date());
      this.saveStatus.set('published');

      // Clear any pending auto-save to prevent it from running after publish
      this.cancelPendingAutoSave();

      console.log('Page published successfully');
    } catch (err) {
      console.error('Error publishing page:', err);
      this.error.set('Failed to publish page');
      this.saveStatus.set('unsaved');
    } finally {
      this.saving.set(false);
    }
  }

  /**
   * Cancel any pending auto-save
   * Used when publishing to prevent auto-save from running after publish
   */
  private cancelPendingAutoSave() {
    // Unsubscribe from the existing auto-save subscription
    if (this.autoSaveSubscription) {
      this.autoSaveSubscription.unsubscribe();
    }

    // Create a new Subject to clear the debounce queue
    this.saveSubject = new Subject<void>();

    // Re-subscribe with the same debounce logic
    this.autoSaveSubscription = this.saveSubject.pipe(
      debounceTime(3000)
    ).subscribe(() => {
      this.saveDraft();
    });
  }

  /**
   * Open template selector
   */
  openTemplateSelector(): void {
    this.showTemplateSelector.set(true);
  }

  /**
   * Close template selector
   */
  closeTemplateSelector(): void {
    this.showTemplateSelector.set(false);
  }

  /**
   * Apply selected template blocks
   */
  applyTemplate(templateBlocks: ContentBlock[]): void {
    // Replace existing blocks with template blocks
    this.blocks.set(templateBlocks);

    // Close the template selector
    this.showTemplateSelector.set(false);

    // Trigger auto-save
    this.triggerAutoSave();

    // Select the first block if there are any
    if (templateBlocks.length > 0) {
      this.selectedBlockId.set(templateBlocks[0].id);
    }
  }

  /**
   * Cleanup when component is destroyed
   */
  ngOnDestroy() {
    if (this.autoSaveSubscription) {
      this.autoSaveSubscription.unsubscribe();
    }

    // Clean up theme CSS variables from document root
    const root = document.documentElement;
    const styles = this.themeStyles();
    Object.keys(styles).forEach(property => {
      root.style.removeProperty(property);
    });
  }

  /**
   * Navigate back to page list
   */
  goBack() {
    this.router.navigate(['/page-management']);
  }

  /**
   * Update page title
   */
  updatePageTitle(title: string) {
    const layout = this.pageLayout();
    if (!layout) return;

    this.pageLayout.update(p => p ? { ...p, pageTitle: title } : p);
    this.triggerAutoSave();
  }

  /**
   * Update page slug
   */
  updatePageSlug(slug: string) {
    const layout = this.pageLayout();
    if (!layout) return;

    // Sanitize slug: lowercase, replace spaces with hyphens, remove special chars
    const sanitizedSlug = slug
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '');

    this.pageLayout.update(p => p ? { ...p, pageSlug: sanitizedSlug } : p);
    this.triggerAutoSave();
  }

  /**
   * Update meta description
   */
  updateMetaDescription(description: string) {
    const layout = this.pageLayout();
    if (!layout) return;

    this.pageLayout.update(p => {
      if (!p) return p;
      return {
        ...p,
        seo: {
          ...p.seo,
          description
        }
      };
    });
    this.triggerAutoSave();
  }

  /**
   * Toggle custom CSS section
   */
  toggleCustomCSSSection() {
    this.showCustomCSSSection.update(v => !v);
  }

  /**
   * Toggle custom CSS enabled state
   */
  toggleCustomCSS(enabled: boolean) {
    const layout = this.pageLayout();
    if (!layout) return;

    this.pageLayout.update(p => {
      if (!p) return p;
      return {
        ...p,
        customCSS: {
          ...(p.customCSS || {}),
          enabled
        }
      };
    });
    this.triggerAutoSave();
  }

  /**
   * Update custom CSS code
   */
  updateCustomCSS(css: string) {
    const layout = this.pageLayout();
    if (!layout) return;

    this.pageLayout.update(p => {
      if (!p) return p;
      return {
        ...p,
        customCSS: {
          ...(p.customCSS || {}),
          css
        }
      };
    });
    this.triggerAutoSave();
  }

  /**
   * Get row styling for a specific row number
   */
  getRowStyling(rowNumber: number) {
    const layout = this.pageLayout();
    if (!layout || !layout.rowStyling) return {};
    return layout.rowStyling[rowNumber] || {};
  }

  /**
   * Update row styling for a specific row
   */
  updateRowStyling(rowNumber: number, styling: any) {
    const layout = this.pageLayout();
    if (!layout) return;

    this.pageLayout.update(p => {
      if (!p) return p;
      return {
        ...p,
        rowStyling: {
          ...(p.rowStyling || {}),
          [rowNumber]: styling  // Replace entire styling object, don't merge
        }
      };
    });
    this.triggerAutoSave();
  }

  /**
   * Get row number for the selected block
   */
  getSelectedBlockRowNumber(): number {
    const block = this.selectedBlock();
    if (!block) return 0;

    const mode = this.layoutMode();
    if (mode === 'linear') {
      // In linear mode, row number is the block's order
      return block.order;
    } else {
      // In grid mode, use gridRow property
      return block.gridRow ?? 0;
    }
  }

  /**
   * Get the block type label for display
   */
  getBlockTypeLabel(type: string): string {
    const labels: Record<string, string> = {
      'hero': 'Hero',
      'text-content': 'Text',
      'image-gallery': 'Gallery',
      'cta': 'CTA',
      'video': 'Video',
      'spacer': 'Spacer',
      'quote': 'Quote',
      'pricing-card': 'Pricing',
      'form': 'Form',
      'process-steps': 'Steps',
      'grid': 'Grid',
      'button': 'Button'
    };
    return labels[type] || type;
  }

  /**
   * Get display name for a block
   */
  getBlockDisplayName(block: ContentBlock): string {
    switch (block.type) {
      case 'hero':
        return (block.config as any).title || 'Hero Block';
      case 'text-content':
        return (block.config as any).heading || 'Text Content';
      case 'image-gallery':
        return (block.config as any).heading || 'Gallery';
      case 'cta':
        return (block.config as any).heading || 'Call to Action';
      case 'video':
        return (block.config as any).title || 'Video Block';
      case 'spacer':
        const spacerConfig = block.config as any;
        return `Spacer (${spacerConfig.height})`;
      case 'quote':
        const quoteAuthor = (block.config as any).author;
        return quoteAuthor ? `Quote - ${quoteAuthor}` : 'Quote Block';
      case 'pricing-card':
        return (block.config as any).packageName || 'Pricing Card';
      case 'form':
        return (block.config as any).title || 'Form';
      case 'process-steps':
        return (block.config as any).heading || 'Process Steps';
      case 'grid':
        const gridConfig = block.config as any;
        const childCount = gridConfig.children?.length || 0;
        return `Grid (${gridConfig.columns} cols, ${childCount} items)`;
      case 'button':
        return (block.config as any).text || 'Button';
      default:
        return 'Unknown Block';
    }
  }

  /**
   * Handle block updates from settings components
   */
  onBlockUpdate(updatedBlock: ContentBlock) {
    const blocks = this.blocks().map(block =>
      block.id === updatedBlock.id ? updatedBlock : block
    );
    this.blocks.set(blocks);
    this.triggerAutoSave();
  }

  /**
   * Handle block styling updates
   */
  onBlockStylingUpdate(updatedStyling: any) {
    const selectedBlock = this.selectedBlock();
    if (!selectedBlock) return;

    const blocks = this.blocks().map(block => {
      if (block.id === selectedBlock.id) {
        return {
          ...block,
          styling: updatedStyling,
          updatedAt: new Date()
        };
      }
      return block;
    });

    this.blocks.set(blocks);
    this.triggerAutoSave();
  }

  /**
   * Toggle between linear and grid layout modes
   */
  toggleLayoutMode() {
    const newMode = this.layoutMode() === 'linear' ? 'grid' : 'linear';
    this.layoutMode.set(newMode);

    // Update page layout and save
    const layout = this.pageLayout();
    if (layout) {
      this.pageLayoutService.updateLayoutMode(layout.id, newMode).subscribe({
        next: () => {
          console.log('Layout mode updated to:', newMode);
        },
        error: (err) => {
          console.error('Error updating layout mode:', err);
        }
      });
    }
  }

  /**
   * Toggle between edit and preview modes
   */
  togglePreviewMode() {
    this.previewMode.set(!this.previewMode());

    // Clear selection when entering preview mode
    if (this.previewMode()) {
      this.selectedBlockId.set(null);
      // Reset to desktop view when entering preview
      this.previewDevice.set('desktop');
      // Exit split view when entering full preview
      this.splitViewMode.set(false);
    }
  }

  /**
   * Toggle split view mode (live preview alongside editor)
   */
  toggleSplitView() {
    this.splitViewMode.set(!this.splitViewMode());

    // Exit preview mode when entering split view
    if (this.splitViewMode() && this.previewMode()) {
      this.previewMode.set(false);
    }

    // Close settings panel by default in split view unless a block is selected
    if (this.splitViewMode() && !this.selectedBlockId()) {
      this.settingsPanelOpen.set(false);
    }
  }

  /**
   * Set the preview device type
   */
  setPreviewDevice(device: 'desktop' | 'tablet' | 'mobile') {
    this.previewDevice.set(device);
  }

  /**
   * Get all grid rows including empty ones
   */
  getGridRows(): Array<{ rowNumber: number; blocks: ContentBlock[]; isEmpty: boolean }> {
    if (this.layoutMode() !== 'grid') return [];

    const blocks = this.blocks();
    const maxRow = this.getMaxGridRow();

    // Create all rows from 0 to maxRow
    const rows: Array<{ rowNumber: number; blocks: ContentBlock[]; isEmpty: boolean }> = [];

    for (let i = 0; i <= maxRow; i++) {
      const rowBlocks = blocks
        .filter(b => (b.gridRow ?? 0) === i)
        .sort((a, b) => (a.gridColumn ?? 0) - (b.gridColumn ?? 0));

      rows.push({
        rowNumber: i + 1,
        blocks: rowBlocks,
        isEmpty: rowBlocks.length === 0
      });
    }

    return rows;
  }

  /**
   * Get all drop list IDs for connecting drag-drop between rows
   */
  getConnectedDropLists(): string[] {
    const maxRow = this.getMaxGridRow();
    const ids: string[] = [];

    for (let i = 0; i <= maxRow; i++) {
      ids.push(`grid-row-${i}`);
    }

    return ids;
  }

  /**
   * Get the maximum row number currently in use
   */
  private getMaxGridRow(): number {
    const blocks = this.blocks();
    if (blocks.length === 0) return 0;

    return Math.max(...blocks.map(block => block.gridRow ?? 0));
  }

  /**
   * Update block grid position
   */
  updateBlockGridPosition(blockId: string, gridRow: number, gridColumn: number) {
    const blocks = this.blocks().map(block => {
      if (block.id === blockId) {
        return {
          ...block,
          gridRow,
          gridColumn,
          updatedAt: new Date()
        };
      }
      return block;
    });

    this.blocks.set(blocks);
    this.triggerAutoSave();
  }

  /**
   * Update block column span
   */
  updateBlockColumnSpan(blockId: string, columnSpan: 1 | 2 | 3) {
    const blocks = this.blocks().map(block => {
      if (block.id === blockId) {
        const currentColumn = block.gridColumn || 0;

        // Validate that the new span doesn't overflow the 3-column grid
        // If it would overflow, adjust the column position
        let newColumn = currentColumn;
        if (currentColumn + columnSpan > 3) {
          newColumn = 3 - columnSpan;
        }

        return {
          ...block,
          gridColumn: newColumn,
          columnSpan,
          updatedAt: new Date()
        };
      }
      return block;
    });

    this.blocks.set(blocks);
    this.triggerAutoSave();
  }

  /**
   * Update block horizontal alignment
   */
  updateBlockAlignment(blockId: string, alignment: 'left' | 'center' | 'right') {
    const blocks = this.blocks().map(block => {
      if (block.id === blockId) {
        return {
          ...block,
          horizontalAlignment: alignment,
          updatedAt: new Date()
        };
      }
      return block;
    });

    this.blocks.set(blocks);
    this.triggerAutoSave();
  }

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
   * Check if the current block's row is full (3 columns)
   * When a row is full, alignment doesn't make sense
   */
  isRowFull(blockId: string): boolean {
    const block = this.blocks().find(b => b.id === blockId);
    if (!block || block.gridRow === undefined) return false;

    const rowBlocks = this.blocks().filter(b => (b.gridRow ?? 0) === (block.gridRow ?? 0));
    const totalSpan = rowBlocks.reduce((sum, b) => sum + (b.columnSpan || 1), 0);

    return totalSpan >= 3;
  }

  /**
   * Get available columns in the current block's row
   */
  getAvailableColumnsInRow(blockId: string): number {
    const block = this.blocks().find(b => b.id === blockId);
    if (!block || block.gridRow === undefined) return 3;

    const rowBlocks = this.blocks().filter(b => (b.gridRow ?? 0) === (block.gridRow ?? 0) && b.id !== blockId);
    const usedByOthers = rowBlocks.reduce((sum, b) => sum + (b.columnSpan || 1), 0);

    return 3 - usedByOthers;
  }

  /**
   * Check if a specific column span is allowed for a block
   */
  canSetColumnSpan(blockId: string, newSpan: 1 | 2 | 3): boolean {
    const availableColumns = this.getAvailableColumnsInRow(blockId);
    return newSpan <= availableColumns;
  }


  /**
   * Add a new empty row after the specified row
   */
  addNewRowAfter(rowIndex: number) {
    // Shift all blocks in rows after this one down by 1
    const blocks = this.blocks().map(block => {
      if ((block.gridRow ?? 0) > rowIndex) {
        return {
          ...block,
          gridRow: (block.gridRow ?? 0) + 1,
          updatedAt: new Date()
        };
      }
      return block;
    });

    this.blocks.set(blocks);
    this.triggerAutoSave();
  }

  /**
   * Delete an empty row (can only delete if no blocks in it)
   */
  deleteRow(rowIndex: number) {
    const blocksInRow = this.blocks().filter(b => (b.gridRow ?? 0) === rowIndex);

    // Can't delete a row with blocks in it
    if (blocksInRow.length > 0) {
      return;
    }

    // Shift all blocks in rows after this one up by 1
    const blocks = this.blocks().map(block => {
      if ((block.gridRow ?? 0) > rowIndex) {
        return {
          ...block,
          gridRow: (block.gridRow ?? 0) - 1,
          updatedAt: new Date()
        };
      }
      return block;
    });

    this.blocks.set(blocks);
    this.triggerAutoSave();
  }

  /**
   * Handle row reordering via drag-drop
   */
  onRowDropped(event: CdkDragDrop<Array<{ rowNumber: number; blocks: ContentBlock[] }>>) {
    const rows = event.container.data;
    const previousRowIndex = event.previousIndex;
    const currentRowIndex = event.currentIndex;

    if (previousRowIndex === currentRowIndex) {
      return; // No change
    }

    // Create a mapping of old row indices to new row indices
    const rowMapping = new Map<number, number>();

    rows.forEach((row, index) => {
      const oldRowIndex = row.rowNumber - 1;

      if (index === currentRowIndex) {
        // The row being moved
        rowMapping.set(previousRowIndex, currentRowIndex);
      } else if (previousRowIndex < currentRowIndex) {
        // Moving down: shift rows between previous and current up
        if (index > previousRowIndex && index <= currentRowIndex) {
          rowMapping.set(oldRowIndex, oldRowIndex - 1);
        } else {
          rowMapping.set(oldRowIndex, oldRowIndex);
        }
      } else {
        // Moving up: shift rows between current and previous down
        if (index >= currentRowIndex && index < previousRowIndex) {
          rowMapping.set(oldRowIndex, oldRowIndex + 1);
        } else {
          rowMapping.set(oldRowIndex, oldRowIndex);
        }
      }
    });

    // Update all blocks with new row indices
    const blocks = this.blocks().map(block => {
      const currentRow = block.gridRow ?? 0;
      const newRow = rowMapping.get(currentRow);

      if (newRow !== undefined && newRow !== currentRow) {
        return {
          ...block,
          gridRow: newRow,
          updatedAt: new Date()
        };
      }
      return block;
    });

    this.blocks.set(blocks);
    this.triggerAutoSave();
  }

  /**
   * Get the blocks that should be edited
   * For published pages with draft changes, use draftBlocks
   * Otherwise use blocks
   */
  private getEditableBlocks(layout: PageLayout): ContentBlock[] {
    if (layout.status === 'published' && layout.draftBlocks && layout.draftBlocks.length > 0) {
      return layout.draftBlocks;
    }
    return layout.blocks || [];
  }

  /**
   * Determine the initial status to display
   */
  private determineInitialStatus(layout: PageLayout): 'unsaved' | 'saving' | 'saved' | 'published' {
    if (layout.status === 'published' && layout.hasDraftChanges) {
      return 'saved'; // Has unpublished draft changes
    }
    return layout.status === 'published' ? 'published' : 'saved';
  }

  /**
   * Revert draft changes to the published version
   * Only available for published pages with draft changes
   */
  async revertToPublished() {
    const layout = this.pageLayout();
    if (!layout || layout.status !== 'published') {
      return;
    }

    // Confirm with user
    if (!confirm('Are you sure you want to discard all draft changes and revert to the published version? This cannot be undone.')) {
      return;
    }

    this.saving.set(true);

    try {
      // Call service to revert and get published blocks
      const publishedBlocks = await firstValueFrom(this.pageLayoutService.revertToPublished(layout.id));

      // Update local state
      this.blocks.set([...publishedBlocks].sort((a, b) => a.order - b.order));
      this.pageLayout.update(p => p ? {
        ...p,
        draftBlocks: [],
        hasDraftChanges: false
      } : p);

      this.hasUnsavedChanges.set(false);
      this.saveStatus.set('published');
      this.lastSavedAt.set(new Date());

      // Cancel any pending auto-save
      this.cancelPendingAutoSave();

      console.log('Reverted to published version');
    } catch (err) {
      console.error('Error reverting to published:', err);
      this.error.set('Failed to revert to published version');
    } finally {
      this.saving.set(false);
    }
  }

  /**
   * Check if revert to published is available
   */
  canRevertToPublished(): boolean {
    const layout = this.pageLayout();
    return layout?.status === 'published' && (layout.hasDraftChanges === true || this.hasUnsavedChanges());
  }

  /**
   * Recursively remove undefined values from an object
   * This is needed because Firestore doesn't accept undefined values
   */
  private cleanUndefinedValues<T>(obj: T): T {
    if (obj === null || obj === undefined) {
      return obj;
    }

    if (Array.isArray(obj)) {
      return obj.map(item => this.cleanUndefinedValues(item)) as T;
    }

    if (typeof obj === 'object') {
      const cleaned: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(obj)) {
        if (value !== undefined) {
          cleaned[key] = this.cleanUndefinedValues(value);
        }
      }
      return cleaned as T;
    }

    return obj;
  }
}
