import { Component, input, ChangeDetectionStrategy, inject, signal } from '@angular/core';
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

  // Carousel state
  currentIndex = signal(0);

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

  // Carousel navigation methods
  get isCarousel(): boolean {
    return this.config.layout === 'carousel';
  }

  get canNavigatePrev(): boolean {
    return this.currentIndex() > 0;
  }

  get canNavigateNext(): boolean {
    return this.currentIndex() < this.sortedImages.length - 1;
  }

  navigatePrev(): void {
    if (this.canNavigatePrev) {
      this.currentIndex.update(i => i - 1);
    }
  }

  navigateNext(): void {
    if (this.canNavigateNext) {
      this.currentIndex.update(i => i + 1);
    }
  }

  goToSlide(index: number): void {
    if (index >= 0 && index < this.sortedImages.length) {
      this.currentIndex.set(index);
    }
  }

  getItemPosition(index: number): string {
    const current = this.currentIndex();
    const diff = index - current;

    if (diff === 0) return 'center';
    if (diff === -1) return 'prev';
    if (diff === 1) return 'next';
    if (diff < -1) return 'far-prev';
    return 'far-next';
  }

  getItemStyle(index: number): { [key: string]: string } {
    const current = this.currentIndex();
    const diff = index - current;

    // Calculate transforms based on position
    let translateX = diff * 60; // percentage offset
    let translateZ = 0; // depth in 3D space
    let rotateY = 0;
    let scale = 1;
    let opacity = 1;

    if (diff === 0) {
      // Center item - pushed forward in 3D space
      translateX = 0;
      translateZ = 200;
      rotateY = 0;
      scale = 1;
      opacity = 1;
    } else if (diff === -1) {
      // Previous item
      translateX = -55;
      translateZ = 0;
      rotateY = 45;
      scale = 0.75;
      opacity = 0.85;
    } else if (diff === 1) {
      // Next item
      translateX = 55;
      translateZ = 0;
      rotateY = -45;
      scale = 0.75;
      opacity = 0.85;
    } else if (diff < -1) {
      // Far previous items
      translateX = -75 - (Math.abs(diff) - 2) * 20;
      translateZ = -100 * (Math.abs(diff) - 1);
      rotateY = 55;
      scale = 0.55;
      opacity = Math.max(0, 0.3 - (Math.abs(diff) - 2) * 0.15);
    } else {
      // Far next items
      translateX = 75 + (diff - 2) * 20;
      translateZ = -100 * (diff - 1);
      rotateY = -55;
      scale = 0.55;
      opacity = Math.max(0, 0.3 - (diff - 2) * 0.15);
    }

    return {
      'transform': `translateX(${translateX}%) translateZ(${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
      'opacity': `${opacity}`
    };
  }
}
