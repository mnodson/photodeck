import { Component, input, output, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ContentBlock, GalleryBlockConfig } from '../../models/page-layout.model';
import { AssetSelectorComponent } from '../asset-selector/asset-selector.component';
import { getThumbnailUrl } from '../../utils/thumbnail.utils';

/**
 * Gallery Block Settings Component
 * Form controls for editing gallery block
 */
@Component({
  selector: 'app-gallery-block-settings',
  imports: [CommonModule, FormsModule, AssetSelectorComponent],
  template: `
    <div class="settings-form">
      <!-- Content Section -->
      <div class="section-card">
        <div class="section-label">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
          </svg>
          <span>Content</span>
        </div>
        <div class="setting-group">
          <label for="gallery-heading">Heading</label>
          <input
            id="gallery-heading"
            type="text"
            class="setting-input"
            [(ngModel)]="config.heading"
            (ngModelChange)="onConfigChange()"
            placeholder="Enter gallery heading">
        </div>
      </div>

      <!-- Layout Section -->
      <div class="section-card">
        <div class="section-label">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="3" width="7" height="7"/>
            <rect x="14" y="3" width="7" height="7"/>
            <rect x="14" y="14" width="7" height="7"/>
            <rect x="3" y="14" width="7" height="7"/>
          </svg>
          <span>Layout</span>
        </div>
        <div class="layout-grid">
          <!-- Single -->
          <button
            type="button"
            class="layout-btn"
            [class.active]="config.layout === 'single'"
            (click)="setLayout('single')"
            title="Single Image">
            <div class="layout-preview single">
              <div class="layout-cell full"></div>
            </div>
            <span>Single</span>
          </button>
          <!-- Grid -->
          <button
            type="button"
            class="layout-btn"
            [class.active]="config.layout === 'grid'"
            (click)="setLayout('grid')"
            title="Grid Layout">
            <div class="layout-preview grid-preview">
              <div class="layout-cell"></div>
              <div class="layout-cell"></div>
              <div class="layout-cell"></div>
              <div class="layout-cell"></div>
            </div>
            <span>Grid</span>
          </button>
          <!-- Masonry -->
          <button
            type="button"
            class="layout-btn"
            [class.active]="config.layout === 'masonry'"
            (click)="setLayout('masonry')"
            title="Masonry Layout">
            <div class="layout-preview masonry-preview">
              <div class="layout-cell tall"></div>
              <div class="layout-cell short"></div>
              <div class="layout-cell medium"></div>
              <div class="layout-cell short"></div>
            </div>
            <span>Masonry</span>
          </button>
          <!-- Carousel -->
          <button
            type="button"
            class="layout-btn"
            [class.active]="config.layout === 'carousel'"
            (click)="setLayout('carousel')"
            title="Carousel Layout">
            <div class="layout-preview carousel-preview">
              <div class="layout-cell peek-left"></div>
              <div class="layout-cell center"></div>
              <div class="layout-cell peek-right"></div>
              <div class="carousel-dots">
                <span class="dot"></span>
                <span class="dot active"></span>
                <span class="dot"></span>
              </div>
            </div>
            <span>Carousel</span>
          </button>
        </div>

        @if (config.layout !== 'single') {
          <div class="setting-group columns-group">
            <label>Columns</label>
            <div class="button-group">
              @for (col of columnOptions; track col) {
                <button
                  type="button"
                  class="option-btn"
                  [class.active]="config.columns === col"
                  (click)="setColumns(col)">
                  {{ col }}
                </button>
              }
            </div>
          </div>

          <div class="setting-group">
            <label>Spacing</label>
            <div class="button-group">
              <button type="button" class="option-btn" [class.active]="config.spacing === 'none'" (click)="setSpacing('none')">0</button>
              <button type="button" class="option-btn" [class.active]="config.spacing === 'compact'" (click)="setSpacing('compact')">XS</button>
              <button type="button" class="option-btn" [class.active]="config.spacing === 'small'" (click)="setSpacing('small')">S</button>
              <button type="button" class="option-btn" [class.active]="config.spacing === 'medium'" (click)="setSpacing('medium')">M</button>
              <button type="button" class="option-btn" [class.active]="config.spacing === 'large'" (click)="setSpacing('large')">L</button>
            </div>
          </div>
        }
      </div>

      <!-- Style Section -->
      <div class="section-card">
        <div class="section-label">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/>
            <path d="M8 14s1.5 2 4 2 4-2 4-2"/>
            <line x1="9" y1="9" x2="9.01" y2="9"/>
            <line x1="15" y1="9" x2="15.01" y2="9"/>
          </svg>
          <span>Style</span>
        </div>
        <div class="setting-group">
          <label>Border Radius</label>
          <div class="radius-grid">
            <button
              type="button"
              class="radius-btn"
              [class.active]="config.borderRadius === 'none'"
              (click)="setBorderRadius('none')"
              title="None (Square)">
              <div class="radius-preview none"></div>
              <span>None</span>
            </button>
            <button
              type="button"
              class="radius-btn"
              [class.active]="config.borderRadius === 'small'"
              (click)="setBorderRadius('small')"
              title="Small (4px)">
              <div class="radius-preview small"></div>
              <span>4px</span>
            </button>
            <button
              type="button"
              class="radius-btn"
              [class.active]="config.borderRadius === 'medium'"
              (click)="setBorderRadius('medium')"
              title="Medium (8px)">
              <div class="radius-preview medium"></div>
              <span>8px</span>
            </button>
            <button
              type="button"
              class="radius-btn"
              [class.active]="config.borderRadius === 'large'"
              (click)="setBorderRadius('large')"
              title="Large (16px)">
              <div class="radius-preview large"></div>
              <span>16px</span>
            </button>
            <button
              type="button"
              class="radius-btn"
              [class.active]="config.borderRadius === 'full'"
              (click)="setBorderRadius('full')"
              title="Full (24px)">
              <div class="radius-preview full"></div>
              <span>24px</span>
            </button>
          </div>
        </div>

        @if (config.layout === 'grid' || config.layout === 'single') {
          <div class="setting-group">
            <label>Aspect Ratio</label>
            <div class="aspect-ratio-grid">
              <button
                type="button"
                class="aspect-btn"
                [class.active]="config.aspectRatio === 'auto' || !config.aspectRatio"
                (click)="setAspectRatio('auto')"
                title="Auto (Natural)">
                <div class="aspect-preview auto">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <path d="M4 5h16v14H4z"/>
                    <path d="M8 12h8M12 8v8" opacity="0.5"/>
                  </svg>
                </div>
                <span>Auto</span>
              </button>
              <button
                type="button"
                class="aspect-btn"
                [class.active]="config.aspectRatio === 'square'"
                (click)="setAspectRatio('square')"
                title="Square (1:1)">
                <div class="aspect-preview square"></div>
                <span>1:1</span>
              </button>
              <button
                type="button"
                class="aspect-btn"
                [class.active]="config.aspectRatio === 'landscape'"
                (click)="setAspectRatio('landscape')"
                title="Landscape (4:3)">
                <div class="aspect-preview landscape"></div>
                <span>4:3</span>
              </button>
              <button
                type="button"
                class="aspect-btn"
                [class.active]="config.aspectRatio === 'landscape-wide'"
                (click)="setAspectRatio('landscape-wide')"
                title="Wide Landscape (16:9)">
                <div class="aspect-preview landscape-wide"></div>
                <span>16:9</span>
              </button>
              <button
                type="button"
                class="aspect-btn"
                [class.active]="config.aspectRatio === 'portrait'"
                (click)="setAspectRatio('portrait')"
                title="Portrait (3:4)">
                <div class="aspect-preview portrait"></div>
                <span>3:4</span>
              </button>
              <button
                type="button"
                class="aspect-btn"
                [class.active]="config.aspectRatio === 'portrait-tall'"
                (click)="setAspectRatio('portrait-tall')"
                title="Tall Portrait (9:16)">
                <div class="aspect-preview portrait-tall"></div>
                <span>9:16</span>
              </button>
            </div>
          </div>
        }
      </div>

      <!-- Images Section -->
      <div class="section-card">
        <div class="section-label">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
            <circle cx="8.5" cy="8.5" r="1.5"/>
            <polyline points="21 15 16 10 5 21"/>
          </svg>
          <span>Images</span>
        </div>
        <p class="help-text">Add images to your gallery. Drag to reorder.</p>

        <div class="images-list">
          @for (image of config.images; track $index; let i = $index) {
            <div class="image-item">
              <!-- Header Row -->
              <div class="image-header">
                <span class="image-number">#{{ i + 1 }}</span>
                <button
                  type="button"
                  class="btn-remove"
                  (click)="removeImage(i)"
                  title="Remove image">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="18" y1="6" x2="6" y2="18"/>
                    <line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                </button>
              </div>

              <!-- Select Image Button / Preview -->
              <button
                type="button"
                class="image-selector"
                [class.has-image]="image.url"
                (click)="openAssetSelector(i)">
                @if (image.url) {
                  <img
                    [src]="getThumbUrl(image.url)"
                    [alt]="image.alt || 'Image ' + (i + 1)"
                    loading="lazy"
                    decoding="async"
                    (error)="onImageError($event, image.url)">
                  <div class="image-overlay">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <rect x="3" y="3" width="18" height="18" rx="2"/>
                      <circle cx="8.5" cy="8.5" r="1.5"/>
                      <path d="m21 15-5-5L5 21"/>
                    </svg>
                    <span>Change</span>
                  </div>
                } @else {
                  <div class="select-placeholder">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                      <rect x="3" y="3" width="18" height="18" rx="2"/>
                      <circle cx="8.5" cy="8.5" r="1.5"/>
                      <path d="m21 15-5-5L5 21"/>
                    </svg>
                    <span>Select Image</span>
                  </div>
                }
              </button>

              <!-- Inputs -->
              <div class="image-inputs">
                <div class="input-group">
                  <label>URL</label>
                  <input
                    type="text"
                    [(ngModel)]="image.url"
                    (ngModelChange)="onConfigChange()"
                    placeholder="https://...">
                </div>
                <div class="input-group">
                  <label>Alt Text</label>
                  <input
                    type="text"
                    [(ngModel)]="image.alt"
                    (ngModelChange)="onConfigChange()"
                    placeholder="Describe the image">
                </div>
              </div>
            </div>
          }
        </div>

        <button
          type="button"
          class="btn-add"
          (click)="addImage()">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="12" y1="5" x2="12" y2="19"/>
            <line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Add Image
        </button>
      </div>
    </div>

    @if (showAssetSelector() !== null) {
      <app-asset-selector
        (assetSelected)="onAssetSelected($event)"
        (cancelled)="closeAssetSelector()" />
    }
  `,
  styles: [`
    .settings-form {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    /* Section Cards */
    .section-card {
      padding: 1rem;
      background: linear-gradient(135deg, rgba(20, 10, 35, 0.85), rgba(30, 15, 50, 0.75));
      border: 1px solid rgba(192, 132, 252, 0.3);
      border-radius: 12px;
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

    .setting-group {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
      margin-bottom: 0.75rem;

      &:last-child {
        margin-bottom: 0;
      }

      &.columns-group {
        margin-top: 1rem;
        padding-top: 0.75rem;
        border-top: 1px solid rgba(192, 132, 252, 0.1);
      }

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

        &:focus {
          outline: none;
          border-color: var(--primary-purple);
          background: rgba(15, 10, 25, 0.8);
        }

        &::placeholder {
          color: rgba(184, 169, 209, 0.4);
        }
      }

      .input-with-button {
        display: flex;
        gap: 0.5rem;

        .setting-input {
          flex: 1;
        }

        .btn-asset-picker {
          padding: 0.6rem;
          background: rgba(192, 132, 252, 0.1);
          border: 1px solid rgba(192, 132, 252, 0.25);
          border-radius: 6px;
          color: var(--primary-purple);
          cursor: pointer;
          transition: all 0.2s;
          display: flex;
          align-items: center;
          justify-content: center;

          &:hover {
            background: rgba(192, 132, 252, 0.2);
            border-color: var(--primary-purple);
          }

          svg {
            display: block;
            width: 18px;
            height: 18px;
          }
        }
      }
    }

    .help-text {
      color: var(--text-muted);
      font-size: 0.75rem;
      margin: 0 0 0.75rem 0;
    }

    /* Button Group */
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
      padding: 0.4rem 0.5rem;
      background: transparent;
      border: none;
      border-radius: 4px;
      color: var(--text-muted);
      font-size: 0.75rem;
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

    /* Layout Grid */
    .layout-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 0.5rem;
    }

    .layout-btn {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.4rem;
      padding: 0.6rem 0.4rem;
      background: rgba(10, 5, 20, 0.5);
      border: 1px solid rgba(192, 132, 252, 0.2);
      border-radius: 8px;
      cursor: pointer;
      transition: all 0.2s;

      &:hover {
        background: rgba(192, 132, 252, 0.1);
        border-color: rgba(192, 132, 252, 0.4);
      }

      &.active {
        background: rgba(192, 132, 252, 0.15);
        border-color: var(--primary-purple);
        box-shadow: 0 0 0 1px var(--primary-purple);
      }

      span {
        font-size: 0.65rem;
        color: var(--text-muted);
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.3px;
      }

      &.active span {
        color: var(--light-purple);
      }
    }

    .layout-preview {
      width: 100%;
      height: 36px;
      position: relative;

      .layout-cell {
        background: rgba(192, 132, 252, 0.35);
        border: 1px solid rgba(192, 132, 252, 0.5);
        border-radius: 2px;
      }

      /* Single Layout */
      &.single {
        display: flex;
        .layout-cell.full {
          width: 100%;
          height: 100%;
        }
      }

      /* Grid Layout */
      &.grid-preview {
        display: grid;
        grid-template-columns: 1fr 1fr;
        grid-template-rows: 1fr 1fr;
        gap: 2px;
      }

      /* Masonry Layout */
      &.masonry-preview {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 2px;

        .layout-cell {
          &.tall { grid-row: span 2; height: 100%; }
          &.short { height: 50%; }
          &.medium { height: 70%; }
        }
      }

      /* Carousel Layout */
      &.carousel-preview {
        display: flex;
        align-items: center;
        gap: 2px;
        padding: 0 2px;

        .layout-cell {
          height: 28px;
          flex-shrink: 0;

          &.peek-left, &.peek-right {
            width: 8px;
            opacity: 0.4;
          }
          &.center {
            flex: 1;
          }
        }

        .carousel-dots {
          position: absolute;
          bottom: 2px;
          left: 50%;
          transform: translateX(-50%);
          display: flex;
          gap: 3px;

          .dot {
            width: 4px;
            height: 4px;
            border-radius: 50%;
            background: rgba(192, 132, 252, 0.3);

            &.active {
              background: var(--primary-purple);
            }
          }
        }
      }
    }

    .layout-btn.active .layout-preview .layout-cell {
      background: rgba(192, 132, 252, 0.5);
      border-color: var(--primary-purple);
    }

    /* Radius Grid */
    .radius-grid {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 0.4rem;
    }

    .radius-btn {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.3rem;
      padding: 0.5rem 0.25rem;
      background: rgba(10, 5, 20, 0.5);
      border: 1px solid rgba(192, 132, 252, 0.2);
      border-radius: 6px;
      cursor: pointer;
      transition: all 0.2s;

      &:hover {
        background: rgba(192, 132, 252, 0.1);
        border-color: rgba(192, 132, 252, 0.4);
      }

      &.active {
        background: rgba(192, 132, 252, 0.15);
        border-color: var(--primary-purple);
        box-shadow: 0 0 0 1px var(--primary-purple);
      }

      span {
        font-size: 0.6rem;
        color: var(--text-muted);
        font-weight: 500;
      }

      &.active span {
        color: var(--light-purple);
      }
    }

    .radius-preview {
      width: 24px;
      height: 24px;
      background: rgba(192, 132, 252, 0.35);
      border: 1px solid rgba(192, 132, 252, 0.5);

      &.none { border-radius: 0; }
      &.small { border-radius: 2px; }
      &.medium { border-radius: 4px; }
      &.large { border-radius: 6px; }
      &.full { border-radius: 8px; }
    }

    .radius-btn.active .radius-preview {
      background: rgba(192, 132, 252, 0.5);
      border-color: var(--primary-purple);
    }

    .aspect-ratio-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 0.5rem;
    }

    .aspect-btn {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.35rem;
      padding: 0.5rem;
      background: rgba(15, 10, 25, 0.6);
      border: 1px solid rgba(192, 132, 252, 0.2);
      border-radius: 6px;
      cursor: pointer;
      transition: all 0.2s;

      &:hover {
        background: rgba(192, 132, 252, 0.1);
        border-color: rgba(192, 132, 252, 0.4);
      }

      &.active {
        background: rgba(192, 132, 252, 0.15);
        border-color: var(--primary-purple);
        box-shadow: 0 0 0 1px var(--primary-purple);
      }

      span {
        font-size: 0.7rem;
        color: var(--text-muted);
        font-weight: 500;
      }

      &.active span {
        color: var(--light-purple);
      }
    }

    .aspect-preview {
      background: rgba(192, 132, 252, 0.3);
      border: 1px solid rgba(192, 132, 252, 0.5);
      border-radius: 2px;
      display: flex;
      align-items: center;
      justify-content: center;

      &.auto {
        width: 32px;
        height: 24px;
        background: transparent;
        border: 1px dashed rgba(192, 132, 252, 0.5);

        svg {
          width: 100%;
          height: 100%;
          color: rgba(192, 132, 252, 0.6);
        }
      }

      &.square {
        width: 28px;
        height: 28px;
      }

      &.landscape {
        width: 32px;
        height: 24px;
      }

      &.landscape-wide {
        width: 36px;
        height: 20px;
      }

      &.portrait {
        width: 24px;
        height: 32px;
      }

      &.portrait-tall {
        width: 18px;
        height: 32px;
      }
    }

    .aspect-btn.active .aspect-preview {
      background: rgba(192, 132, 252, 0.5);
      border-color: var(--primary-purple);
    }

    .images-list {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      margin-bottom: 0.75rem;
    }

    .image-item {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      padding: 0.75rem;
      background: rgba(15, 10, 25, 0.5);
      border: 1px solid rgba(192, 132, 252, 0.15);
      border-radius: 10px;
    }

    .image-header {
      display: flex;
      justify-content: space-between;
      align-items: center;

      .image-number {
        font-size: 0.7rem;
        font-weight: 700;
        color: var(--primary-purple);
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }
    }

    .btn-remove {
      width: 24px;
      height: 24px;
      padding: 0;
      background: transparent;
      border: none;
      color: var(--text-muted);
      cursor: pointer;
      border-radius: 4px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.2s;

      svg {
        width: 14px;
        height: 14px;
      }

      &:hover {
        background: rgba(239, 68, 68, 0.15);
        color: #ef4444;
      }
    }

    .image-selector {
      width: 100%;
      height: 80px;
      padding: 0;
      background: rgba(10, 5, 20, 0.6);
      border: 1px dashed rgba(192, 132, 252, 0.3);
      border-radius: 6px;
      cursor: pointer;
      position: relative;
      overflow: hidden;
      transition: all 0.2s;

      &:hover {
        border-color: var(--primary-purple);
        background: rgba(192, 132, 252, 0.1);
      }

      &.has-image {
        border-style: solid;
        border-color: rgba(192, 132, 252, 0.2);

        img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .image-overlay {
          position: absolute;
          inset: 0;
          background: rgba(15, 10, 30, 0.85);
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.4rem;
          opacity: 0;
          transition: opacity 0.2s;

          svg {
            width: 16px;
            height: 16px;
            color: var(--light-purple);
          }

          span {
            font-size: 0.7rem;
            font-weight: 600;
            color: var(--light-purple);
            text-transform: uppercase;
          }
        }

        &:hover .image-overlay {
          opacity: 1;
        }
      }

      .select-placeholder {
        width: 100%;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 0.5rem;

        svg {
          width: 20px;
          height: 20px;
          color: rgba(192, 132, 252, 0.5);
        }

        span {
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--text-muted);
        }
      }

      &:hover .select-placeholder {
        svg {
          color: var(--primary-purple);
        }
        span {
          color: var(--light-purple);
        }
      }
    }

    .image-inputs {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
    }

    .input-group {
      display: flex;
      flex-direction: column;
      gap: 0.2rem;

      label {
        font-size: 0.65rem;
        font-weight: 600;
        color: var(--text-muted);
        text-transform: uppercase;
        letter-spacing: 0.3px;
      }

      input {
        width: 100%;
        padding: 0.5rem 0.6rem;
        background: rgba(10, 5, 20, 0.5);
        border: 1px solid rgba(192, 132, 252, 0.2);
        border-radius: 5px;
        color: var(--light-purple);
        font-size: 0.8rem;
        font-family: inherit;

        &:focus {
          outline: none;
          border-color: var(--primary-purple);
          background: rgba(15, 10, 25, 0.8);
        }

        &::placeholder {
          color: rgba(184, 169, 209, 0.4);
        }
      }
    }

    .btn-add {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.4rem;
      width: 100%;
      padding: 0.6rem;
      background: transparent;
      color: var(--text-muted);
      border: 1px dashed rgba(192, 132, 252, 0.3);
      border-radius: 6px;
      cursor: pointer;
      font-size: 0.8rem;
      font-weight: 500;
      transition: all 0.2s;

      svg {
        width: 14px;
        height: 14px;
      }

      &:hover {
        background: rgba(192, 132, 252, 0.1);
        border-color: var(--primary-purple);
        color: var(--light-purple);
      }
    }

  `]
})
export class GalleryBlockSettingsComponent {
  block = input.required<ContentBlock>();
  blockChange = output<ContentBlock>();
  assetSelectorVisibilityChange = output<boolean>();

