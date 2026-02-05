import { Component, OnInit, signal, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Asset, AssetType, formatFileSize } from '../../models/asset.model';
import { AssetService } from '../../services/asset.service';
import { Auth } from '@angular/fire/auth';
import { AdminSubnavComponent } from '../../components/admin-subnav.component';
import { getThumbnailUrl } from '../../utils/thumbnail.utils';

@Component({
  selector: 'app-asset-library',
  imports: [CommonModule, FormsModule, AdminSubnavComponent],
  templateUrl: './asset-library.component.html',
  styleUrls: ['./asset-library.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AssetLibraryComponent implements OnInit {
  private assetService = inject(AssetService);
  private auth = inject(Auth);

  assets = signal<Asset[]>([]);
  filteredAssets = signal<Asset[]>([]);
  loading = signal(true);
  uploading = signal(false);
  filterType = signal<AssetType | 'all'>('all');
  searchTerm = signal('');
  selectedAsset = signal<Asset | null>(null);

  formatFileSize = formatFileSize;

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

    // Filter by type
    if (this.filterType() !== 'all') {
      filtered = filtered.filter(asset => asset.type === this.filterType());
    }

    // Filter by search term
    const search = this.searchTerm().toLowerCase();
    if (search) {
      filtered = filtered.filter(asset =>
        asset.name.toLowerCase().includes(search) ||
        asset.description?.toLowerCase().includes(search) ||
        asset.tags?.some(tag => tag.toLowerCase().includes(search))
      );
    }

    this.filteredAssets.set(filtered);
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.uploadFiles(Array.from(input.files));
    }
  }

  async uploadFiles(files: File[]) {
    this.uploading.set(true);
    const userId = this.auth.currentUser?.uid || 'anonymous';

    try {
      for (const file of files) {
        await this.assetService.uploadAsset(file, userId);
      }
      this.loadAssets(); // Reload to show new assets
    } catch (error) {
      console.error('Error uploading files:', error);
    } finally {
      this.uploading.set(false);
    }
  }

  setFilterType(type: AssetType | 'all') {
    this.filterType.set(type);
    this.applyFilters();
  }

  onSearchChange(term: string) {
    this.searchTerm.set(term);
    this.applyFilters();
  }

  selectAsset(asset: Asset) {
    this.selectedAsset.set(asset);
  }

  closeDetails() {
    this.selectedAsset.set(null);
  }

  async deleteAsset(asset: Asset) {
    if (!confirm(`Are you sure you want to delete "${asset.name}"?`)) {
      return;
    }

    try {
      await this.assetService.deleteAsset(asset);
      this.loadAssets();
      if (this.selectedAsset()?.id === asset.id) {
        this.closeDetails();
      }
    } catch (error) {
      console.error('Error deleting asset:', error);
      alert('Failed to delete asset');
    }
  }

  copyUrl(url: string) {
    navigator.clipboard.writeText(url);
    // Could add a toast notification here
  }

  getAssetIcon(type: AssetType): string {
    switch (type) {
      case 'image':
        return 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12';
      case 'video':
        return 'M23 7l-7 5 7 5V7z M2 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z';
      case 'document':
        return 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M16 13H8 M16 17H8 M10 9H8';
      default:
        return 'M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z M13 2v7h7';
    }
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
