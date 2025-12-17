import { Component, input, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ContentBlock, SpacerBlockConfig } from '../../../models/page-layout.model';

@Component({
  selector: 'app-spacer-block',
  imports: [CommonModule],
  template: `
    <div class="spacer-block" [style.height.rem]="heightInRem()"></div>
  `,
  styles: [`
    .spacer-block {
      width: 100%;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SpacerBlockComponent {
  block = input.required<ContentBlock>();

  config = () => this.block().config as SpacerBlockConfig;

  heightInRem = computed(() => {
    const config = this.config();

    if (config.customHeight) {
      return config.customHeight / 16; // Convert pixels to rem
    }

    const heightMap = {
      'small': 2,    // 2rem = 32px
      'medium': 4,   // 4rem = 64px
      'large': 6,    // 6rem = 96px
      'xlarge': 8    // 8rem = 128px
    };

    return heightMap[config.height];
  });
}
