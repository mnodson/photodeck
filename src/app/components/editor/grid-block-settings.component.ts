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
      <h4>Grid Settings</h4>

      <!-- Grid Configuration -->
      <div class="setting-group">
        <label>Columns</label>
        <div class="number-input-row">
          <button class="step-btn" (click)="decrementColumns()" [disabled]="config.columns <= 1">−</button>
          <input
            type="number"
            class="setting-input number-input"
            [(ngModel)]="config.columns"
            (ngModelChange)="emitChanges()"
            min="1"
            max="12">
          <button class="step-btn" (click)="incrementColumns()" [disabled]="config.columns >= 12">+</button>
        </div>
      </div>

      <div class="setting-group">
        <label>Rows (Optional)</label>
        <div class="number-input-row">
          <button class="step-btn" (click)="decrementRows()">−</button>
          <input
            type="number"
            class="setting-input number-input"
            [(ngModel)]="config.rows"
            (ngModelChange)="emitChanges()"
            min="0"
            placeholder="Auto">
          <button class="step-btn" (click)="incrementRows()">+</button>
        </div>
        <small class="help-text">Leave at 0 or empty for auto rows</small>
      </div>

      <!-- Gap Settings -->
      <div class="setting-group">
        <label>Column Gap</label>
        <select class="setting-select" [(ngModel)]="config.columnGap" (ngModelChange)="emitChanges()">
          <option value="none">None</option>
          <option value="small">Small (0.5rem)</option>
          <option value="medium">Medium (1rem)</option>
          <option value="large">Large (2rem)</option>
        </select>
      </div>

      <div class="setting-group">
        <label>Row Gap</label>
        <select class="setting-select" [(ngModel)]="config.rowGap" (ngModelChange)="emitChanges()">
          <option value="none">None</option>
          <option value="small">Small (0.5rem)</option>
          <option value="medium">Medium (1rem)</option>
          <option value="large">Large (2rem)</option>
        </select>
      </div>

      <!-- Alignment Settings -->
      <div class="setting-group">
        <label>Align Items (Vertical)</label>
        <select class="setting-select" [(ngModel)]="config.alignItems" (ngModelChange)="emitChanges()">
          <option value="stretch">Stretch</option>
          <option value="start">Start</option>
          <option value="center">Center</option>
          <option value="end">End</option>
        </select>
      </div>

      <div class="setting-group">
        <label>Justify Items (Horizontal)</label>
        <select class="setting-select" [(ngModel)]="config.justifyItems" (ngModelChange)="emitChanges()">
          <option value="stretch">Stretch</option>
          <option value="start">Start</option>
          <option value="center">Center</option>
          <option value="end">End</option>
        </select>
      </div>

      <!-- Grid Preview -->
      <div class="grid-preview-section">
        <h5>Layout Preview</h5>
        <div class="grid-preview" [style.grid-template-columns]="'repeat(' + config.columns + ', 1fr)'">
          @for (cell of getPreviewCells(); track cell.index) {
            <div
              class="preview-cell"
              [class.occupied]="cell.childIndex !== null"
              [class.selected]="cell.childIndex !== null && expandedChildIndex() === cell.childIndex"
              [style.grid-column]="cell.gridColumn"
              [style.grid-row]="cell.gridRow"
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
        <div class="preview-info">
          <span>{{ config.columns }} columns</span>
          <span>{{ getPreviewRowCount() }} rows</span>
          <span>{{ config.children.length }} blocks</span>
        </div>
      </div>

      <!-- Children Management -->
      <div class="children-section">
        <h5>Grid Children</h5>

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

                <div class="child-placement">
                  <div class="placement-row">
                    <label>Column</label>
                    <input
                      type="number"
                      class="mini-input"
                      [ngModel]="child.gridColumnStart || null"
                      (ngModelChange)="updateChildPlacement(i, 'gridColumnStart', $event)"
                      min="1"
                      [max]="config.columns"
                      placeholder="Auto">
                  </div>
                  <div class="placement-row">
                    <label>Row</label>
                    <input
                      type="number"
                      class="mini-input"
                      [ngModel]="child.gridRowStart || null"
                      (ngModelChange)="updateChildPlacement(i, 'gridRowStart', $event)"
                      min="1"
                      placeholder="Auto">
                  </div>
                  <div class="placement-row">
                    <label>Col Span</label>
                    <input
                      type="number"
                      class="mini-input"
                      [ngModel]="child.columnSpan || 1"
                      (ngModelChange)="updateChildPlacement(i, 'columnSpan', $event)"
                      min="1"
                      [max]="config.columns">
                  </div>
                  <div class="placement-row">
                    <label>Row Span</label>
                    <input
                      type="number"
                      class="mini-input"
                      [ngModel]="child.rowSpan || 1"
                      (ngModelChange)="updateChildPlacement(i, 'rowSpan', $event)"
                      min="1">
                  </div>
                </div>

                <!-- Expanded Child Settings -->
                @if (expandedChildIndex() === i) {
                  <div class="child-settings">
                    @switch (child.block.type) {
                      @case ('hero') {
                        <app-hero-block-settings
                          [block]="child.block"
                          (blockChange)="onChildBlockUpdate(i, $event)">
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
                          (blockChange)="onChildBlockUpdate(i, $event)">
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
                          (blockChange)="onChildBlockUpdate(i, $event)">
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

    h5 {
      color: var(--light-purple);
      font-size: 0.9rem;
      font-weight: 500;
      margin: 1.5rem 0 1rem 0;
      padding-top: 1rem;
      border-top: 1px solid rgba(192, 132, 252, 0.2);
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

    .children-section {
      margin-top: 1rem;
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

      .child-placement {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 0.5rem 1rem;

        .placement-row {
          display: flex;
          align-items: center;
          gap: 0.5rem;

          label {
            color: var(--text-muted);
            font-size: 0.7rem;
            white-space: nowrap;
            min-width: 45px;
          }

          .mini-input {
            width: 50px;
            padding: 0.4rem;
            background: rgba(15, 10, 25, 0.6);
            border: 1px solid rgba(192, 132, 252, 0.3);
            border-radius: 4px;
            color: var(--light-purple);
            font-size: 0.85rem;
            text-align: center;

            &:focus {
              outline: none;
              border-color: var(--primary-purple);
            }

            &::placeholder {
              color: var(--text-muted);
              font-size: 0.7rem;
            }
          }
        }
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

    const childBlock: GridChildBlock = {
      block: newBlock,
      columnSpan: 1,
      rowSpan: 1
    };

    this.config.children = [...this.config.children, childBlock];
    this.emitChanges();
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

  getPreviewCells(): Array<{index: number; childIndex: number | null; gridColumn: string; gridRow: string}> {
    const cells: Array<{index: number; childIndex: number | null; gridColumn: string; gridRow: string}> = [];

    // Generate cells for each child block
    this.config.children.forEach((child, childIndex) => {
      const colStart = child.gridColumnStart || (childIndex % this.config.columns) + 1;
      const rowStart = child.gridRowStart || Math.floor(childIndex / this.config.columns) + 1;
      const colSpan = child.columnSpan || 1;
      const rowSpan = child.rowSpan || 1;

      cells.push({
        index: childIndex,
        childIndex: childIndex,
        gridColumn: `${colStart} / span ${colSpan}`,
        gridRow: `${rowStart} / span ${rowSpan}`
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

  emitChanges() {
    const updatedBlock: ContentBlock = {
      ...this.block(),
      config: { ...this.config },
      updatedAt: new Date()
    };
    this.blockChange.emit(updatedBlock);
  }
}
