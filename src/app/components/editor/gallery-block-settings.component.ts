import { Component, input, output, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ContentBlock, GalleryBlockConfig } from '../../models/page-layout.model';
import { AssetSelectorComponent } from '../asset-selector/asset-selector.component';

/**
 * Gallery Block Settings Component
 * Form controls for editing gallery block
 */
@Component({
  selector: 'app-gallery-block-settings',
  imports: [CommonModule, FormsModule, AssetSelectorComponent],
  template: `
    <div class="settings-form">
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

      <div class="setting-group">
        <label>Layout</label>
        <select
          class="setting-input"
          [(ngModel)]="config.layout"
          (ngModelChange)="onConfigChange()">
          <option value="single">Single Image</option>
          <option value="grid">Grid</option>
          <option value="masonry">Masonry</option>
          <option value="carousel">Carousel</option>
        </select>
      </div>

      @if (config.layout !== 'single') {
        <div class="setting-group">
          <label>Columns</label>
          <div class="radio-group">
            @for (col of columnOptions; track col) {
              <label class="radio-option">
                <input
                  type="radio"
                  name="columns"
                  [value]="col"
                  [(ngModel)]="config.columns"
                  (ngModelChange)="onConfigChange()">
                <span>{{ col }}</span>
              </label>
            }
          </div>
        </div>

        <div class="setting-group">
          <label>Spacing</label>
          <select
            class="setting-input"
            [(ngModel)]="config.spacing"
            (ngModelChange)="onConfigChange()">
            <option value="none">None</option>
            <option value="compact">Compact</option>
            <option value="small">Small</option>
            <option value="medium">Medium</option>
            <option value="large">Large</option>
          </select>
        </div>
      }

      <div class="setting-group">
        <label>Border Radius</label>
        <select
          class="setting-input"
          [(ngModel)]="config.borderRadius"
          (ngModelChange)="onConfigChange()">
          <option value="none">None (Square)</option>
          <option value="small">Small (4px)</option>
          <option value="medium">Medium (8px)</option>
          <option value="large">Large (16px)</option>
          <option value="full">Full (24px)</option>
        </select>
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

      <div class="setting-group">
        <label>Images</label>
        <p class="help-text">Add images to your gallery. Drag to reorder.</p>

        <div class="images-list">
          @for (image of config.images; track $index; let i = $index) {
            <div class="image-item">
              <div class="image-inputs">
                <div class="input-with-button">
                  <input
                    type="text"
                    class="setting-input"
                    [(ngModel)]="image.url"
                    (ngModelChange)="onConfigChange()"
                    placeholder="Image URL">
                  <button
                    type="button"
                    class="btn-asset-picker"
                    (click)="openAssetSelector(i)"
                    title="Select from asset library">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                      <circle cx="8.5" cy="8.5" r="1.5"></circle>
                      <polyline points="21 15 16 10 5 21"></polyline>
                    </svg>
                  </button>
                </div>
                <input
                  type="text"
                  class="setting-input"
                  [(ngModel)]="image.alt"
                  (ngModelChange)="onConfigChange()"
                  placeholder="Alt text">
              </div>
              @if (image.url) {
                <div class="image-preview">
                  <img [src]="image.url" [alt]="image.alt">
                </div>
              }
              <button
                type="button"
                class="btn-icon btn-danger"
                (click)="removeImage(i)"
                title="Remove image">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
          }
        </div>

        <button
          type="button"
          class="btn-secondary btn-small"
          (click)="addImage()">
          + Add Image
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
      gap: 1.5rem;
    }

    .setting-group {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;

      label {
        color: var(--light-purple);
        font-size: 0.9rem;
        font-weight: 500;
      }

      .setting-input {
        width: 100%;
        padding: 0.75rem;
        background: rgba(15, 10, 25, 0.6);
        border: 1px solid rgba(192, 132, 252, 0.3);
        border-radius: 6px;
        color: var(--light-purple);
        font-size: 0.95rem;
        font-family: inherit;

        &:focus {
          outline: none;
          border-color: var(--primary-purple);
          background: rgba(15, 10, 25, 0.8);
        }

        &::placeholder {
          color: rgba(184, 169, 209, 0.5);
        }
      }

      .help-text {
        color: var(--text-muted);
        font-size: 0.8rem;
        margin: 0;
      }

      .input-with-button {
        display: flex;
        gap: 0.5rem;

        .setting-input {
          flex: 1;
        }

        .btn-asset-picker {
          padding: 0.75rem;
          background: rgba(192, 132, 252, 0.1);
          border: 1px solid rgba(192, 132, 252, 0.3);
          border-radius: 6px;
          color: var(--primary-purple);
          cursor: pointer;
          transition: all 0.3s;
          display: flex;
          align-items: center;
          justify-content: center;

          &:hover {
            background: rgba(192, 132, 252, 0.2);
            border-color: var(--primary-purple);
          }

          svg {
            display: block;
          }
        }
      }
    }

    .radio-group {
      display: flex;
      gap: 1rem;
      flex-wrap: wrap;

      .radio-option {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        cursor: pointer;

        input[type="radio"] {
          cursor: pointer;
        }

        span {
          color: var(--light-purple);
          font-size: 0.9rem;
        }
      }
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
      gap: 1rem;
      margin-bottom: 0.5rem;
    }

    .image-item {
      display: flex;
      gap: 0.5rem;
      align-items: flex-start;
      padding: 0.75rem;
      background: rgba(30, 20, 40, 0.6);
      border: 1px solid rgba(192, 132, 252, 0.2);
      border-radius: 8px;

      .image-inputs {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
      }

      .image-preview {
        width: 80px;
        height: 80px;
        border-radius: 4px;
        overflow: hidden;
        background: rgba(15, 10, 25, 0.6);
        border: 1px solid rgba(192, 132, 252, 0.2);

        img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
      }
    }

    .btn-secondary {
      padding: 0.5rem 1rem;
      background: transparent;
      color: var(--light-purple);
      border: 1px solid rgba(192, 132, 252, 0.4);
      border-radius: 6px;
      cursor: pointer;
      font-size: 0.9rem;
      transition: all 0.3s;

      &:hover {
        background: rgba(192, 132, 252, 0.1);
        border-color: var(--primary-purple);
      }

      &.btn-small {
        padding: 0.5rem 0.75rem;
        font-size: 0.85rem;
      }
    }

    .btn-icon {
      padding: 0.5rem;
      background: transparent;
      border: none;
      color: var(--text-muted);
      cursor: pointer;
      border-radius: 4px;
      transition: all 0.3s;

      &:hover {
        background: rgba(192, 132, 252, 0.1);
        color: var(--light-purple);
      }

      &.btn-danger:hover {
        background: rgba(239, 68, 68, 0.1);
        color: #ef4444;
      }
    }
  `]
})
export class GalleryBlockSettingsComponent {
  block = input.required<ContentBlock>();
  blockChange = output<ContentBlock>();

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
  }

  closeAssetSelector() {
    this.showAssetSelector.set(null);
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
}
