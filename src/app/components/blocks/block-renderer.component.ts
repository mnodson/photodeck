import { Component, input, ViewContainerRef, OnInit, inject, ChangeDetectionStrategy, effect, ComponentRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ContentBlock } from '../../models/page-layout.model';

/**
 * Dynamic block renderer component
 * Loads and renders the appropriate block component based on the block type
 */
@Component({
  selector: 'app-block-renderer',
  imports: [CommonModule],
  template: `
    <div
      class="block-wrapper"
      [class.block-hidden]="!block().isVisible"
      [class]="getSpacingClasses()">
      <!-- Block content will be dynamically inserted here -->
    </div>
  `,
  styles: [`
    .block-wrapper {
      width: 100%;
      position: relative;
    }

    .block-hidden {
      display: none;
    }

    // Padding classes
    .padding-top-small { padding-top: 1rem; }
    .padding-top-medium { padding-top: 2rem; }
    .padding-top-large { padding-top: 4rem; }

    .padding-bottom-small { padding-bottom: 1rem; }
    .padding-bottom-medium { padding-bottom: 2rem; }
    .padding-bottom-large { padding-bottom: 4rem; }

    // Margin classes
    .margin-top-small { margin-top: 1rem; }
    .margin-top-medium { margin-top: 2rem; }
    .margin-top-large { margin-top: 4rem; }

    .margin-bottom-small { margin-bottom: 1rem; }
    .margin-bottom-medium { margin-bottom: 2rem; }
    .margin-bottom-large { margin-bottom: 4rem; }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BlockRendererComponent implements OnInit {
  block = input.required<ContentBlock>();

  private viewContainerRef = inject(ViewContainerRef);
  private currentBlockType: string | null = null;
  private componentRef: ComponentRef<any> | null = null;
  private initialized = false;

  constructor() {
    // Use effect to reactively update when block changes
    effect(() => {
      const block = this.block();
      // Only run after initialization
      if (this.initialized && this.componentRef) {
        // If block type changed, reload the component
        if (block.type !== this.currentBlockType) {
          this.loadBlockComponent();
        } else {
          // Otherwise just update the input to trigger re-render in child
          this.componentRef.setInput('block', block);
        }
      }
    });
  }

  async ngOnInit() {
    await this.loadBlockComponent();
    this.initialized = true;
  }

  getSpacingClasses(): string {
    const styling = this.block().styling;
    if (!styling) return '';

    const classes: string[] = [];

    if (styling.paddingTop && styling.paddingTop !== 'none') {
      classes.push(`padding-top-${styling.paddingTop}`);
    }
    if (styling.paddingBottom && styling.paddingBottom !== 'none') {
      classes.push(`padding-bottom-${styling.paddingBottom}`);
    }
    if (styling.marginTop && styling.marginTop !== 'none') {
      classes.push(`margin-top-${styling.marginTop}`);
    }
    if (styling.marginBottom && styling.marginBottom !== 'none') {
      classes.push(`margin-bottom-${styling.marginBottom}`);
    }

    return classes.join(' ');
  }

  private async loadBlockComponent() {
    const block = this.block();

    // Clear any existing content
    this.viewContainerRef.clear();
    this.componentRef = null;

    // Dynamically import and create the appropriate component
    try {
      let componentRef: ComponentRef<any> | undefined;

      switch (block.type) {
        case 'hero':
          const { HeroBlockComponent } = await import('./hero-block/hero-block.component');
          componentRef = this.viewContainerRef.createComponent(HeroBlockComponent);
          break;

        case 'text-content':
          const { TextContentBlockComponent } = await import('./text-content-block/text-content-block.component');
          componentRef = this.viewContainerRef.createComponent(TextContentBlockComponent);
          break;

        case 'image-gallery':
          const { GalleryBlockComponent } = await import('./gallery-block/gallery-block.component');
          componentRef = this.viewContainerRef.createComponent(GalleryBlockComponent);
          break;

        case 'cta':
          const { CTABlockComponent } = await import('./cta-block/cta-block.component');
          componentRef = this.viewContainerRef.createComponent(CTABlockComponent);
          break;

        case 'video':
          const { VideoBlockComponent } = await import('./video-block/video-block.component');
          componentRef = this.viewContainerRef.createComponent(VideoBlockComponent);
          break;

        case 'spacer':
          const { SpacerBlockComponent } = await import('./spacer-block/spacer-block.component');
          componentRef = this.viewContainerRef.createComponent(SpacerBlockComponent);
          break;

        case 'quote':
          const { QuoteBlockComponent } = await import('./quote-block/quote-block.component');
          componentRef = this.viewContainerRef.createComponent(QuoteBlockComponent);
          break;

        case 'pricing-card':
          const { PricingCardBlockComponent } = await import('./pricing-card-block/pricing-card-block.component');
          componentRef = this.viewContainerRef.createComponent(PricingCardBlockComponent);
          break;

        case 'form':
          const { FormBlockComponent } = await import('./form-block/form-block.component');
          componentRef = this.viewContainerRef.createComponent(FormBlockComponent);
          break;

        case 'process-steps':
          const { ProcessStepsBlockComponent } = await import('./process-steps-block/process-steps-block.component');
          componentRef = this.viewContainerRef.createComponent(ProcessStepsBlockComponent);
          break;

        case 'grid':
          const { GridBlockComponent } = await import('./grid-block/grid-block.component');
          componentRef = this.viewContainerRef.createComponent(GridBlockComponent);
          break;

        case 'button':
          const { ButtonBlockComponent } = await import('./button-block/button-block.component');
          componentRef = this.viewContainerRef.createComponent(ButtonBlockComponent);
          break;

        default:
          console.warn(`Unknown block type: ${block.type}`);
          return;
      }

      // Pass the block configuration to the component and store reference
      if (componentRef) {
        componentRef.setInput('block', block);
        this.componentRef = componentRef;
        this.currentBlockType = block.type;
      }
    } catch (error) {
      console.error(`Error loading block component for type ${block.type}:`, error);
    }
  }
}
