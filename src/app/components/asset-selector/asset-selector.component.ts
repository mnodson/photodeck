import { Component, OnInit, signal, output, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Asset, AssetType, formatFileSize } from '../../models/asset.model';
import { AssetService } from '../../services/asset.service';
import { PortfolioAdminService } from '../../services/portfolio-admin.service';
import { Auth } from '@angular/fire/auth';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DestroyRef } from '@angular/core';
import { getThumbnailUrl } from '../../utils/thumbnail.utils';

type AssetSource = 'library' | 'portfolio';

interface SelectableItem {
  id: string;
  name: string;
  url: string;
  thumbnailUrl?: string;
  type: 'image' | 'video';
  source: AssetSource;
}

@Component({
  selector: 'app-asset-selector',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="asset-selector-overlay" (click)="cancel()"></div>
    <div class="asset-selector-modal">
      <div class="modal-header">
        <h3>Select Asset</h3>
        <button class="btn-close" (click)="cancel()">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>

      <!-- Source Toggle -->
      <div class="source-toggle">
        <button
          class="source-btn"
          [class.active]="activeSource() === 'library'"
          (click)="setSource('library')">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
          </svg>
          Asset Library
        </button>
        <button
          class="source-btn"
          [class.active]="activeSource() === 'portfolio'"
          (click)="setSource('portfolio')">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
            <circle cx="8.5" cy="8.5" r="1.5"></circle>
            <polyline points="21 15 16 10 5 21"></polyline>
          </svg>
          Portfolio Images
        </button>
      </div>

      <div class="modal-toolbar">
        <div class="toolbar-filters">
          <button
            class="filter-btn"
            [class.active]="filterType() === 'all'"
            (click)="setFilterType('all')">
            All
          </button>
          <button
            class="filter-btn"
            [class.active]="filterType() === 'image'"
            (click)="setFilterType('image')">
            Images
          </button>
          @if (activeSource() === 'library') {
            <button
              class="filter-btn"
              [class.active]="filterType() === 'video'"
              (click)="setFilterType('video')">
              Videos
            </button>
          }
        </div>

        @if (activeSource() === 'library') {
          <label class="btn-upload">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="17 8 12 3 7 8"></polyline>
              <line x1="12" y1="3" x2="12" y2="15"></line>
            </svg>
            Upload
            <input
              type="file"
              accept="image/*,video/*"
              (change)="onFileSelected($event)"
              [disabled]="uploading()">
          </label>
        }
      </div>

      <div class="modal-content">
        @if (loading()) {
          <div class="loading-state">
            <div class="spinner"></div>
            <p>Loading {{ activeSource() === 'portfolio' ? 'portfolio images' : 'assets' }}...</p>
          </div>
        } @else if (filteredItems().length === 0) {
          <div class="empty-state">
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
              <circle cx="8.5" cy="8.5" r="1.5"></circle>
              <polyline points="21 15 16 10 5 21"></polyline>
            </svg>
            @if (activeSource() === 'portfolio') {
              <p>No portfolio images available</p>
              <span class="empty-hint">Upload images in the Portfolio section first</span>
            } @else {
              <p>No assets available</p>
              <span class="empty-hint">Upload assets using the button above</span>
            }
          </div>
        } @else {
          <div class="assets-grid">
            @for (item of filteredItems(); track item.id) {
              <div
                class="asset-item"
                [class.selected]="selectedItem()?.id === item.id"
                (click)="selectItem(item)">
                @if (item.type === 'image') {
                  <img [src]="item.thumbnailUrl || getThumbUrl(item.url)" [alt]="item.name" loading="lazy" decoding="async" (error)="onImageError($event, item.url)">
                } @else if (item.type === 'video') {
                  <video [src]="item.url" preload="metadata"></video>
                  <div class="video-badge">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="white" stroke="none">
                      <polygon points="5 3 19 12 5 21 5 3"></polygon>
                    </svg>
                  </div>
                }
                <div class="asset-name">{{ item.name }}</div>
                @if (item.source === 'portfolio') {
                  <div class="source-badge">Portfolio</div>
                }
              </div>
            }
          </div>
        }
      </div>

      <div class="modal-footer">
        <button class="btn-secondary" (click)="cancel()">Cancel</button>
        <button
          class="btn-primary"
          [disabled]="!selectedItem()"
          (click)="confirm()">
          Select Asset
        </button>
      </div>
    </div>
  `,
  styles: [`
    .asset-selector-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.7);
      z-index: 9998;
      animation: fadeIn 0.2s ease;
    }

    .asset-selector-modal {
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 90%;
      max-width: 900px;
      max-height: 85vh;
      background: var(--dark-bg);
      border: 1px solid rgba(192, 132, 252, 0.3);
      border-radius: 16px;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      animation: scaleIn 0.3s ease;
    }

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1.25rem 1.5rem;
      border-bottom: 1px solid rgba(192, 132, 252, 0.2);

      h3 {
        color: var(--light-purple);
        margin: 0;
        font-size: 1.25rem;
        font-weight: 500;
      }

      .btn-close {
        background: none;
        border: none;
        color: var(--text-muted);
        cursor: pointer;
        padding: 0.5rem;
        transition: color 0.2s ease;

        &:hover {
          color: var(--light-purple);
        }
      }
    }

    .source-toggle {
      display: flex;
      gap: 0.5rem;
      padding: 1rem 1.5rem;
      border-bottom: 1px solid rgba(192, 132, 252, 0.15);
      background: rgba(15, 10, 25, 0.4);
    }

    .source-btn {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      flex: 1;
      padding: 0.75rem 1rem;
      background: transparent;
      border: 1px solid rgba(192, 132, 252, 0.2);
      border-radius: 8px;
      color: var(--text-muted);
      font-size: 0.9rem;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s ease;
      justify-content: center;

      svg {
        opacity: 0.7;
      }

      &:hover {
        border-color: rgba(192, 132, 252, 0.4);
        color: var(--light-purple);
        background: rgba(192, 132, 252, 0.05);
      }

      &.active {
        background: rgba(192, 132, 252, 0.15);
        border-color: var(--primary-purple);
        color: var(--primary-purple);

        svg {
          opacity: 1;
        }
      }
    }

    .modal-toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1rem 1.5rem;
      border-bottom: 1px solid rgba(192, 132, 252, 0.2);

      .toolbar-filters {
        display: flex;
        gap: 0.5rem;
      }

      .filter-btn {
        padding: 0.5rem 1rem;
        background: transparent;
        border: 1px solid rgba(192, 132, 252, 0.3);
        border-radius: 6px;
        color: var(--light-purple);
        font-size: 0.875rem;
        cursor: pointer;
        transition: all 0.2s ease;

        &:hover {
          border-color: var(--primary-purple);
          background: rgba(192, 132, 252, 0.1);
        }

        &.active {
          background: var(--primary-purple);
          border-color: var(--primary-purple);
          color: white;
        }
      }

      .btn-upload {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.5rem 1rem;
        background: rgba(192, 132, 252, 0.1);
        border: 1px solid var(--primary-purple);
        border-radius: 6px;
        color: var(--primary-purple);
        font-size: 0.875rem;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.2s ease;

        &:hover {
          background: rgba(192, 132, 252, 0.2);
        }

        input[type="file"] {
          display: none;
        }
      }
    }

    .modal-content {
      flex: 1;
      overflow-y: auto;
      padding: 1.5rem;
    }

    .loading-state,
    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 3rem;
      color: var(--text-muted);

      .spinner {
        width: 32px;
        height: 32px;
        border: 3px solid rgba(192, 132, 252, 0.2);
        border-top-color: var(--primary-purple);
        border-radius: 50%;
        animation: spin 0.8s linear infinite;
        margin-bottom: 1rem;
      }

      svg {
        margin-bottom: 1rem;
        opacity: 0.5;
      }

      p {
        margin: 0;
      }
    }

    .assets-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
      gap: 1rem;
    }

    .asset-item {
      position: relative;
      aspect-ratio: 1;
      background: rgba(15, 10, 25, 0.8);
      border: 2px solid rgba(192, 132, 252, 0.2);
      border-radius: 8px;
      overflow: hidden;
      cursor: pointer;
      transition: all 0.2s ease;

      &:hover {
        border-color: var(--primary-purple);
        transform: scale(1.05);
      }

      &.selected {
        border-color: var(--primary-purple);
        box-shadow: 0 0 0 3px rgba(192, 132, 252, 0.3);
      }

      img, video {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }

      .video-badge {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        pointer-events: none;
      }

      .asset-name {
        position: absolute;
        bottom: 0;
        left: 0;
        right: 0;
        padding: 0.5rem;
        background: linear-gradient(to top, rgba(0, 0, 0, 0.8), transparent);
        color: white;
        font-size: 0.75rem;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .source-badge {
        position: absolute;
        top: 0.5rem;
        left: 0.5rem;
        padding: 0.2rem 0.5rem;
        background: rgba(192, 132, 252, 0.9);
        border-radius: 4px;
        color: white;
        font-size: 0.65rem;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.03em;
      }
    }

    .empty-hint {
      font-size: 0.85rem;
      color: var(--text-muted);
      opacity: 0.7;
      margin-top: 0.25rem;
    }

    .modal-footer {
      display: flex;
      justify-content: flex-end;
      gap: 0.75rem;
      padding: 1.5rem;
      border-top: 1px solid rgba(192, 132, 252, 0.2);

      button {
        padding: 0.75rem 1.5rem;
        border-radius: 8px;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.2s ease;

        &:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
      }

      .btn-secondary {
        background: transparent;
        border: 1px solid rgba(192, 132, 252, 0.3);
        color: var(--light-purple);

        &:hover:not(:disabled) {
          border-color: var(--primary-purple);
          background: rgba(192, 132, 252, 0.1);
        }
      }

      .btn-primary {
        background: var(--gradient-primary);
        border: none;
        color: white;

        &:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(192, 132, 252, 0.3);
        }
      }
    }

    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    @keyframes scaleIn {
      from {
        opacity: 0;
        transform: translate(-50%, -50%) scale(0.9);
      }
      to {
        opacity: 1;
        transform: translate(-50%, -50%) scale(1);
      }
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AssetSelectorComponent implements OnInit {
  private assetService = inject(AssetService);
  private portfolioService = inject(PortfolioAdminService);
  private auth = inject(Auth);
  private destroyRef = inject(DestroyRef);

  // Source selection
  activeSource = signal<AssetSource>('library');

  // Items from both sources
  libraryItems = signal<SelectableItem[]>([]);
  portfolioItems = signal<SelectableItem[]>([]);
  filteredItems = signal<SelectableItem[]>([]);

  loading = signal(true);
  uploading = signal(false);
  filterType = signal<'image' | 'video' | 'all'>('all');
  selectedItem = signal<SelectableItem | null>(null);

  assetSelected = output<string>(); // Emits the URL of selected asset
  cancelled = output<void>();

  ngOnInit() {
    this.loadAssets();
    this.loadPortfolioImages();
  }

  loadAssets() {
    this.assetService.getAssets().pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (assets) => {
        const items: SelectableItem[] = assets
          .filter(a => a.type === 'image' || a.type === 'video')
          .map(asset => ({
            id: asset.id,
            name: asset.name,
            url: asset.url,
            thumbnailUrl: asset.thumbnailUrl,
            type: asset.type as 'image' | 'video',
            source: 'library' as AssetSource,
          }));
        this.libraryItems.set(items);
        this.applyFilters();
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Error loading assets:', error);
        this.loading.set(false);
      }
    });
  }

  loadPortfolioImages() {
    this.portfolioService.queryImages({ visibleOnly: false }).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (images) => {
        const items: SelectableItem[] = images.map(img => ({
          id: img.id || '',
          name: img.caption || img.filename || 'Portfolio Image',
          url: img.url,
          thumbnailUrl: img.thumbnailUrl,
          type: 'image' as const,
          source: 'portfolio' as AssetSource,
        }));
        this.portfolioItems.set(items);
        this.applyFilters();
      },
      error: (error) => {
        console.error('Error loading portfolio images:', error);
      }
    });
  }

  applyFilters() {
    const source = this.activeSource();
    let items = source === 'library' ? this.libraryItems() : this.portfolioItems();

    if (this.filterType() !== 'all') {
      items = items.filter(item => item.type === this.filterType());
    }

    this.filteredItems.set(items);
  }

  setSource(source: AssetSource) {
    this.activeSource.set(source);
    this.selectedItem.set(null);
    // Reset to 'all' filter when switching sources
    if (source === 'portfolio') {
      this.filterType.set('all');
    }
    this.applyFilters();
  }

  setFilterType(type: 'image' | 'video' | 'all') {
    this.filterType.set(type);
    this.applyFilters();
  }

  selectItem(item: SelectableItem) {
    this.selectedItem.set(item);
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.uploadFile(input.files[0]);
    }
  }

  async uploadFile(file: File) {
    this.uploading.set(true);
    const userId = this.auth.currentUser?.uid || 'anonymous';

    try {
      const asset = await this.assetService.uploadAsset(file, userId);
      this.loadAssets();
      // Select the newly uploaded asset
      this.selectedItem.set({
        id: asset.id,
        name: asset.name,
        url: asset.url,
        thumbnailUrl: asset.thumbnailUrl,
        type: asset.type as 'image' | 'video',
        source: 'library',
      });
    } catch (error) {
      console.error('Error uploading file:', error);
    } finally {
      this.uploading.set(false);
    }
  }

  confirm() {
    const item = this.selectedItem();
    if (item) {
      this.assetSelected.emit(item.url);
    }
  }

  cancel() {
    this.cancelled.emit();
  }

  /** Get thumbnail URL for grid display */
  getThumbUrl(url: string): string {
    return getThumbnailUrl(url);
  }

  /** Fallback to original if thumbnail doesn't exist */
  onImageError(event: Event, originalUrl: string) {
    const img = event.target as HTMLImageElement;
    if (img.src !== originalUrl) {
      img.src = originalUrl;
    }
  }
}
