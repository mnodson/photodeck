import { Component, input, signal, inject, effect, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ContentBlock, PricingCardBlockConfig } from '../../../models/page-layout.model';
import { PromotionService } from '../../../services/promotion.service';
import { PackageWithPromotion } from '../../../models/promotion.model';

@Component({
  selector: 'app-pricing-card-block',
  imports: [CommonModule],
  template: `
    <div class="package-card"
         [class.expanded]="expanded()"
         [class.highlighted]="config().isHighlighted"
         [class.style-highlighted]="config().cardStyle === 'highlighted'"
         [class.style-minimal]="config().cardStyle === 'minimal'">
      @if (config().badge) {
        <div class="card-badge">{{ config().badge }}</div>
      }
      <div class="package-content">
        <!-- Mobile-only collapsible summary -->
        <div class="package-summary mobile-only" (click)="toggleExpanded()">
          <div class="summary-main">
            @if (config().category) {
              <div class="package-category">{{ config().category }}</div>
            }
            <h3 class="package-name">{{ config().packageName }}</h3>
            <div class="package-pricing">
              @if (pricingInfo().hasPromotion) {
                <div class="promotional-price">
                  {{ config().currency || '$' }}{{ pricingInfo().promotionalPrice }}
                </div>
                <div class="original-price-small">
                  {{ config().currency || '$' }}{{ pricingInfo().originalPrice }}
                </div>
              } @else {
                <div class="package-price">{{ config().currency || '$' }}{{ config().price }}</div>
              }
            </div>
            @if (config().duration) {
              <div class="package-duration">{{ config().duration }}</div>
            }
          </div>
          <button type="button" class="expand-btn" [class.rotated]="expanded()">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </button>
        </div>

        <!-- Desktop full card -->
        <div class="desktop-card">
          @if (config().category) {
            <div class="package-category">{{ config().category }}</div>
          }

          <h3 class="package-name">{{ config().packageName }}</h3>

          <div class="package-pricing">
            @if (pricingInfo().hasPromotion) {
              <div class="price-with-discount">
                <div class="promotional-price">
                  <span class="currency">{{ config().currency || '$' }}</span>
                  <span class="amount">{{ pricingInfo().promotionalPrice }}</span>
                </div>
                <div class="original-price">
                  <span class="currency">{{ config().currency || '$' }}</span>
                  <span class="amount">{{ pricingInfo().originalPrice }}</span>
                </div>
                <div class="discount-badge">
                  Save {{ pricingInfo().discountPercentage }}%
                </div>
              </div>
            } @else {
              <div class="package-price">
                <span class="currency">{{ config().currency || '$' }}</span>
                <span class="amount">{{ config().price }}</span>
              </div>
            }
          </div>

          @if (config().duration) {
            <div class="package-duration">{{ config().duration }}</div>
          }

          @if (config().description) {
            <p class="package-description">{{ config().description }}</p>
          }

          @if (config().features.length > 0) {
            <ul class="package-features">
              @for (feature of getSortedFeatures(); track feature.id) {
                <li>{{ feature.text }}</li>
              }
            </ul>
          }

          <a [href]="config().buttonUrl" class="package-btn">
            {{ config().buttonText }}
          </a>
        </div>

        <!-- Mobile collapsible details -->
        <div class="package-details mobile-only" [class.visible]="expanded()">
          @if (config().description) {
            <p class="package-description">{{ config().description }}</p>
          }

          @if (config().features.length > 0) {
            <ul class="package-features">
              @for (feature of getSortedFeatures(); track feature.id) {
                <li>{{ feature.text }}</li>
              }
            </ul>
          }

          <a [href]="config().buttonUrl" class="package-btn">
            {{ config().buttonText }}
          </a>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .package-card {
      background: color-mix(in srgb, var(--surface-color, #1e1428) 30%, transparent);
      border: 1px solid color-mix(in srgb, var(--primary-color, #c084fc) 20%, transparent);
      border-radius: var(--page-border-radius, 16px);
      overflow: hidden;
      transition: all 0.3s ease;
      position: relative;
      display: flex;
      flex-direction: column;

      &:hover {
        transform: translateY(-8px);
        border-color: color-mix(in srgb, var(--primary-color, #c084fc) 40%, transparent);
        box-shadow: 0 12px 40px color-mix(in srgb, var(--primary-color, #c084fc) 10%, transparent);
      }

      /* Highlighted card (isHighlighted: true) */
      &.highlighted {
        border-color: color-mix(in srgb, var(--primary-color, #c084fc) 50%, transparent);
        background: color-mix(in srgb, var(--primary-color, #c084fc) 10%, transparent);
        box-shadow: 0 8px 32px color-mix(in srgb, var(--primary-color, #c084fc) 20%, transparent);
        transform: scale(1.02);

        &:hover {
          transform: scale(1.02) translateY(-8px);
          box-shadow: 0 16px 48px color-mix(in srgb, var(--primary-color, #c084fc) 30%, transparent);
        }
      }

      /* Card style: highlighted */
      &.style-highlighted {
        border: 2px solid var(--primary-color, #c084fc);
        background: linear-gradient(135deg, color-mix(in srgb, var(--primary-color, #c084fc) 15%, transparent), color-mix(in srgb, var(--primary-color, #c084fc) 10%, transparent));

        .package-name {
          color: var(--primary-color, #c084fc);
        }
      }

      /* Card style: minimal */
      &.style-minimal {
        background: transparent;
        border: 1px solid color-mix(in srgb, var(--primary-color, #c084fc) 15%, transparent);
        box-shadow: none;

        &:hover {
          background: color-mix(in srgb, var(--surface-color, #1e1428) 20%, transparent);
          transform: translateY(-4px);
          box-shadow: none;
        }

        .package-btn {
          background: transparent;
          border: 2px solid var(--primary-color, #c084fc);
          color: var(--primary-color, #c084fc);

          &:hover {
            background: color-mix(in srgb, var(--primary-color, #c084fc) 10%, transparent);
          }
        }
      }
    }

    /* Badge styling */
    .card-badge {
      position: absolute;
      top: 1rem;
      right: 1rem;
      background: linear-gradient(135deg, var(--primary-color, #c084fc), var(--accent-color, #8b5cf6));
      color: white;
      padding: 0.35rem 0.85rem;
      border-radius: 20px;
      font-size: 0.75rem;
      font-weight: 600;
      letter-spacing: 0.5px;
      text-transform: uppercase;
      z-index: 1;
      box-shadow: 0 4px 12px color-mix(in srgb, var(--primary-color, #c084fc) 30%, transparent);
    }

    .package-content {
      padding: 2rem;
      display: flex;
      flex-direction: column;
      flex: 1;
    }

    /* Desktop: Hide mobile elements, show full card */
    .mobile-only {
      display: none;
    }

    .desktop-card {
      display: flex;
      flex-direction: column;
      flex: 1;
    }

    /* Shared styles */
    .package-category {
      color: var(--primary-color, #c084fc);
      font-size: 0.9rem;
      font-weight: 500;
      letter-spacing: 1px;
      text-transform: uppercase;
      margin-bottom: 0.5rem;
    }

    .package-name {
      color: var(--page-heading-color, #e6d7ff);
      font-size: 1.8rem;
      font-weight: 300;
      margin: 0 0 1rem 0;
    }

    .package-pricing {
      margin-bottom: 0.5rem;
    }

    .package-price {
      color: var(--page-heading-color, #e6d7ff);
      font-size: 2.2rem;
      font-weight: 400;
    }

    .price-with-discount {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;

      .discount-badge {
        display: inline-block;
        align-self: flex-start;
        background: linear-gradient(135deg, var(--discount-color, #ff4757), color-mix(in srgb, var(--discount-color, #ff4757) 80%, #000));
        color: white;
        padding: 0.25rem 0.75rem;
        border-radius: 6px;
        font-size: 0.85rem;
        font-weight: 600;
        letter-spacing: 0.5px;
        text-transform: uppercase;
        box-shadow: 0 2px 8px color-mix(in srgb, var(--discount-color, #ff4757) 30%, transparent);
        animation: promoPulse 2s ease-in-out infinite;
      }

      .promotional-price {
        display: flex;
        align-items: center;
        gap: 0.75rem;

        .currency {
          font-size: 1.5rem;
          font-weight: 300;
        }

        .amount {
          color: var(--primary-color, #c084fc);
          font-size: 2.2rem;
          font-weight: 500;
          text-shadow: 0 0 20px color-mix(in srgb, var(--primary-color, #c084fc) 30%, transparent);
        }
      }

      .original-price {
        display: flex;
        align-items: center;
        gap: 0.25rem;

        .currency,
        .amount {
          color: var(--page-text-color, #b8a9d1);
          font-size: 1.5rem;
          font-weight: 300;
          text-decoration: line-through;
          opacity: 0.7;
        }
      }
    }

    .package-duration {
      color: var(--page-text-color, #b8a9d1);
      font-size: 1rem;
      margin-bottom: 1.5rem;
    }

    .desktop-card .package-details {
      display: flex;
      flex-direction: column;
      flex: 1;
    }

    .package-description {
      color: var(--page-text-color, #b8a9d1);
      line-height: 1.6;
      margin-bottom: 2rem;
      font-weight: 300;
    }

    .package-features {
      list-style: none;
      padding: 0;
      margin: 0 0 2rem 0;

      li {
        color: var(--page-text-color, #b8a9d1);
        padding: 0.5rem 0;
        position: relative;
        padding-left: 1.5rem;
        font-weight: 300;

        &::before {
          content: '✓';
          position: absolute;
          left: 0;
          color: var(--primary-color, #c084fc);
          font-weight: bold;
        }
      }
    }

    .package-btn {
      width: 100%;
      padding: 1rem;
      background: linear-gradient(135deg, var(--primary-color, #c084fc), var(--accent-color, #8b5cf6));
      color: white;
      border: none;
      border-radius: var(--page-border-radius, 8px);
      font-size: 1rem;
      font-weight: 500;
      letter-spacing: 1px;
      cursor: pointer;
      transition: all 0.3s ease;
      margin-top: auto;
      text-decoration: none;
      display: block;
      text-align: center;

      &:hover {
        transform: translateY(-2px);
        box-shadow: 0 8px 25px color-mix(in srgb, var(--primary-color, #c084fc) 30%, transparent);
      }
    }

    @keyframes promoPulse {
      0%, 100% {
        transform: scale(1);
        box-shadow: 0 2px 8px color-mix(in srgb, var(--discount-color, #ff4757) 30%, transparent);
      }
      50% {
        transform: scale(1.05);
        box-shadow: 0 4px 12px color-mix(in srgb, var(--discount-color, #ff4757) 50%, transparent);
      }
    }

    @keyframes pulseHint {
      0%, 100% {
        opacity: 0.6;
      }
      50% {
        opacity: 1;
      }
    }

    @keyframes bounceHint {
      0%, 100% {
        transform: translateY(0);
      }
      50% {
        transform: translateY(-4px);
      }
    }

    /* Mobile: Hide desktop card, show collapsible */
    @media (max-width: 768px) {
      .package-card {
        &:hover {
          transform: none;
        }

        &.expanded {
          .package-content {
            .package-summary {
              border-bottom-color: transparent;

              &::after {
                content: 'Tap to collapse';
                animation: none;
                opacity: 0.8;
              }

              .expand-btn {
                animation: none;

                svg {
                  transform: rotate(180deg);
                }
              }
            }

            .package-details {
              max-height: 1000px;
              opacity: 1;
              margin-top: 1.5rem;
            }
          }
        }
      }

      .package-content {
        padding: 1.5rem;
      }

      .desktop-card {
        display: none;
      }

      .mobile-only {
        display: block;
      }

      .package-summary {
        cursor: pointer;
        margin-bottom: 0;
        position: relative;
        padding-bottom: 1rem;
        border-bottom: 1px dashed color-mix(in srgb, var(--primary-color, #c084fc) 30%, transparent);
        transition: all 0.2s ease;
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 1rem;

        &:active {
          opacity: 0.7;
          transform: scale(0.98);
        }

        &::after {
          content: 'Tap to expand';
          position: absolute;
          bottom: 0;
          left: 0;
          font-size: 0.75rem;
          color: color-mix(in srgb, var(--primary-color, #c084fc) 60%, transparent);
          font-weight: 400;
          letter-spacing: 0.5px;
          animation: pulseHint 2s ease-in-out infinite;
        }
      }

      .summary-main {
        flex: 1;
      }

      .summary-main .package-category {
        margin-bottom: 0.5rem;
      }

      .summary-main .package-name {
        font-size: 1.4rem;
        margin-bottom: 0.5rem;
      }

      .summary-main .package-pricing {
        margin-bottom: 0.5rem;

        .package-price {
          font-size: 1.8rem;
        }

        .price-with-discount {
          .discount-badge {
            font-size: 0.75rem;
            padding: 0.2rem 0.6rem;
          }

          .promotional-price {
            gap: 0.5rem;

            .currency {
              font-size: 1.2rem;
            }

            .amount {
              font-size: 1.8rem;
            }
          }

          .original-price {
            .currency,
            .amount {
              font-size: 1.2rem;
            }
          }
        }
      }

      .summary-main .package-duration {
        margin-bottom: 0;
      }

      .expand-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        background: color-mix(in srgb, var(--primary-color, #c084fc) 15%, transparent);
        border: 2px solid color-mix(in srgb, var(--primary-color, #c084fc) 30%, transparent);
        color: var(--primary-color, #c084fc);
        width: 44px;
        height: 44px;
        min-width: 44px;
        border-radius: 12px;
        cursor: pointer;
        transition: all 0.3s ease;
        padding: 0.5rem;
        animation: bounceHint 2s ease-in-out infinite;

        &:hover {
          background: color-mix(in srgb, var(--primary-color, #c084fc) 25%, transparent);
          border-color: color-mix(in srgb, var(--primary-color, #c084fc) 50%, transparent);
        }

        svg {
          transition: transform 0.3s ease;
          width: 24px;
          height: 24px;
        }
      }

      .package-details {
        max-height: 0;
        overflow: hidden;
        opacity: 0;
        transition: max-height 0.4s ease, opacity 0.3s ease, margin-top 0.3s ease;
        margin-top: 0;

        .package-description {
          margin-bottom: 1.5rem;
        }

        .package-features {
          margin-bottom: 1.5rem;
        }
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PricingCardBlockComponent {
  block = input.required<ContentBlock>();
  private promotionService = inject(PromotionService);

  config = () => this.block().config as PricingCardBlockConfig;
  expanded = signal(false);
  pricingInfo = signal<PackageWithPromotion>({
    originalPrice: 0,
    hasPromotion: false
  });

  constructor() {
    // Subscribe to active promotions and calculate pricing
    this.promotionService.getActivePromotions().subscribe(activePromotions => {
      const cfg = this.config();
      const originalPrice = parseFloat(cfg.price) || 0;

      if (cfg.packageId) {
        const pricing = this.promotionService.calculatePromotionalPrice(
          cfg.packageId,
          originalPrice,
          activePromotions
        );
        this.pricingInfo.set(pricing);
      } else {
        this.pricingInfo.set({
          originalPrice,
          hasPromotion: false
        });
      }
    });
  }

  toggleExpanded() {
    this.expanded.update(value => !value);
  }

  getSortedFeatures() {
    return [...this.config().features].sort((a, b) => a.order - b.order);
  }
}
