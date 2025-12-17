import { Component, input, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ContentBlock, CTABlockConfig, isCTABlock } from '../../../models/page-layout.model';
import { ImageService } from '../../../services/image.service';

/**
 * Call-to-Action block component
 * Displays a prominent CTA section with heading, message, and action buttons
 */
@Component({
  selector: 'app-cta-block',
  imports: [CommonModule, RouterLink],
  templateUrl: './cta-block.component.html',
  styleUrls: ['./cta-block.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CTABlockComponent {
  block = input.required<ContentBlock>();
  imageService = inject(ImageService);

  get config(): CTABlockConfig {
    const blockConfig = this.block().config;
    if (!isCTABlock(blockConfig)) {
      throw new Error('Invalid block configuration for CTABlockComponent');
    }
    return blockConfig;
  }

  get styling() {
    return this.block().styling;
  }

  get backgroundStyleClass(): string {
    return `bg-${this.config.backgroundStyle}`;
  }

  get alignmentClass(): string {
    return `text-${this.config.textAlignment || 'center'}`;
  }

  getBackgroundImageUrl(): string | null {
    if (this.config.backgroundStyle !== 'image' || !this.config.backgroundImageUrl) {
      return null;
    }
    return this.imageService.getImageUrl(this.config.backgroundImageUrl);
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.style.display = 'none';
    console.warn('Failed to load CTA background image:', img.src);
  }
}