  config!: GalleryBlockConfig;
  columnOptions = [1, 2, 3, 4, 5];
  showAssetSelector = signal<number | null>(null); // Tracks which image index is being edited

  constructor() {
    effect(() => {
      const block = this.block();
      this.config = { ...block.config } as GalleryBlockConfig;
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

  addImage() {
    this.config.images.push({
      id: crypto.randomUUID(),
      url: '',
      alt: '',
      order: this.config.images.length
    });
    this.onConfigChange();
  }

  removeImage(index: number) {
    this.config.images.splice(index, 1);
    // Reorder remaining images
    this.config.images.forEach((img, i) => {
      img.order = i;
    });
    this.onConfigChange();
  }

  openAssetSelector(index: number) {
    this.showAssetSelector.set(index);
    this.assetSelectorVisibilityChange.emit(true);
  }

  closeAssetSelector() {
    this.showAssetSelector.set(null);
    this.assetSelectorVisibilityChange.emit(false);
  }

  onAssetSelected(url: string) {
    const index = this.showAssetSelector();
    if (index !== null && this.config.images[index]) {
      this.config.images[index].url = url;
      this.onConfigChange();
    }
    this.closeAssetSelector();
  }

  setAspectRatio(ratio: 'auto' | 'square' | 'landscape' | 'landscape-wide' | 'portrait' | 'portrait-tall') {
    this.config.aspectRatio = ratio;
    this.onConfigChange();
  }

  setLayout(layout: string) {
    this.config.layout = layout as 'single' | 'grid' | 'masonry' | 'carousel';
    this.onConfigChange();
  }

  setColumns(columns: number) {
    this.config.columns = columns as 1 | 2 | 3 | 4 | 5;
    this.onConfigChange();
  }

  setSpacing(spacing: string) {
    this.config.spacing = spacing as 'none' | 'compact' | 'small' | 'medium' | 'large';
    this.onConfigChange();
  }

  setBorderRadius(radius: string) {
    this.config.borderRadius = radius as 'none' | 'small' | 'medium' | 'large' | 'full';
    this.onConfigChange();
  }

  /**
   * Get thumbnail URL for an image.
   * Uses the _thumb suffix pattern from the Cloud Function.
   */
  getThumbUrl(url: string): string {
    return getThumbnailUrl(url);
  }

  /**
   * Fallback to original image if thumbnail doesn't exist yet.
   */
  onImageError(event: Event, originalUrl: string) {
    const img = event.target as HTMLImageElement;
    // Only fallback if we're not already showing the original
    if (img.src !== originalUrl) {
      img.src = originalUrl;
    }
  }
}
