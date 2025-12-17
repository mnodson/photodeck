import { Component, input, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ContentBlock, GalleryBlockConfig, isGalleryBlock } from '../../../models/page-layout.model';
import { ImageService } from '../../../services/image.service';

/**
 * Image gallery block component
 * Displays a collection of images in various layouts
 */
@Component({
  selector: 'app-gallery-block',
  imports: [CommonModule],
  templateUrl: './gallery-block.component.html',
  styleUrls: ['./gallery-block.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class GalleryBlockComponent {
  block = input.required<ContentBlock>();
  imageService = inject(ImageService);

  get config(): GalleryBlockConfig {
    const blockConfig = this.block().config;
    if (!isGalleryBlock(blockConfig)) {
      throw new Error('Invalid block configuration for GalleryBlockComponent');
    }
    return blockConfig;
  }

  get styling() {
    return this.block().styling;
  }

  get layoutClass(): string {
    return `gallery-${this.config.layout || 'grid'}`;
  }

  get columnsClass(): string {
    return `gallery-columns-${this.config.columns || 3}`;
  }

  get spacingClass(): string {
    return `gallery-spacing-${this.config.spacing || 'medium'}`;
  }

  get borderRadiusClass(): string {
    return `gallery-radius-${this.config.borderRadius || 'small'}`;
  }

  get aspectRatioClass(): string {
    return `gallery-aspect-${this.config.aspectRatio || 'square'}`;
  }

  get paddingTopClass(): string {
    return this.styling?.paddingTop ? `pt-${this.styling.paddingTop}` : '';
  }

  get paddingBottomClass(): string {
    return this.styling?.paddingBottom ? `pb-${this.styling.paddingBottom}` : '';
  }

  get marginTopClass(): string {
    return this.styling?.marginTop ? `mt-${this.styling.marginTop}` : '';
  }

  get marginBottomClass(): string {
    return this.styling?.marginBottom ? `mb-${this.styling.marginBottom}` : '';
  }

  get sortedImages() {
    return [...this.config.images].sort((a, b) => a.order - b.order);
  }

  getImageUrl(imageUrl: string): string {
    return this.imageService.getImageUrl(imageUrl);
  }

  getThumbnailUrl(image: any): string {
    return image.thumbnailUrl
      ? this.imageService.getImageUrl(image.thumbnailUrl)
      : this.getImageUrl(image.url);
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.style.display = 'none';
    console.warn('Failed to load gallery image:', img.src);
  }
}
