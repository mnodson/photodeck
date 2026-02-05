import { Component, input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ContentBlock, QuoteBlockConfig } from '../../../models/page-layout.model';

@Component({
  selector: 'app-quote-block',
  imports: [CommonModule],
  template: `
    <div class="quote-block" [ngClass]="['style-' + config().quoteStyle, 'align-' + config().alignment]">
      <div class="quote-content">
        <svg class="quote-icon" xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="currentColor">
          <path d="M6 17h3l2-4V7H5v6h3zm8 0h3l2-4V7h-6v6h3z"/>
        </svg>

        <blockquote class="quote-text">
          {{ config().quote }}
        </blockquote>

        @if (config().author || config().authorTitle) {
          <div class="quote-author">
            @if (config().authorImageUrl) {
              <img
                [src]="config().authorImageUrl"
                [alt]="config().author || 'Author'"
                class="author-image">
            }
            <div class="author-info">
              @if (config().author) {
                <div class="author-name">{{ config().author }}</div>
              }
              @if (config().authorTitle) {
                <div class="author-title">{{ config().authorTitle }}</div>
              }
            </div>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .quote-block {
      width: 100%;
      padding: 3rem 2rem;
    }

    .quote-content {
      max-width: 800px;
      margin: 0 auto;
    }

    .quote-icon {
      color: var(--primary-color, var(--primary-purple));
      opacity: 0.3;
      margin-bottom: 1rem;
    }

    .quote-text {
      font-size: 1.5rem;
      font-weight: 300;
      line-height: 1.6;
      color: var(--page-heading-color, var(--light-purple));
      margin: 0 0 1.5rem 0;
      font-style: italic;
    }

    .quote-author {
      display: flex;
      align-items: center;
      gap: 1rem;
      margin-top: 2rem;
    }

    .author-image {
      width: 60px;
      height: 60px;
      border-radius: 50%;
      object-fit: cover;
      border: 2px solid color-mix(in srgb, var(--primary-color, #c084fc) 30%, transparent);
    }

    .author-info {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }

    .author-name {
      font-size: 1.1rem;
      font-weight: 500;
      color: var(--page-heading-color, var(--light-purple));
    }

    .author-title {
      font-size: 0.95rem;
      color: var(--page-text-color, var(--text-muted));
    }

    // Alignment styles
    .align-left {
      text-align: left;

      .quote-icon {
        margin-right: auto;
      }

      .quote-author {
        justify-content: flex-start;
      }
    }

    .align-center {
      text-align: center;

      .quote-icon {
        margin-left: auto;
        margin-right: auto;
      }

      .quote-author {
        justify-content: center;
      }
    }

    .align-right {
      text-align: right;

      .quote-icon {
        margin-left: auto;
      }

      .quote-author {
        justify-content: flex-end;
      }
    }

    // Style variants
    .style-bordered .quote-content {
      border-left: 4px solid var(--primary-color, var(--primary-purple));
      padding-left: 2rem;
    }

    .style-highlighted .quote-content {
      background: color-mix(in srgb, var(--primary-color, #c084fc) 5%, transparent);
      border: 1px solid color-mix(in srgb, var(--primary-color, #c084fc) 20%, transparent);
      border-radius: var(--page-border-radius, 12px);
      padding: 2rem;
    }

    @media (max-width: 768px) {
      .quote-block {
        padding: 2rem 1rem;
      }

      .quote-text {
        font-size: 1.2rem;
      }

      .author-image {
        width: 50px;
        height: 50px;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class QuoteBlockComponent {
  block = input.required<ContentBlock>();

  config = () => this.block().config as QuoteBlockConfig;
}
