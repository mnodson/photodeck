import { Component, input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ContentBlock, TextContentBlockConfig, isTextContentBlock } from '../../../models/page-layout.model';

/**
 * Text/Rich content block component
 * Displays rich text content with optional heading
 */
@Component({
  selector: 'app-text-content-block',
  imports: [CommonModule],
  templateUrl: './text-content-block.component.html',
  styleUrls: ['./text-content-block.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TextContentBlockComponent {
  block = input.required<ContentBlock>();

  constructor(private sanitizer: DomSanitizer) {}

  get config(): TextContentBlockConfig {
    const blockConfig = this.block().config;
    if (!isTextContentBlock(blockConfig)) {
      throw new Error('Invalid block configuration for TextContentBlockComponent');
    }
    return blockConfig;
  }

  get styling() {
    return this.block().styling;
  }

  get columnClass(): string {
    const columns = this.config.columnCount || 1;
    return `columns-${columns}`;
  }

  get alignmentClass(): string {
    return `text-${this.config.textAlignment || 'left'}`;
  }

  get maxWidthClass(): string {
    return `max-width-${this.config.maxWidth || 'large'}`;
  }

  get sanitizedContent(): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(this.config.content);
  }

  get headingLevel(): string {
    return this.config.headingLevel || 'h2';
  }

  get cardStyles(): { [key: string]: string } {
    if (!this.config.cardStyle) {
      return {};
    }

    const styles: { [key: string]: string } = {};

    if (this.config.cardBackground) {
      styles['background-color'] = this.config.cardBackground;
    }
    if (this.config.cardBorderColor && this.config.cardBorderWidth) {
      styles['border'] = `${this.config.cardBorderWidth} solid ${this.config.cardBorderColor}`;
    }
    if (this.config.cardBorderRadius) {
      styles['border-radius'] = this.config.cardBorderRadius;
    }
    if (this.config.cardPadding) {
      styles['padding'] = this.config.cardPadding;
    }

    return styles;
  }

  get hasCardStyle(): boolean {
    return !!this.config.cardStyle;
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
}
