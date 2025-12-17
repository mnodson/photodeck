import { Component, input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ContentBlock, ProcessStepsBlockConfig, isProcessStepsBlock } from '../../../models/page-layout.model';

/**
 * Process Steps block component
 * Displays a series of numbered steps with titles and descriptions
 * Can be displayed vertically (stacked) or horizontally (grid wrap)
 */
@Component({
  selector: 'app-process-steps-block',
  imports: [CommonModule],
  templateUrl: './process-steps-block.component.html',
  styleUrls: ['./process-steps-block.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProcessStepsBlockComponent {
  block = input.required<ContentBlock>();

  get config(): ProcessStepsBlockConfig {
    const blockConfig = this.block().config;
    if (!isProcessStepsBlock(blockConfig)) {
      throw new Error('Invalid block configuration for ProcessStepsBlockComponent');
    }
    return blockConfig;
  }

  get styling() {
    return this.block().styling;
  }

  get layoutClass(): string {
    return `layout-${this.config.layout || 'horizontal'}`;
  }

  get sortedSteps() {
    return [...this.config.steps].sort((a, b) => a.order - b.order);
  }
}
