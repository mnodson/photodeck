import { Component, OnInit, signal, output, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Asset, AssetType, formatFileSize } from '../../models/asset.model';
import { AssetService } from '../../services/asset.service';
import { Auth } from '@angular/fire/auth';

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
          <button
            class="filter-btn"
            [class.active]="filterType() === 'video'"
            (click)="setFilterType('video')">
            Videos
          </button>
        </div>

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
      </div>

      <div class="modal-content">
        @if (loading()) {
          <div class="loading-state">
            <div class="spinner"></div>
            <p>Loading assets...</p>
          </div>
        } @else if (filteredAssets().length === 0) {
          <div class="empty-state">
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
              <circle cx="8.5" cy="8.5" r="1.5"></circle>
              <polyline points="21 15 16 10 5 21"></polyline>
            </svg>
            <p>No assets available</p>
          </div>
        } @else {
          <div class="assets-grid">
            @for (asset of filteredAssets(); track asset.id) {
              <div
                class="asset-item"
                [class.selected]="selectedAsset()?.id === asset.id"
                (click)="selectAsset(asset)">
                @if (asset.type === 'image') {
                  <img [src]="asset.url" [alt]="asset.name" loading="lazy">
                } @else if (asset.type === 'video') {
                  <video [src]="asset.url" preload="metadata"></video>
                  <div class="video-badge">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="white" stroke="none">
                      <polygon points="5 3 19 12 5 21 5 3"></polygon>
                    </svg>
                  </div>
                }
                <div class="asset-name">{{ asset.name }}</div>
              </div>
            }
          </div>
        }
      </div>

      <div class="modal-footer">
        <button class="btn-secondary" (click)="cancel()">Cancel</button>
        <button
          class="btn-primary"
          [disabled]="!selectedAsset()"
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
      max-width: 800px;
      max-height: 80vh;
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
      padding: 1.5rem;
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
  private auth = inject(Auth);

  assets = signal<Asset[]>([]);
  filteredAssets = signal<Asset[]>([]);
  loading = signal(true);
  uploading = signal(false);
  filterType = signal<AssetType | 'all'>('all');
  selectedAsset = signal<Asset | null>(null);

  assetSelected = output<string>(); // Emits the URL of selected asset
  cancelled = output<void>();

  ngOnInit() {
    this.loadAssets();
  }

  loadAssets() {
    this.loading.set(true);
    this.assetService.getAssets().subscribe({
      next: (assets) => {
        this.assets.set(assets);
        this.applyFilters();
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Error loading assets:', error);
        this.loading.set(false);
      }
    });
  }

  applyFilters() {
    let filtered = this.assets();

    if (this.filterType() !== 'all') {
      filtered = filtered.filter(asset => asset.type === this.filterType());
    }

    this.filteredAssets.set(filtered);
  }

  setFilterType(type: AssetType | 'all') {
    this.filterType.set(type);
    this.applyFilters();
  }

  selectAsset(asset: Asset) {
    this.selectedAsset.set(asset);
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
      this.selectedAsset.set(asset);
    } catch (error) {
      console.error('Error uploading file:', error);
    } finally {
      this.uploading.set(false);
    }
  }

  confirm() {
    const asset = this.selectedAsset();
    if (asset) {
      this.assetSelected.emit(asset.url);
    }
  }

  cancel() {
    this.cancelled.emit();
  }
}
