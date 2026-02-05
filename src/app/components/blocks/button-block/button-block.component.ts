import { Component, input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ContentBlock, ButtonBlockConfig } from '../../../models/page-layout.model';

@Component({
  selector: 'app-button-block',
  imports: [CommonModule, RouterLink],
  template: `
    <div class="button-block" [class]="getAlignmentClass()">
      @if (config().linkType === 'page' && config().pageRoute) {
        <a
          [routerLink]="config().pageRoute"
          class="btn"
          [class]="buttonClasses()"
          [target]="config().openInNewTab ? '_blank' : '_self'">
          @if (config().icon !== 'none' && config().iconPosition === 'left') {
            <span class="btn-icon">
              <ng-container *ngTemplateOutlet="iconTemplate"></ng-container>
            </span>
          }
          <span class="btn-text">{{ config().text }}</span>
          @if (config().icon !== 'none' && config().iconPosition === 'right') {
            <span class="btn-icon">
              <ng-container *ngTemplateOutlet="iconTemplate"></ng-container>
            </span>
          }
        </a>
      } @else if (config().linkType === 'url' && config().externalUrl) {
        <a
          [href]="config().externalUrl"
          class="btn"
          [class]="buttonClasses()"
          [target]="config().openInNewTab ? '_blank' : '_self'"
          [rel]="config().openInNewTab ? 'noopener noreferrer' : null">
          @if (config().icon !== 'none' && config().iconPosition === 'left') {
            <span class="btn-icon">
              <ng-container *ngTemplateOutlet="iconTemplate"></ng-container>
            </span>
          }
          <span class="btn-text">{{ config().text }}</span>
          @if (config().icon !== 'none' && config().iconPosition === 'right') {
            <span class="btn-icon">
              <ng-container *ngTemplateOutlet="iconTemplate"></ng-container>
            </span>
          }
        </a>
      } @else if (config().linkType === 'anchor' && config().anchorId) {
        <a
          [href]="'#' + config().anchorId"
          class="btn"
          [class]="buttonClasses()">
          @if (config().icon !== 'none' && config().iconPosition === 'left') {
            <span class="btn-icon">
              <ng-container *ngTemplateOutlet="iconTemplate"></ng-container>
            </span>
          }
          <span class="btn-text">{{ config().text }}</span>
          @if (config().icon !== 'none' && config().iconPosition === 'right') {
            <span class="btn-icon">
              <ng-container *ngTemplateOutlet="iconTemplate"></ng-container>
            </span>
          }
        </a>
      } @else {
        <!-- Fallback for unconfigured button -->
        <button
          type="button"
          class="btn"
          [class]="buttonClasses()">
          @if (config().icon !== 'none' && config().iconPosition === 'left') {
            <span class="btn-icon">
              <ng-container *ngTemplateOutlet="iconTemplate"></ng-container>
            </span>
          }
          <span class="btn-text">{{ config().text }}</span>
          @if (config().icon !== 'none' && config().iconPosition === 'right') {
            <span class="btn-icon">
              <ng-container *ngTemplateOutlet="iconTemplate"></ng-container>
            </span>
          }
        </button>
      }

      <!-- Icon Templates -->
      <ng-template #iconTemplate>
        @switch (config().icon) {
          @case ('arrow-right') {
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="5" y1="12" x2="19" y2="12"></line>
              <polyline points="12 5 19 12 12 19"></polyline>
            </svg>
          }
          @case ('external-link') {
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
              <polyline points="15 3 21 3 21 9"></polyline>
              <line x1="10" y1="14" x2="21" y2="3"></line>
            </svg>
          }
          @case ('download') {
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="7 10 12 15 17 10"></polyline>
              <line x1="12" y1="15" x2="12" y2="3"></line>
            </svg>
          }
        }
      </ng-template>
    </div>
  `,
  styles: [`
    .button-block {
      width: 100%;
      padding: 1rem 0;
      display: flex;
    }

    .align-left {
      justify-content: flex-start;
    }

    .align-center {
      justify-content: center;
    }

    .align-right {
      justify-content: flex-end;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      font-weight: 500;
      text-decoration: none;
      border: none;
      cursor: pointer;
      transition: all 0.3s ease;
      border-radius: var(--page-border-radius, 8px);
      font-family: inherit;
    }

    .btn-icon {
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .btn-icon svg {
      width: 1em;
      height: 1em;
    }

    /* Sizes */
    .btn-small {
      padding: 0.5rem 1rem;
      font-size: 0.875rem;
    }

    .btn-medium {
      padding: 0.75rem 1.5rem;
      font-size: 1rem;
    }

    .btn-large {
      padding: 1rem 2rem;
      font-size: 1.125rem;
    }

    /* Full width */
    .btn-full-width {
      width: 100%;
    }

    /* Primary variant */
    .btn-primary {
      background: linear-gradient(135deg, var(--primary-color, #c084fc), var(--accent-color, #8b5cf6));
      color: white;
      box-shadow: 0 4px 15px color-mix(in srgb, var(--primary-color, #c084fc) 30%, transparent);
    }

    .btn-primary:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 20px color-mix(in srgb, var(--primary-color, #c084fc) 40%, transparent);
    }

    /* Secondary variant */
    .btn-secondary {
      background: color-mix(in srgb, var(--primary-color, #c084fc) 20%, transparent);
      color: var(--primary-color, #c084fc);
      border: 1px solid color-mix(in srgb, var(--primary-color, #c084fc) 30%, transparent);
    }

    .btn-secondary:hover {
      background: color-mix(in srgb, var(--primary-color, #c084fc) 30%, transparent);
      border-color: color-mix(in srgb, var(--primary-color, #c084fc) 50%, transparent);
    }

    /* Outline variant */
    .btn-outline {
      background: transparent;
      color: var(--primary-color, #c084fc);
      border: 2px solid var(--primary-color, #c084fc);
    }

    .btn-outline:hover {
      background: color-mix(in srgb, var(--primary-color, #c084fc) 10%, transparent);
    }

    /* Ghost variant */
    .btn-ghost {
      background: transparent;
      color: var(--primary-color, #c084fc);
      border: none;
    }

    .btn-ghost:hover {
      background: color-mix(in srgb, var(--primary-color, #c084fc) 10%, transparent);
    }

    @media (max-width: 768px) {
      .btn-large {
        padding: 0.875rem 1.5rem;
        font-size: 1rem;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ButtonBlockComponent {
  block = input.required<ContentBlock>();

  config = () => this.block().config as ButtonBlockConfig;

  getAlignmentClass(): string {
    const cfg = this.config();
    // Only apply alignment when not full width
    if (cfg.fullWidth) {
      return '';
    }
    return `align-${cfg.buttonAlign || 'center'}`;
  }

  buttonClasses(): string {
    const cfg = this.config();
    const classes: string[] = [];

    classes.push(`btn-${cfg.variant}`);
    classes.push(`btn-${cfg.size || 'medium'}`);

    if (cfg.fullWidth) {
      classes.push('btn-full-width');
    }

    return classes.join(' ');
  }
}
