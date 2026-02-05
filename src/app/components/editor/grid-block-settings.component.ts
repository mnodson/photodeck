import { Component, input, output, effect, ChangeDetectionStrategy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  ContentBlock,
  GridBlockConfig,
  GridChildBlock,
  createDefaultHeroBlock,
  createDefaultTextContentBlock,
  createDefaultGalleryBlock,
  createDefaultCTABlock,
  createDefaultVideoBlock,
  createDefaultQuoteBlock,
  createDefaultPricingCardBlock,
  createDefaultSpacerBlock
} from '../../models/page-layout.model';
import { HeroBlockSettingsComponent } from './hero-block-settings.component';
import { TextContentBlockSettingsComponent } from './text-content-block-settings.component';
import { GalleryBlockSettingsComponent } from './gallery-block-settings.component';
import { CTABlockSettingsComponent } from './cta-block-settings.component';
import { VideoBlockSettingsComponent } from './video-block-settings.component';
import { SpacerBlockSettingsComponent } from './spacer-block-settings.component';
import { QuoteBlockSettingsComponent } from './quote-block-settings.component';
import { PricingCardBlockSettingsComponent } from './pricing-card-block-settings.component';

interface BlockOption {
  type: string;
  name: string;
  icon: string;
}

@Component({
  selector: 'app-grid-block-settings',
  imports: [
    CommonModule,
    FormsModule,
    HeroBlockSettingsComponent,
    TextContentBlockSettingsComponent,
    GalleryBlockSettingsComponent,
    CTABlockSettingsComponent,
    VideoBlockSettingsComponent,
    SpacerBlockSettingsComponent,
    QuoteBlockSettingsComponent,
    PricingCardBlockSettingsComponent
  ],
  template: `
    <div class="block-settings-form">
      <!-- Sticky Header: Dimensions + Preview -->
      <div class="grid-sticky-header">
        <!-- Primary Grid Dimensions - Prominent Visual Section -->
        <div class="grid-dimensions-hero">
          <div class="dimension-card">
            <div class="dimension-visual">
              <svg viewBox="0 0 48 48" class="dimension-icon">
                <rect x="4" y="12" width="12" height="24" rx="2" fill="currentColor" opacity="0.3"/>
                <rect x="18" y="12" width="12" height="24" rx="2" fill="currentColor" opacity="0.5"/>
                <rect x="32" y="12" width="12" height="24" rx="2" fill="currentColor" opacity="0.7"/>
              </svg>
            </div>
            <div class="dimension-controls">
              <span class="dimension-label">Columns</span>
              <div class="dimension-stepper">
                <button class="stepper-btn" (click)="decrementColumns()" [disabled]="config.columns <= 1">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="5" y1="12" x2="19" y2="12"/>
                  </svg>
                </button>
                <span class="dimension-value">{{ config.columns }}</span>
                <button class="stepper-btn" (click)="incrementColumns()" [disabled]="config.columns >= 12">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="12" y1="5" x2="12" y2="19"/>
                    <line x1="5" y1="12" x2="19" y2="12"/>
                  </svg>
                </button>
              </div>
            </div>
          </div>

          <div class="dimension-separator">×</div>

          <div class="dimension-card">
            <div class="dimension-visual">
              <svg viewBox="0 0 48 48" class="dimension-icon rows">
                <rect x="8" y="4" width="32" height="10" rx="2" fill="currentColor" opacity="0.3"/>
                <rect x="8" y="17" width="32" height="10" rx="2" fill="currentColor" opacity="0.5"/>
                <rect x="8" y="30" width="32" height="10" rx="2" fill="currentColor" opacity="0.7"/>
              </svg>
            </div>
            <div class="dimension-controls">
              <span class="dimension-label">Rows</span>
              <div class="dimension-stepper">
                <button class="stepper-btn" (click)="decrementRows()">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="5" y1="12" x2="19" y2="12"/>
                  </svg>
                </button>
                <span class="dimension-value" [class.auto]="!config.rows || config.rows === 0">
                  {{ config.rows && config.rows > 0 ? config.rows : 'Auto' }}
                </span>
                <button class="stepper-btn" (click)="incrementRows()">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="12" y1="5" x2="12" y2="19"/>
                    <line x1="5" y1="12" x2="19" y2="12"/>
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Grid Preview -->
        <div class="grid-preview-section prominent">
        <div class="grid-preview" [style]="getGridPreviewContainerStyles()">
          @for (cell of getPreviewCells(); track cell.index) {
            <div
              class="preview-cell"
              [class.occupied]="cell.childIndex !== null"
              [class.selected]="cell.childIndex !== null && expandedChildIndex() === cell.childIndex"
              [style]="cell.styles"
              (click)="cell.childIndex !== null && toggleChildSettings(cell.childIndex)">
              @if (cell.childIndex !== null) {
                <span class="cell-label">#{{ cell.childIndex + 1 }}</span>
                <span class="cell-type">{{ getBlockTypeShort(config.children[cell.childIndex].block.type) }}</span>
              }
            </div>
          }
          @if (config.children.length === 0) {
            @for (i of getEmptyPreviewCells(); track i) {
              <div class="preview-cell empty"></div>
            }
          }
        </div>
        <div class="preview-stats">
          <span class="stat"><strong>{{ config.columns }}</strong> cols</span>
          <span class="stat-separator">•</span>
          <span class="stat"><strong>{{ getPreviewRowCount() }}</strong> rows</span>
          <span class="stat-separator">•</span>
          <span class="stat"><strong>{{ config.children.length }}</strong> blocks</span>
        </div>
        </div>
      </div>

      <!-- Gap & Alignment Section -->
      <div class="section-card">
        <div class="section-label">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="3" width="7" height="7"/>
            <rect x="14" y="3" width="7" height="7"/>
            <rect x="14" y="14" width="7" height="7"/>
            <rect x="3" y="14" width="7" height="7"/>
          </svg>
          <span>Gap & Alignment</span>
        </div>
        <div class="settings-grid">
          <div class="setting-group compact">
            <label>Column Gap</label>
            <div class="button-group">
              <button type="button" class="option-btn" [class.active]="config.columnGap === 'none'" (click)="setGap('columnGap', 'none')">0</button>
              <button type="button" class="option-btn" [class.active]="config.columnGap === 'small'" (click)="setGap('columnGap', 'small')">S</button>
              <button type="button" class="option-btn" [class.active]="config.columnGap === 'medium'" (click)="setGap('columnGap', 'medium')">M</button>
              <button type="button" class="option-btn" [class.active]="config.columnGap === 'large'" (click)="setGap('columnGap', 'large')">L</button>
            </div>
          </div>
          <div class="setting-group compact">
            <label>Row Gap</label>
            <div class="button-group">
              <button type="button" class="option-btn" [class.active]="config.rowGap === 'none'" (click)="setGap('rowGap', 'none')">0</button>
              <button type="button" class="option-btn" [class.active]="config.rowGap === 'small'" (click)="setGap('rowGap', 'small')">S</button>
              <button type="button" class="option-btn" [class.active]="config.rowGap === 'medium'" (click)="setGap('rowGap', 'medium')">M</button>
              <button type="button" class="option-btn" [class.active]="config.rowGap === 'large'" (click)="setGap('rowGap', 'large')">L</button>
            </div>
          </div>
          <div class="setting-group compact">
            <label>Vertical Align</label>
            <div class="button-group">
              <button type="button" class="option-btn" [class.active]="config.alignItems === 'stretch'" (click)="setAlign('alignItems', 'stretch')">Fill</button>
              <button type="button" class="option-btn" [class.active]="config.alignItems === 'start'" (click)="setAlign('alignItems', 'start')">Top</button>
              <button type="button" class="option-btn" [class.active]="config.alignItems === 'center'" (click)="setAlign('alignItems', 'center')">Mid</button>
              <button type="button" class="option-btn" [class.active]="config.alignItems === 'end'" (click)="setAlign('alignItems', 'end')">End</button>
            </div>
          </div>
          <div class="setting-group compact">
            <label>Horizontal Align</label>
            <div class="button-group">
              <button type="button" class="option-btn" [class.active]="config.justifyItems === 'stretch'" (click)="setAlign('justifyItems', 'stretch')">Fill</button>
              <button type="button" class="option-btn" [class.active]="config.justifyItems === 'start'" (click)="setAlign('justifyItems', 'start')">Left</button>
              <button type="button" class="option-btn" [class.active]="config.justifyItems === 'center'" (click)="setAlign('justifyItems', 'center')">Mid</button>
              <button type="button" class="option-btn" [class.active]="config.justifyItems === 'end'" (click)="setAlign('justifyItems', 'end')">Right</button>
            </div>
          </div>
        </div>
      </div>

      <!-- Children Management Section -->
      <div class="section-card">
        <div class="section-label">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="3" width="18" height="18" rx="2"/>
            <line x1="3" y1="9" x2="21" y2="9"/>
            <line x1="9" y1="21" x2="9" y2="9"/>
          </svg>
          <span>Grid Children</span>
        </div>

        <!-- Add Child Block - Button Grid -->
        <div class="add-child">
          <label>Add Block</label>
          <div class="block-type-grid">
            @for (option of blockOptions; track option.type) {
              <button
                class="block-type-btn"
                (click)="addChildBlockOfType(option.type)"
                [title]="option.name">
                <span class="block-icon" [innerHTML]="option.icon"></span>
                <span class="block-name">{{ option.name }}</span>
              </button>
            }
          </div>
        </div>

        <!-- Children List -->
        @if (config.children.length > 0) {
          <div class="children-list">
            @for (child of config.children; track child.block.id; let i = $index) {
              <div class="child-item" [class.expanded]="expandedChildIndex() === i">
                <div class="child-header">
                  <div class="child-info">
                    <span class="child-index">#{{ i + 1 }}</span>
                    <span class="child-type">{{ getBlockTypeName(child.block.type) }}</span>
                  </div>
                  <div class="child-actions">
                    <button class="action-btn edit-btn" (click)="toggleChildSettings(i)" [title]="expandedChildIndex() === i ? 'Close settings' : 'Edit settings'">
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        @if (expandedChildIndex() === i) {
                          <polyline points="18 15 12 9 6 15"></polyline>
                        } @else {
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                        }
                      </svg>
                    </button>
                    <button class="action-btn remove-btn" (click)="removeChildBlock(i)" title="Remove block">
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M3 6h18"></path>
                        <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
                        <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
                      </svg>
                    </button>
                  </div>
                </div>

                <!-- Visual Grid Placement & Size - Combined View -->
                <div class="visual-placement-combined">
                  <div class="placement-header">
                    <span class="placement-info">
                      Position: <strong>Col {{ child.gridColumnStart || 1 }}, Row {{ child.gridRowStart || 1 }}</strong>
                    </span>
                    <span class="placement-info">
                      Size: <strong>{{ child.columnSpan || 1 }} × {{ child.rowSpan || 1 }}</strong>
                    </span>
                  </div>

                  <div class="combined-grid"
                       [style]="getCombinedGridContainerStyles()">
                    @for (cell of getCombinedGridCells(i); track cell.col + '-' + cell.row) {
                      <div
                        class="combined-cell"
                        [class.is-block]="cell.isPartOfBlock"
                        [class.is-start]="cell.isStart"
                        [class.is-other-block]="cell.isOtherBlock"
                        [class.has-right]="cell.hasRight"
                        [class.has-left]="cell.hasLeft"
                        [class.has-top]="cell.hasTop"
                        [class.has-bottom]="cell.hasBottom"
                        [style]="{'grid-column': cell.col, 'grid-row': cell.row}"
                        (click)="onCombinedCellClick(i, cell.col, cell.row)"
                        [title]="getCellTooltip(cell)">
                        @if (cell.isPartOfBlock) {
                          <span class="block-number" [class.start]="cell.isStart">#{{ i + 1 }}</span>
                        }
                        @if (cell.isOtherBlock) {
                          <span class="other-block-number" [class.start]="cell.otherBlockStart">#{{ cell.otherBlockIndex! + 1 }}</span>
                        }
                      </div>
                    }
                  </div>

                  <div class="placement-controls">
                    <div class="control-group">
                      <label>Width</label>
                      <div class="control-buttons">
                        <button
                          class="ctrl-btn"
                          (click)="adjustChildSpan(i, 'columnSpan', -1)"
                          [disabled]="(child.columnSpan || 1) <= 1">−</button>
                        <span class="ctrl-value">{{ child.columnSpan || 1 }}</span>
                        <button
                          class="ctrl-btn"
                          (click)="adjustChildSpan(i, 'columnSpan', 1)"
                          [disabled]="!canIncreaseSpan(i, 'columnSpan')">+</button>
                      </div>
                    </div>
                    <div class="control-group">
                      <label>Height</label>
                      <div class="control-buttons">
                        <button
                          class="ctrl-btn"
                          (click)="adjustChildSpan(i, 'rowSpan', -1)"
                          [disabled]="(child.rowSpan || 1) <= 1">−</button>
                        <span class="ctrl-value">{{ child.rowSpan || 1 }}</span>
                        <button
                          class="ctrl-btn"
                          (click)="adjustChildSpan(i, 'rowSpan', 1)"
                          [disabled]="!canIncreaseSpan(i, 'rowSpan')">+</button>
                      </div>
                    </div>
                  </div>
                  <div class="placement-hint">Click empty cell to move block, use +/− to resize</div>
                </div>

                <!-- Expanded Child Settings -->
                @if (expandedChildIndex() === i) {
                  <div class="child-settings">
                    @switch (child.block.type) {
                      @case ('hero') {
                        <app-hero-block-settings
                          [block]="child.block"
                          (blockChange)="onChildBlockUpdate(i, $event)"
                          (assetSelectorVisibilityChange)="onChildAssetSelectorVisibilityChange($event)">
                        </app-hero-block-settings>
                      }
                      @case ('text-content') {
                        <app-text-content-block-settings
                          [block]="child.block"
                          (blockChange)="onChildBlockUpdate(i, $event)">
                        </app-text-content-block-settings>
                      }
                      @case ('image-gallery') {
                        <app-gallery-block-settings
                          [block]="child.block"
                          (blockChange)="onChildBlockUpdate(i, $event)"
                          (assetSelectorVisibilityChange)="onChildAssetSelectorVisibilityChange($event)">
                        </app-gallery-block-settings>
                      }
                      @case ('cta') {
                        <app-cta-block-settings
                          [block]="child.block"
                          (blockChange)="onChildBlockUpdate(i, $event)">
                        </app-cta-block-settings>
                      }
                      @case ('video') {
                        <app-video-block-settings
                          [block]="child.block"
                          (blockChange)="onChildBlockUpdate(i, $event)"
                          (assetSelectorVisibilityChange)="onChildAssetSelectorVisibilityChange($event)">
                        </app-video-block-settings>
                      }
                      @case ('spacer') {
                        <app-spacer-block-settings
                          [block]="child.block"
                          (blockChange)="onChildBlockUpdate(i, $event)">
                        </app-spacer-block-settings>
                      }
                      @case ('quote') {
                        <app-quote-block-settings
                          [block]="child.block"
                          (blockChange)="onChildBlockUpdate(i, $event)">
                        </app-quote-block-settings>
                      }
                      @case ('pricing-card') {
                        <app-pricing-card-block-settings
                          [block]="child.block"
                          (blockChange)="onChildBlockUpdate(i, $event)">
                        </app-pricing-card-block-settings>
                      }
                    }
                  </div>
                }
              </div>
            }
          </div>
        } @else {
          <div class="empty-children">
            <p>No blocks added yet. Click a block type above to add it to the grid.</p>
          </div>
        }
      </div>
  `,
  styles: [`
    .block-settings-form {
      padding: 0;
    }

    /* Sticky Header Container */
    .grid-sticky-header {
      position: sticky;
      top: -2rem;
      z-index: 10;
      background: var(--bg-sidebar, #1a0a2e);
      margin: -1rem -1rem 1.5rem -1rem;
      padding: 1rem 1rem 1.25rem 1rem;
      border-bottom: 1px solid rgba(192, 132, 252, 0.3);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    }

    /* Grid Dimensions Hero Section */
    .grid-dimensions-hero {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 1rem;
      padding: 1.25rem;
      background: linear-gradient(135deg, rgba(168, 85, 247, 0.15), rgba(139, 92, 246, 0.1));
      border: 1px solid rgba(168, 85, 247, 0.3);
      border-radius: 12px;
      margin-bottom: 1rem;
    }

    .dimension-card {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.75rem;
      flex: 1;
      max-width: 140px;
    }

    .dimension-visual {
      width: 56px;
      height: 56px;
      display: flex;
      align-items: center;
      justify-content: center;

      .dimension-icon {
        width: 100%;
        height: 100%;
        color: var(--primary-purple);
      }
    }

    .dimension-controls {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.5rem;
    }

    .dimension-label {
      font-size: 0.75rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: var(--text-muted);
    }

    .dimension-stepper {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      background: rgba(15, 10, 25, 0.6);
      border: 1px solid rgba(192, 132, 252, 0.2);
      border-radius: 8px;
      padding: 0.25rem;

      .stepper-btn {
        width: 32px;
        height: 32px;
        padding: 0;
        background: transparent;
        border: none;
        border-radius: 6px;
        color: var(--light-purple);
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s;

        svg {
          width: 16px;
          height: 16px;
        }

        &:hover:not(:disabled) {
          background: rgba(192, 132, 252, 0.2);
          color: var(--primary-purple);
        }

        &:disabled {
          opacity: 0.3;
          cursor: not-allowed;
        }
      }

      .dimension-value {
        min-width: 36px;
        text-align: center;
        font-size: 1.25rem;
        font-weight: 600;
        color: var(--light-purple);

        &.auto {
          font-size: 0.85rem;
          color: var(--text-muted);
        }
      }
    }

    .dimension-separator {
      font-size: 1.5rem;
      font-weight: 300;
      color: var(--text-muted);
      opacity: 0.5;
    }

    /* Prominent Grid Preview (inside sticky header) */
    .grid-preview-section.prominent {
      margin-top: 0;
      padding-top: 0;
      border-top: none;
      margin-bottom: 0;

      .preview-stats {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 0.5rem;
        margin-top: 0.75rem;
        font-size: 0.8rem;
        color: var(--text-muted);

        .stat {
          strong {
            color: var(--light-purple);
          }
        }

        .stat-separator {
          opacity: 0.4;
        }
      }
    }

    /* Section Cards */
    .section-card {
      padding: 1rem;
      background: linear-gradient(135deg, rgba(20, 10, 35, 0.85), rgba(30, 15, 50, 0.75));
      border: 1px solid rgba(192, 132, 252, 0.3);
      border-radius: 12px;
      margin-bottom: 1rem;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25), inset 0 1px 0 rgba(192, 132, 252, 0.1);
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

    .settings-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.75rem;
    }

    .setting-group.compact {
      margin-bottom: 0;

      label {
        display: block;
        font-size: 0.7rem;
        font-weight: 500;
        color: var(--text-muted);
        margin-bottom: 0.35rem;
        text-transform: uppercase;
        letter-spacing: 0.3px;
      }
    }

    .button-group {
      display: flex;
      gap: 2px;
      background: rgba(10, 5, 20, 0.6);
      padding: 3px;
      border-radius: 6px;
      border: 1px solid rgba(192, 132, 252, 0.15);
    }

    .option-btn {
      flex: 1;
      padding: 0.4rem 0.3rem;
      background: transparent;
      border: none;
      border-radius: 4px;
      color: var(--text-muted);
      font-size: 0.7rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s;

      &:hover {
        background: rgba(192, 132, 252, 0.15);
        color: var(--light-purple);
      }

      &.active {
        background: var(--primary-purple);
        color: white;
        box-shadow: 0 2px 4px rgba(139, 92, 246, 0.3);
      }
    }

    h4 {
      color: var(--primary-purple);
      font-size: 1rem;
      font-weight: 500;
      margin: 0 0 1.5rem 0;
    }


    .setting-group {
      margin-bottom: 1.25rem;

      label {
        display: block;
        color: var(--light-purple);
        font-size: 0.85rem;
        font-weight: 400;
        margin-bottom: 0.5rem;
      }

      .setting-input {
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
      }

      .setting-select {
        width: 100%;
        padding: 0.75rem;
        background: rgba(15, 10, 25, 0.6);
        border: 1px solid rgba(192, 132, 252, 0.3);
        border-radius: 6px;
        color: var(--light-purple);
        font-size: 0.95rem;
        cursor: pointer;

        &:focus {
          outline: none;
          border-color: var(--primary-purple);
        }

        option {
          background: #1a0a2e;
          color: var(--light-purple);
        }
      }

      .help-text {
        display: block;
        color: var(--text-muted);
        font-size: 0.75rem;
        margin-top: 0.5rem;
      }
    }

    .number-input-row {
      display: flex;
      align-items: center;
      gap: 0.5rem;

      .number-input {
        text-align: center;
        width: 80px;
        flex-shrink: 0;
      }

      .step-btn {
        width: 36px;
        height: 36px;
        padding: 0;
        background: rgba(30, 20, 40, 0.6);
        border: 1px solid rgba(192, 132, 252, 0.3);
        border-radius: 6px;
        color: var(--light-purple);
        font-size: 1.2rem;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s;

        &:hover:not(:disabled) {
          background: rgba(192, 132, 252, 0.2);
          border-color: var(--primary-purple);
        }

        &:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }
      }
    }

    /* Grid Preview Styles */
    .grid-preview-section {
      margin-top: 1.5rem;
      padding-top: 1rem;
      border-top: 1px solid rgba(192, 132, 252, 0.2);

      h5 {
        margin-top: 0;
        margin-bottom: 0.75rem;
        border-top: none;
        padding-top: 0;
      }
    }

    .grid-preview {
      display: grid;
      gap: 4px;
      padding: 0.75rem;
      background: rgba(15, 10, 25, 0.6);
      border: 1px solid rgba(192, 132, 252, 0.2);
      border-radius: 8px;
      min-height: 80px;
    }

    .preview-cell {
      min-height: 36px;
      background: rgba(192, 132, 252, 0.08);
      border: 1px dashed rgba(192, 132, 252, 0.2);
      border-radius: 4px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 2px;
      transition: all 0.2s;

      &.empty {
        opacity: 0.5;
      }

      &.occupied {
        background: rgba(192, 132, 252, 0.2);
        border: 1px solid rgba(192, 132, 252, 0.4);
        cursor: pointer;

        &:hover {
          background: rgba(192, 132, 252, 0.3);
          border-color: var(--primary-purple);
        }
      }

      &.selected {
        background: rgba(192, 132, 252, 0.35);
        border: 2px solid var(--primary-purple);
        box-shadow: 0 0 8px rgba(192, 132, 252, 0.3);
      }

      .cell-label {
        font-size: 0.7rem;
        font-weight: 600;
        color: var(--primary-purple);
      }

      .cell-type {
        font-size: 0.6rem;
        color: var(--text-muted);
        text-transform: uppercase;
        letter-spacing: 0.3px;
      }
    }

    .preview-info {
      display: flex;
      justify-content: center;
      gap: 1rem;
      margin-top: 0.5rem;
      padding-top: 0.5rem;

      span {
        font-size: 0.7rem;
        color: var(--text-muted);
        padding: 0.2rem 0.5rem;
        background: rgba(30, 20, 40, 0.4);
        border-radius: 4px;
      }
    }

    .add-child {
      margin-bottom: 1rem;

      label {
        display: block;
        color: var(--light-purple);
        font-size: 0.85rem;
        margin-bottom: 0.5rem;
      }
    }

    .block-type-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 0.5rem;
    }

    .block-type-btn {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.25rem;
      padding: 0.6rem 0.4rem;
      background: rgba(30, 20, 40, 0.6);
      border: 1px solid rgba(192, 132, 252, 0.2);
      border-radius: 6px;
      color: var(--text-muted);
      cursor: pointer;
      transition: all 0.2s;

      &:hover {
        background: rgba(192, 132, 252, 0.15);
        border-color: rgba(192, 132, 252, 0.4);
        color: var(--light-purple);

        .block-icon {
          color: var(--primary-purple);
        }
      }

      .block-icon {
        display: flex;
        align-items: center;
        justify-content: center;
        color: rgba(192, 132, 252, 0.6);
        transition: color 0.2s;

        :host ::ng-deep svg {
          width: 18px;
          height: 18px;
        }
      }

      .block-name {
        font-size: 0.7rem;
        font-weight: 500;
        text-align: center;
        line-height: 1.2;
      }
    }

    .children-list {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .child-item {
      padding: 0.75rem;
      background: rgba(30, 20, 40, 0.4);
      border: 1px solid rgba(192, 132, 252, 0.2);
      border-radius: 6px;
      transition: all 0.2s;

      &.expanded {
        border-color: rgba(192, 132, 252, 0.4);
        background: rgba(30, 20, 40, 0.6);
      }

      .child-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 0.5rem;
      }

      .child-info {
        display: flex;
        align-items: center;
        gap: 0.5rem;

        .child-index {
          color: var(--text-muted);
          font-size: 0.75rem;
          font-weight: 500;
        }

        .child-type {
          color: var(--light-purple);
          font-size: 0.85rem;
          font-weight: 500;
        }
      }

      .child-actions {
        display: flex;
        gap: 0.25rem;
      }

      .action-btn {
        width: 28px;
        height: 28px;
        padding: 0;
        background: transparent;
        border: 1px solid rgba(192, 132, 252, 0.3);
        border-radius: 4px;
        color: var(--light-purple);
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s;

        &:hover {
          background: rgba(192, 132, 252, 0.1);
          border-color: var(--primary-purple);
        }

        &.edit-btn:hover {
          color: var(--primary-purple);
        }

        &.remove-btn {
          border-color: rgba(239, 68, 68, 0.3);
          color: #ef4444;

          &:hover {
            background: rgba(239, 68, 68, 0.1);
            border-color: #ef4444;
          }
        }
      }

      /* Visual Placement & Size Picker */
      .visual-placement {
        display: flex;
        gap: 1rem;
        padding: 0.75rem;
        background: rgba(15, 10, 25, 0.4);
        border-radius: 8px;
        margin-top: 0.5rem;
      }

      .placement-section,
      .size-section {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
      }

      .section-label {
        display: flex;
        justify-content: space-between;
        align-items: center;

        .label-text {
          font-size: 0.7rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          color: var(--text-muted);
        }

        .label-value {
          font-size: 0.75rem;
          font-weight: 500;
          color: var(--primary-purple);
        }
      }

      .position-grid,
      .size-grid {
        display: grid;
        gap: 2px;
        background: rgba(192, 132, 252, 0.1);
        padding: 2px;
        border-radius: 4px;
      }

      .position-cell,
      .size-cell {
        aspect-ratio: 1;
        min-height: 18px;
        max-height: 24px;
        background: rgba(30, 20, 40, 0.8);
        border: 1px solid rgba(192, 132, 252, 0.15);
        border-radius: 2px;
        cursor: pointer;
        transition: all 0.1s ease;

        &:hover:not(.disabled) {
          background: rgba(192, 132, 252, 0.3);
          border-color: rgba(192, 132, 252, 0.5);
        }

        &.active {
          background: var(--primary-purple);
          border-color: var(--primary-purple);
        }
      }

      .size-cell {
        &.in-selection {
          background: rgba(168, 85, 247, 0.4);
          border-color: rgba(168, 85, 247, 0.6);
        }

        &.disabled {
          opacity: 0.25;
          cursor: not-allowed;
        }
      }

      .size-hint {
        font-size: 0.6rem;
        color: var(--text-muted);
        opacity: 0.6;
        text-align: center;
      }

      /* Combined Visual Placement Grid */
      .visual-placement-combined {
        margin-top: 0.75rem;
        padding: 0.75rem;
        background: rgba(15, 10, 25, 0.5);
        border-radius: 8px;
        border: 1px solid rgba(192, 132, 252, 0.15);
      }

      .placement-header {
        display: flex;
        justify-content: space-between;
        margin-bottom: 0.75rem;
        padding-bottom: 0.5rem;
        border-bottom: 1px solid rgba(192, 132, 252, 0.1);
      }

      .placement-info {
        font-size: 0.75rem;
        color: var(--text-muted);

        strong {
          color: var(--light-purple);
        }
      }

      .combined-grid {
        display: grid;
        gap: 4px;
        grid-auto-rows: 1fr;
        padding: 0.5rem;
        background: rgba(30, 20, 40, 0.6);
        border-radius: 6px;
        margin-bottom: 0.75rem;
        min-height: 80px;
      }

      .combined-cell {
        min-height: 32px;
        background: rgba(192, 132, 252, 0.08);
        border: 1px dashed rgba(192, 132, 252, 0.2);
        border-radius: 3px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.15s ease;
        position: relative;

        &:hover:not(.is-block):not(.is-other-block) {
          background: rgba(192, 132, 252, 0.25);
          border-style: solid;
          border-color: rgba(192, 132, 252, 0.5);
        }

        &.is-block {
          background: rgba(168, 85, 247, 0.4);
          border: 2px solid var(--primary-purple);
          border-style: solid;
          cursor: default;

          // Connecting lines for current block
          &.has-right::after {
            content: '';
            position: absolute;
            right: -6px;
            top: 50%;
            transform: translateY(-50%);
            width: 8px;
            height: 2px;
            background: linear-gradient(90deg, var(--primary-purple), rgba(168, 85, 247, 0.3));
            z-index: 1;
          }

          &.has-bottom::before {
            content: '';
            position: absolute;
            bottom: -6px;
            left: 50%;
            transform: translateX(-50%);
            width: 2px;
            height: 8px;
            background: linear-gradient(180deg, var(--primary-purple), rgba(168, 85, 247, 0.3));
            z-index: 1;
          }
        }

        &.is-start {
          background: rgba(168, 85, 247, 0.6);
        }

        .block-number {
          font-size: 0.6rem;
          font-weight: 600;
          color: rgba(255, 255, 255, 0.5);
          z-index: 2;

          &.start {
            font-size: 0.7rem;
            font-weight: 700;
            color: white;
            text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
          }
        }

        &.is-other-block {
          background: rgba(100, 116, 139, 0.3);
          border: 1px solid rgba(100, 116, 139, 0.5);
          border-style: solid;

          &:hover {
            background: rgba(100, 116, 139, 0.4);
            border-color: rgba(100, 116, 139, 0.7);
          }

          // Connecting lines for other blocks
          &.has-right::after {
            content: '';
            position: absolute;
            right: -6px;
            top: 50%;
            transform: translateY(-50%);
            width: 8px;
            height: 2px;
            background: linear-gradient(90deg, rgba(100, 116, 139, 0.6), rgba(100, 116, 139, 0.2));
            z-index: 1;
          }

          &.has-bottom::before {
            content: '';
            position: absolute;
            bottom: -6px;
            left: 50%;
            transform: translateX(-50%);
            width: 2px;
            height: 8px;
            background: linear-gradient(180deg, rgba(100, 116, 139, 0.6), rgba(100, 116, 139, 0.2));
            z-index: 1;
          }

          .other-block-number {
            font-size: 0.55rem;
            font-weight: 500;
            color: rgba(148, 163, 184, 0.5);
            z-index: 2;

            &.start {
              font-size: 0.6rem;
              font-weight: 600;
              color: rgba(148, 163, 184, 0.8);
            }
          }
        }
      }

      .placement-controls {
        display: flex;
        justify-content: center;
        gap: 1.5rem;
        padding-top: 0.5rem;
      }

      .control-group {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 0.35rem;

        label {
          font-size: 0.7rem;
          font-weight: 500;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          color: var(--text-muted);
        }
      }

      .control-buttons {
        display: flex;
        align-items: center;
        gap: 0.35rem;
        background: rgba(15, 10, 25, 0.6);
        border: 1px solid rgba(192, 132, 252, 0.2);
        border-radius: 6px;
        padding: 0.2rem;
      }

      .ctrl-btn {
        width: 28px;
        height: 28px;
        padding: 0;
        background: transparent;
        border: none;
        border-radius: 4px;
        color: var(--light-purple);
        font-size: 1rem;
        font-weight: 600;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.15s;

        &:hover:not(:disabled) {
          background: rgba(192, 132, 252, 0.2);
          color: var(--primary-purple);
        }

        &:disabled {
          opacity: 0.3;
          cursor: not-allowed;
        }
      }

      .ctrl-value {
        min-width: 24px;
        text-align: center;
        font-size: 0.9rem;
        font-weight: 600;
        color: var(--light-purple);
      }

      .placement-hint {
        margin-top: 0.5rem;
        font-size: 0.65rem;
        color: var(--text-muted);
        text-align: center;
        opacity: 0.7;
      }

      .child-settings {
        margin-top: 1rem;
        padding-top: 1rem;
        border-top: 1px solid rgba(192, 132, 252, 0.2);
      }
    }

    .empty-children {
      padding: 1rem;
      background: rgba(30, 20, 40, 0.3);
      border: 1px dashed rgba(192, 132, 252, 0.2);
      border-radius: 6px;
      text-align: center;

      p {
        color: var(--text-muted);
        font-size: 0.85rem;
        margin: 0;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class GridBlockSettingsComponent {
  block = input.required<ContentBlock>();
  blockChange = output<ContentBlock>();
  assetSelectorVisibilityChange = output<boolean>();

  config!: GridBlockConfig;
  expandedChildIndex = signal<number | null>(null);

  blockOptions: BlockOption[] = [
    { type: 'hero', name: 'Hero', icon: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line></svg>' },
    { type: 'text-content', name: 'Text', icon: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>' },
    { type: 'image-gallery', name: 'Gallery', icon: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>' },
    { type: 'cta', name: 'CTA', icon: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>' },
    { type: 'video', name: 'Video', icon: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="23 7 16 12 23 17 23 7"></polygon><rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect></svg>' },
    { type: 'quote', name: 'Quote', icon: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"></path></svg>' },
    { type: 'pricing-card', name: 'Pricing', icon: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"></rect><path d="M12 8v8m-4-4h8"></path></svg>' },
    { type: 'spacer', name: 'Spacer', icon: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 12 12 12 19"></polyline></svg>' }
  ];

  constructor() {
    effect(() => {
      const block = this.block();
      this.config = { ...block.config } as GridBlockConfig;
      if (!this.config.children) {
        this.config.children = [];
      }
    });
  }

  incrementColumns() {
    if (this.config.columns < 12) {
      this.config.columns++;
      this.emitChanges();
    }
  }

  decrementColumns() {
    if (this.config.columns > 1) {
      this.config.columns--;
      this.emitChanges();
    }
  }

  incrementRows() {
    this.config.rows = (this.config.rows || 0) + 1;
    this.emitChanges();
  }

  decrementRows() {
    if (this.config.rows && this.config.rows > 0) {
      this.config.rows--;
      if (this.config.rows === 0) {
        this.config.rows = undefined;
      }
      this.emitChanges();
    }
  }

  setGap(property: 'columnGap' | 'rowGap', value: string) {
    this.config[property] = value as 'none' | 'small' | 'medium' | 'large';
    this.emitChanges();
  }

  setAlign(property: 'alignItems' | 'justifyItems', value: string) {
    this.config[property] = value as 'stretch' | 'start' | 'center' | 'end';
    this.emitChanges();
  }

  addChildBlockOfType(type: string) {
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
      case 'quote':
        newBlock = createDefaultQuoteBlock();
        break;
      case 'pricing-card':
        newBlock = createDefaultPricingCardBlock();
        break;
      case 'spacer':
        newBlock = createDefaultSpacerBlock();
        break;
      default:
        return;
    }

    // Calculate the next available position in the grid
    const position = this.getNextAvailablePosition(1, 1);

    const childBlock: GridChildBlock = {
      block: newBlock,
      gridColumnStart: position.col,
      gridRowStart: position.row,
      columnSpan: 1,
      rowSpan: 1
    };

    this.config.children = [...this.config.children, childBlock];
    this.emitChanges();
  }

  /**
   * Find the next available position in the grid for a block of given size
   */
  private getNextAvailablePosition(colSpan: number, rowSpan: number): { col: number; row: number } {
    const rowCount = this.config.rows || this.getPreviewRowCount() + 1;

    // Build occupancy map
    const occupied = new Set<string>();
    for (const child of this.config.children) {
      const colStart = child.gridColumnStart || 1;
      const rowStart = child.gridRowStart || 1;
      const cSpan = child.columnSpan || 1;
      const rSpan = child.rowSpan || 1;

      for (let r = rowStart; r < rowStart + rSpan; r++) {
        for (let c = colStart; c < colStart + cSpan; c++) {
          occupied.add(`${c},${r}`);
        }
      }
    }

    // Find first available position
    for (let row = 1; row <= rowCount + 1; row++) {
      for (let col = 1; col <= this.config.columns - colSpan + 1; col++) {
        let fits = true;
        for (let r = row; r < row + rowSpan && fits; r++) {
          for (let c = col; c < col + colSpan && fits; c++) {
            if (occupied.has(`${c},${r}`)) {
              fits = false;
            }
          }
        }
        if (fits) {
          return { col, row };
        }
      }
    }

    // Default to new row if nothing fits
    return { col: 1, row: rowCount + 1 };
  }

  removeChildBlock(index: number) {
    if (this.expandedChildIndex() === index) {
      this.expandedChildIndex.set(null);
    } else if (this.expandedChildIndex() !== null && this.expandedChildIndex()! > index) {
      this.expandedChildIndex.update(i => i! - 1);
    }
    this.config.children = this.config.children.filter((_, i) => i !== index);
    this.emitChanges();
  }

  toggleChildSettings(index: number) {
    if (this.expandedChildIndex() === index) {
      this.expandedChildIndex.set(null);
    } else {
      this.expandedChildIndex.set(index);
    }
  }

  updateChildPlacement(index: number, property: 'columnSpan' | 'rowSpan' | 'gridColumnStart' | 'gridRowStart', value: number | null) {
    const children = [...this.config.children];
    const updatedChild = { ...children[index] };

    if (property === 'gridColumnStart' || property === 'gridRowStart') {
      // For position properties, allow null/undefined to mean "auto"
      if (value && value > 0) {
        updatedChild[property] = value;
      } else {
        delete updatedChild[property];
      }
    } else {
      // For span properties, default to 1
      updatedChild[property] = value || 1;
    }

    children[index] = updatedChild;
    this.config.children = children;
    this.emitChanges();
  }

  onChildBlockUpdate(index: number, updatedBlock: ContentBlock) {
    const children = [...this.config.children];
    children[index] = {
      ...children[index],
      block: updatedBlock
    };
    this.config.children = children;
    this.emitChanges();
  }

  onChildAssetSelectorVisibilityChange(isOpen: boolean) {
    this.assetSelectorVisibilityChange.emit(isOpen);
  }

  getBlockTypeName(type: string): string {
    const typeNames: Record<string, string> = {
      'hero': 'Hero',
      'text-content': 'Text Content',
      'image-gallery': 'Gallery',
      'cta': 'Call to Action',
      'video': 'Video',
      'quote': 'Quote',
      'pricing-card': 'Pricing Card',
      'spacer': 'Spacer'
    };
    return typeNames[type] || type;
  }

  getBlockTypeShort(type: string): string {
    const shortNames: Record<string, string> = {
      'hero': 'Hero',
      'text-content': 'Text',
      'image-gallery': 'Img',
      'cta': 'CTA',
      'video': 'Vid',
      'quote': 'Quote',
      'pricing-card': 'Price',
      'spacer': 'Space'
    };
    return shortNames[type] || type;
  }

  /**
   * Get styles for the main grid preview container
   */
  getGridPreviewContainerStyles(): {[key: string]: string} {
    return {
      'display': 'grid',
      'grid-template-columns': `repeat(${this.config.columns}, 1fr)`
    };
  }

  /**
   * Get styles for the combined grid container
   */
  getCombinedGridContainerStyles(): {[key: string]: string} {
    const rows = this.config.rows || this.getPreviewRowCount();
    return {
      'display': 'grid',
      'grid-template-columns': `repeat(${this.config.columns}, 1fr)`,
      'grid-template-rows': `repeat(${rows}, 1fr)`
    };
  }

  getPreviewCells(): Array<{index: number; childIndex: number | null; styles: {[key: string]: string}}> {
    const cells: Array<{index: number; childIndex: number | null; styles: {[key: string]: string}}> = [];

    // Generate cells for each child block
    this.config.children.forEach((child, childIndex) => {
      const colStart = child.gridColumnStart || (childIndex % this.config.columns) + 1;
      const rowStart = child.gridRowStart || Math.floor(childIndex / this.config.columns) + 1;
      const colSpan = child.columnSpan || 1;
      const rowSpan = child.rowSpan || 1;

      cells.push({
        index: childIndex,
        childIndex: childIndex,
        styles: {
          'grid-column-start': colStart.toString(),
          'grid-column-end': `span ${colSpan}`,
          'grid-row-start': rowStart.toString(),
          'grid-row-end': `span ${rowSpan}`
        }
      });
    });

    return cells;
  }

  getEmptyPreviewCells(): number[] {
    // Show a minimum grid of 2 rows when empty
    const minCells = this.config.columns * 2;
    return Array.from({ length: minCells }, (_, i) => i);
  }

  getPreviewRowCount(): number {
    if (this.config.children.length === 0) {
      return this.config.rows || 2;
    }

    let maxRow = 1;
    this.config.children.forEach((child, index) => {
      const rowStart = child.gridRowStart || Math.floor(index / this.config.columns) + 1;
      const rowSpan = child.rowSpan || 1;
      const rowEnd = rowStart + rowSpan - 1;
      if (rowEnd > maxRow) {
        maxRow = rowEnd;
      }
    });

    return this.config.rows ? Math.max(this.config.rows, maxRow) : maxRow;
  }

  /**
   * Get cells for combined grid showing current block's position and size
   * Also shows other blocks in the grid for context
   */
  getCombinedGridCells(childIndex: number): Array<{
    col: number;
    row: number;
    isPartOfBlock: boolean;
    isStart: boolean;
    isOtherBlock: boolean;
    otherBlockStart: boolean;
    otherBlockIndex: number | null;
    hasRight: boolean;
    hasLeft: boolean;
    hasTop: boolean;
    hasBottom: boolean;
  }> {
    const child = this.config.children[childIndex];
    const colStart = child.gridColumnStart || 1;
    const rowStart = child.gridRowStart || 1;
    const colSpan = child.columnSpan || 1;
    const rowSpan = child.rowSpan || 1;
    const colEnd = colStart + colSpan;
    const rowEnd = rowStart + rowSpan;

    const rowCount = this.config.rows || this.getPreviewRowCount();
    const cells: Array<{
      col: number;
      row: number;
      isPartOfBlock: boolean;
      isStart: boolean;
      isOtherBlock: boolean;
      otherBlockStart: boolean;
      otherBlockIndex: number | null;
      hasRight: boolean;
      hasLeft: boolean;
      hasTop: boolean;
      hasBottom: boolean;
    }> = [];

    for (let row = 1; row <= rowCount; row++) {
      for (let col = 1; col <= this.config.columns; col++) {
        // Check if this cell is part of the current block
        const isPartOfBlock = col >= colStart && col < colEnd &&
                              row >= rowStart && row < rowEnd;
        const isStart = col === colStart && row === rowStart;

        // Calculate adjacency for current block cells
        let hasRight = false, hasLeft = false, hasTop = false, hasBottom = false;
        if (isPartOfBlock) {
          hasRight = (col + 1) < colEnd;
          hasLeft = col > colStart;
          hasTop = row > rowStart;
          hasBottom = (row + 1) < rowEnd;
        }

        // Check if this cell is part of another block
        let isOtherBlock = false;
        let otherBlockStart = false;
        let otherBlockIndex: number | null = null;

        if (!isPartOfBlock) {
          for (let i = 0; i < this.config.children.length; i++) {
            if (i === childIndex) continue;
            const other = this.config.children[i];
            const oColStart = other.gridColumnStart || 1;
            const oRowStart = other.gridRowStart || 1;
            const oColSpan = other.columnSpan || 1;
            const oRowSpan = other.rowSpan || 1;
            const oColEnd = oColStart + oColSpan;
            const oRowEnd = oRowStart + oRowSpan;

            if (col >= oColStart && col < oColEnd &&
                row >= oRowStart && row < oRowEnd) {
              isOtherBlock = true;
              otherBlockIndex = i;
              otherBlockStart = col === oColStart && row === oRowStart;
              // Calculate adjacency for other block cells
              hasRight = (col + 1) < oColEnd;
              hasLeft = col > oColStart;
              hasTop = row > oRowStart;
              hasBottom = (row + 1) < oRowEnd;
              break;
            }
          }
        }

        cells.push({
          col,
          row,
          isPartOfBlock,
          isStart,
          isOtherBlock,
          otherBlockStart,
          otherBlockIndex,
          hasRight,
          hasLeft,
          hasTop,
          hasBottom
        });
      }
    }

    return cells;
  }

  /**
   * Handle click on combined grid cell
   */
  onCombinedCellClick(childIndex: number, col: number, row: number) {
    const cell = this.getCombinedGridCells(childIndex).find(c => c.col === col && c.row === row);
    if (!cell) return;

    // If clicking on an empty cell, move the block there
    if (!cell.isPartOfBlock && !cell.isOtherBlock) {
      this.setChildPosition(childIndex, col, row);
    }
    // If clicking on another block, select that block instead
    else if (cell.isOtherBlock && cell.otherBlockIndex !== null) {
      this.expandedChildIndex.set(cell.otherBlockIndex);
    }
  }

  /**
   * Get tooltip for a cell
   */
  getCellTooltip(cell: { isPartOfBlock: boolean; isStart: boolean; isOtherBlock: boolean; col: number; row: number }): string {
    if (cell.isPartOfBlock) {
      return cell.isStart ? 'Current block (start)' : 'Current block';
    }
    if (cell.isOtherBlock) {
      return 'Click to select this block';
    }
    return `Click to move block here (Col ${cell.col}, Row ${cell.row})`;
  }

  /**
   * Set the child's position in the grid
   */
  setChildPosition(childIndex: number, col: number, row: number) {
    const children = [...this.config.children];
    const child = { ...children[childIndex] };

    child.gridColumnStart = col;
    child.gridRowStart = row;

    // Ensure span doesn't exceed grid bounds
    const maxColSpan = this.config.columns - col + 1;
    if ((child.columnSpan || 1) > maxColSpan) {
      child.columnSpan = maxColSpan;
    }

    children[childIndex] = child;
    this.config.children = children;
    this.emitChanges();
  }

  /**
   * Adjust child span by delta
   */
  adjustChildSpan(childIndex: number, property: 'columnSpan' | 'rowSpan', delta: number) {
    const children = [...this.config.children];
    const child = { ...children[childIndex] };
    const currentValue = child[property] || 1;
    const newValue = Math.max(1, currentValue + delta);

    if (property === 'columnSpan') {
      const colStart = child.gridColumnStart || 1;
      const maxSpan = this.config.columns - colStart + 1;
      child.columnSpan = Math.min(newValue, maxSpan);
    } else {
      child.rowSpan = newValue;
    }

    children[childIndex] = child;
    this.config.children = children;
    this.emitChanges();
  }

  /**
   * Check if span can be increased
   */
  canIncreaseSpan(childIndex: number, property: 'columnSpan' | 'rowSpan'): boolean {
    const child = this.config.children[childIndex];
    if (property === 'columnSpan') {
      const colStart = child.gridColumnStart || 1;
      const currentSpan = child.columnSpan || 1;
      return colStart + currentSpan <= this.config.columns;
    }
    return true; // Row span can always increase
  }

  emitChanges() {
    const updatedBlock: ContentBlock = {
      ...this.block(),
      config: { ...this.config },
      updatedAt: new Date()
    };
    this.blockChange.emit(updatedBlock);
  }
}
