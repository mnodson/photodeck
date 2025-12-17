import { Component, input, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ContentBlock, HeroBlockConfig, isHeroBlock } from '../../../models/page-layout.model';
import { ImageService } from '../../../services/image.service';

/**
 * Hero/Banner block component
 * Displays a hero section with background image, title, subtitle, and CTA buttons
 */
@Component({
  selector: 'app-hero-block',
  imports: [CommonModule, RouterLink],
  templateUrl: './hero-block.component.html',
  styleUrls: ['./hero-block.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HeroBlockComponent {
  block = input.required<ContentBlock>();
  imageService = inject(ImageService);

  get config(): HeroBlockConfig {
    const blockConfig = this.block().config;
    if (!isHeroBlock(blockConfig)) {
      throw new Error('Invalid block configuration for HeroBlockComponent');
    }
    return blockConfig;
  }

  get styling() {
    return this.block().styling;
  }

  get heightClass(): string {
    const height = this.config.height || 'large';
    return `hero-${height}`;
  }

  get alignmentClass(): string {
    return `text-${this.config.textAlignment || 'center'}`;
  }

  get overlayOpacity(): number {
    return this.config.overlayOpacity !== undefined ? this.config.overlayOpacity : 0.4;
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

  getBackgroundImageUrl(): string | null {
    if (!this.config.backgroundImageUrl) {
      return null;
    }
    return this.imageService.getImageUrl(this.config.backgroundImageUrl);
  }

  getLogoUrl(): string | null {
    if (!this.config.logoUrl) {
      return null;
    }
    return this.imageService.getImageUrl(this.config.logoUrl);
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.style.display = 'none';
    console.warn('Failed to load hero image:', img.src);
  }
}
