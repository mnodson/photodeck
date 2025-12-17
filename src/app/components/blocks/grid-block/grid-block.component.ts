import { Component, input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ContentBlock, GridBlockConfig, GridChildBlock, isGridBlock } from '../../../models/page-layout.model';
import { BlockRendererComponent } from '../block-renderer.component';

/**
 * Grid block component
 * Renders a configurable CSS Grid layout containing child blocks
 */
@Component({
  selector: 'app-grid-block',
  imports: [CommonModule, BlockRendererComponent],
  templateUrl: './grid-block.component.html',
  styleUrls: ['./grid-block.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class GridBlockComponent {
  block = input.required<ContentBlock>();

  get config(): GridBlockConfig {
    const blockConfig = this.block().config;
    if (!isGridBlock(blockConfig)) {
      throw new Error('Invalid block configuration for GridBlockComponent');
    }
    return blockConfig;
  }

  get gridStyles(): { [key: string]: string } {
    const styles: { [key: string]: string } = {
      display: 'grid',
      'grid-template-columns': `repeat(${this.config.columns}, 1fr)`
    };

    if (this.config.rows) {
      styles['grid-template-rows'] = `repeat(${this.config.rows}, auto)`;
    }

    styles['column-gap'] = this.getGapValue(this.config.columnGap);
    styles['row-gap'] = this.getGapValue(this.config.rowGap);

    if (this.config.alignItems) {
      styles['align-items'] = this.config.alignItems;
    }

    if (this.config.justifyItems) {
      styles['justify-items'] = this.config.justifyItems;
    }

    return styles;
  }

  getChildStyles(child: GridChildBlock): { [key: string]: string } {
    const styles: { [key: string]: string } = {};

    // Handle column placement
    if (child.gridColumnStart !== undefined && child.gridColumnEnd !== undefined) {
      // Explicit start and end
      styles['grid-column'] = `${child.gridColumnStart} / ${child.gridColumnEnd}`;
    } else if (child.gridColumnStart !== undefined && child.columnSpan && child.columnSpan > 1) {
      // Start position with span
      styles['grid-column'] = `${child.gridColumnStart} / span ${child.columnSpan}`;
    } else if (child.gridColumnStart !== undefined) {
      // Just start position
      styles['grid-column-start'] = child.gridColumnStart.toString();
    } else if (child.columnSpan && child.columnSpan > 1) {
      // Just span (auto placement)
      styles['grid-column'] = `span ${child.columnSpan}`;
    }

    // Handle row placement
    if (child.gridRowStart !== undefined && child.gridRowEnd !== undefined) {
      // Explicit start and end
      styles['grid-row'] = `${child.gridRowStart} / ${child.gridRowEnd}`;
    } else if (child.gridRowStart !== undefined && child.rowSpan && child.rowSpan > 1) {
      // Start position with span
      styles['grid-row'] = `${child.gridRowStart} / span ${child.rowSpan}`;
    } else if (child.gridRowStart !== undefined) {
      // Just start position
      styles['grid-row-start'] = child.gridRowStart.toString();
    } else if (child.rowSpan && child.rowSpan > 1) {
      // Just span (auto placement)
      styles['grid-row'] = `span ${child.rowSpan}`;
    }

    return styles;
  }

  isAllowedChildBlock(child: GridChildBlock): boolean {
    // Prevent nested grid blocks
    return child.block.type !== 'grid';
  }

  private getGapValue(gap?: 'none' | 'small' | 'medium' | 'large'): string {
    switch (gap) {
      case 'none':
        return '0';
      case 'small':
        return '0.5rem';
      case 'large':
        return '2rem';
      case 'medium':
      default:
        return '1rem';
    }
  }
}
