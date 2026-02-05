import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

@Component({
  selector: 'app-upgrade-prompt',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  template: `
    <div class="upgrade-prompt">
      <div class="upgrade-content">
        <div class="upgrade-icon">
          <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
          </svg>
        </div>

        <h3 class="upgrade-title">{{ title() }}</h3>
        <p class="upgrade-description">{{ description() }}</p>

        <ul class="feature-list">
          @for (feature of features(); track feature) {
            <li>
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
              {{ feature }}
            </li>
          }
        </ul>

        <button class="upgrade-btn" (click)="onUpgradeClick()">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
          </svg>
          Upgrade to Premium
        </button>

        <p class="upgrade-note">
          Or <a href="https://photodeck.us/pricing" target="_blank" rel="noopener">view all plans</a>
        </p>
      </div>
    </div>
  `,
  styles: [`
    .upgrade-prompt {
      background: linear-gradient(135deg, rgba(168, 85, 247, 0.1), rgba(124, 58, 237, 0.05));
      border: 1px solid rgba(168, 85, 247, 0.3);
      border-radius: 20px;
      padding: 3rem 2rem;
      text-align: center;
      max-width: 500px;
      margin: 2rem auto;
    }

    .upgrade-content {
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    .upgrade-icon {
      width: 80px;
      height: 80px;
      border-radius: 50%;
      background: rgba(168, 85, 247, 0.1);
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 1.5rem;

      svg {
        color: #a855f7;
      }
    }

    .upgrade-title {
      font-size: 1.5rem;
      color: #e6d7ff;
      margin: 0 0 0.75rem 0;
      font-weight: 500;
    }

    .upgrade-description {
      font-size: 1rem;
      color: #b8a9d1;
      margin: 0 0 1.5rem 0;
      line-height: 1.6;
    }

    .feature-list {
      list-style: none;
      padding: 0;
      margin: 0 0 2rem 0;
      text-align: left;

      li {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        padding: 0.5rem 0;
        color: #e6d7ff;
        font-size: 0.95rem;

        svg {
          color: #10b981;
          flex-shrink: 0;
        }
      }
    }

    .upgrade-btn {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 1rem 2rem;
      background: linear-gradient(135deg, #a855f7, #7c3aed);
      color: white;
      border: none;
      border-radius: 12px;
      font-size: 1rem;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.3s ease;
      box-shadow: 0 4px 15px rgba(168, 85, 247, 0.4);

      &:hover {
        transform: translateY(-2px);
        box-shadow: 0 8px 25px rgba(168, 85, 247, 0.5);
      }

      &:active {
        transform: translateY(0);
      }

      svg {
        animation: pulse 2s ease-in-out infinite;
      }
    }

    @keyframes pulse {
      0%, 100% {
        opacity: 1;
      }
      50% {
        opacity: 0.7;
      }
    }

    .upgrade-note {
      margin-top: 1rem;
      font-size: 0.85rem;
      color: #8b7aa8;

      a {
        color: #c084fc;
        text-decoration: none;

        &:hover {
          text-decoration: underline;
        }
      }
    }
  `]
})
export class UpgradePromptComponent {
  title = input<string>('Unlock Analytics Pro');
  description = input<string>('Get deeper insights into your business with advanced analytics features.');
  features = input<string[]>([
    'Peak times heatmap',
    'Response time tracking',
    'Gallery engagement metrics',
    'Conversion funnel analysis',
    'Promotion performance',
    'Visitor demographics'
  ]);

  upgrade = output<void>();

  constructor(private router: Router) {}

  onUpgradeClick(): void {
    this.upgrade.emit();
    this.router.navigate(['/settings'], { queryParams: { tab: 'billing' } });
  }
}
