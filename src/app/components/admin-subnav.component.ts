import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-admin-subnav',
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <nav class="admin-subnav">
      <div class="admin-subnav-container">
        <!-- Main Navigation Items -->
        <div class="subnav-main">
          <a routerLink="/analytics"
             routerLinkActive="active"
             class="subnav-item">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="12" y1="20" x2="12" y2="10"></line>
              <line x1="18" y1="20" x2="18" y2="4"></line>
              <line x1="6" y1="20" x2="6" y2="16"></line>
            </svg>
            <span>Analytics</span>
          </a>
          <a routerLink="/gallery-admin" routerLinkActive="active" class="subnav-item">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
              <polyline points="9 22 9 12 15 12 15 22"></polyline>
            </svg>
            <span>Galleries</span>
          </a>
          <a routerLink="/portfolio-admin" routerLinkActive="active" class="subnav-item">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
              <circle cx="8.5" cy="8.5" r="1.5"></circle>
              <polyline points="21 15 16 10 5 21"></polyline>
            </svg>
            <span>Portfolio</span>
          </a>
          <a routerLink="/message-center" routerLinkActive="active" class="subnav-item">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
              <polyline points="22,6 12,13 2,6"></polyline>
            </svg>
            <span>Messages</span>
          </a>
          <a routerLink="/page-management" routerLinkActive="active" class="subnav-item">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
              <line x1="16" y1="13" x2="8" y2="13"></line>
              <line x1="16" y1="17" x2="8" y2="17"></line>
              <polyline points="10 9 9 9 8 9"></polyline>
            </svg>
            <span>Pages</span>
          </a>
        </div>

        <!-- Premium Section Divider -->
        <div class="subnav-divider"></div>

        <!-- Premium Tier Features -->
        <div class="subnav-tier tier-premium">
          <span class="tier-badge premium">Premium</span>
          <a routerLink="/analytics-pro"
             routerLinkActive="active"
             class="subnav-item tier-premium-item">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21.21 15.89A10 10 0 1 1 8 2.83"></path>
              <path d="M22 12A10 10 0 0 0 12 2v10z"></path>
            </svg>
            <span>Analytics Pro</span>
          </a>
          <a routerLink="/promotion-admin"
             routerLinkActive="active"
             class="subnav-item tier-premium-item">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path>
              <line x1="7" y1="7" x2="7.01" y2="7"></line>
            </svg>
            <span>Promotions</span>
          </a>
        </div>

        <!-- Enterprise Section Divider -->
        <div class="subnav-divider"></div>

        <!-- Enterprise Tier Features -->
        <div class="subnav-tier tier-enterprise">
          <span class="tier-badge enterprise">Enterprise</span>
          <a routerLink="/instagram-admin" routerLinkActive="active" class="subnav-item tier-enterprise-item">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
              <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
            </svg>
            <span>Instagram</span>
          </a>
        </div>
      </div>
    </nav>
  `,
  styles: [`
    .admin-subnav {
      position: fixed;
      top: 90px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 900;
      animation: slideDown 0.4s ease;
    }

    @keyframes slideDown {
      from {
        opacity: 0;
        transform: translateX(-50%) translateY(-20px);
      }
      to {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }
    }

    .admin-subnav-container {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.75rem;
      background: rgba(26, 15, 46, 0.98);
      border: 1px solid rgba(192, 132, 252, 0.3);
      border-radius: 16px;
      box-shadow:
        0 8px 32px rgba(0, 0, 0, 0.4),
        0 2px 8px rgba(192, 132, 252, 0.2);
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;

      /* Hide scrollbar but keep functionality */
      scrollbar-width: none;
      -ms-overflow-style: none;
      &::-webkit-scrollbar {
        display: none;
      }
    }

    .subnav-main {
      display: flex;
      gap: 0.5rem;
    }

    .subnav-divider {
      width: 1px;
      height: 32px;
      background: linear-gradient(180deg, transparent, rgba(192, 132, 252, 0.4), transparent);
      margin: 0 0.5rem;
      flex-shrink: 0;
    }

    .subnav-tier {
      display: flex;
      gap: 0.5rem;
      position: relative;

      > .tier-badge {
        position: absolute;
        top: -8px;
        left: 50%;
        transform: translateX(-50%);
        font-size: 0.6rem;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        padding: 2px 6px;
        border-radius: 4px;
        white-space: nowrap;
        z-index: 1;
      }
    }

    .subnav-item {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.75rem 1.25rem;
      color: #b8a9d1;
      text-decoration: none;
      font-size: 0.9rem;
      font-weight: 500;
      white-space: nowrap;
      transition: all 0.3s ease;
      border-radius: 12px;
      position: relative;
      background: transparent;
      cursor: pointer;

      svg {
        flex-shrink: 0;
        transition: transform 0.3s ease;
      }

      &:hover {
        color: #e6d7ff;
        background: rgba(192, 132, 252, 0.15);
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(192, 132, 252, 0.2);

        svg {
          transform: scale(1.1);
        }
      }

      &.active {
        color: #c084fc;
        background: rgba(192, 132, 252, 0.2);
        box-shadow:
          0 0 20px rgba(192, 132, 252, 0.3),
          inset 0 1px 0 rgba(255, 255, 255, 0.1);

        &::before {
          content: '';
          position: absolute;
          bottom: 0;
          left: 50%;
          transform: translateX(-50%);
          width: 60%;
          height: 2px;
          background: linear-gradient(90deg, transparent, #c084fc, transparent);
          border-radius: 2px;
        }

        svg {
          filter: drop-shadow(0 0 8px rgba(192, 132, 252, 0.6));
        }
      }
    }

    /* Premium Tier Item Styling */
    .tier-premium-item {
      background: linear-gradient(135deg, rgba(168, 85, 247, 0.1), rgba(139, 92, 246, 0.05));
      border: 1px solid rgba(168, 85, 247, 0.3);
      color: #a855f7;

      svg {
        color: #a855f7;
      }

      &:hover {
        background: linear-gradient(135deg, rgba(168, 85, 247, 0.2), rgba(139, 92, 246, 0.1));
        border-color: rgba(168, 85, 247, 0.5);
        color: #c084fc;
        box-shadow: 0 4px 16px rgba(168, 85, 247, 0.25);

        svg {
          color: #c084fc;
        }
      }

      &.active {
        background: linear-gradient(135deg, rgba(168, 85, 247, 0.25), rgba(139, 92, 246, 0.15));
        border-color: #a855f7;
        color: #c084fc;
        box-shadow:
          0 0 20px rgba(168, 85, 247, 0.3),
          inset 0 1px 0 rgba(255, 255, 255, 0.1);

        &::before {
          background: linear-gradient(90deg, transparent, #a855f7, transparent);
        }

        svg {
          filter: drop-shadow(0 0 8px rgba(168, 85, 247, 0.6));
          color: #c084fc;
        }
      }
    }

    /* Enterprise Tier Item Styling */
    .tier-enterprise-item {
      background: linear-gradient(135deg, rgba(251, 191, 36, 0.1), rgba(245, 158, 11, 0.05));
      border: 1px solid rgba(251, 191, 36, 0.3);
      color: #fbbf24;

      svg {
        color: #fbbf24;
      }

      &:hover {
        background: linear-gradient(135deg, rgba(251, 191, 36, 0.2), rgba(245, 158, 11, 0.1));
        border-color: rgba(251, 191, 36, 0.5);
        color: #fcd34d;
        box-shadow: 0 4px 16px rgba(251, 191, 36, 0.25);

        svg {
          color: #fcd34d;
        }
      }

      &.active {
        background: linear-gradient(135deg, rgba(251, 191, 36, 0.25), rgba(245, 158, 11, 0.15));
        border-color: #fbbf24;
        color: #fcd34d;
        box-shadow:
          0 0 20px rgba(251, 191, 36, 0.3),
          inset 0 1px 0 rgba(255, 255, 255, 0.1);

        &::before {
          background: linear-gradient(90deg, transparent, #fbbf24, transparent);
        }

        svg {
          filter: drop-shadow(0 0 8px rgba(251, 191, 36, 0.6));
          color: #fcd34d;
        }
      }
    }

    .tier-badge {
      &.premium {
        background: linear-gradient(135deg, #a855f7, #7c3aed);
        color: #fff;
        box-shadow: 0 2px 8px rgba(168, 85, 247, 0.4);
      }

      &.enterprise {
        background: linear-gradient(135deg, #fbbf24, #f59e0b);
        color: #1a0f2e;
        box-shadow: 0 2px 8px rgba(251, 191, 36, 0.4);
      }
    }

    @media (max-width: 968px) {
      .admin-subnav {
        top: 80px;
        left: 2rem;
        right: 2rem;
        transform: none;
      }

      .admin-subnav-container {
        padding: 0.5rem;
        gap: 0.25rem;
        justify-content: flex-start;
      }

      .subnav-main, .subnav-tier {
        gap: 0.25rem;
      }

      .subnav-item {
        padding: 0.75rem 1rem;
        font-size: 0.875rem;
        flex: 0 0 auto;
      }
    }

    @media (max-width: 768px) {
      .admin-subnav {
        top: 75px;
        left: 1rem;
        right: 1rem;
      }

      .admin-subnav-container {
        padding: 0.5rem;
        gap: 0.25rem;
      }

      .subnav-divider {
        height: 28px;
        margin: 0 0.25rem;
      }

      .subnav-item {
        padding: 0.75rem;
        min-width: 44px;
        justify-content: center;

        span:not(.tier-badge) {
          display: none;
        }

        svg {
          width: 20px;
          height: 20px;
        }
      }

      .subnav-tier > .tier-badge {
        top: -6px;
        font-size: 0.5rem;
        padding: 1px 4px;
      }
    }
  `]
})
export class AdminSubnavComponent {
  // Component now uses routerLinkActive for active state detection
  // No custom logic needed since analytics and analytics-pro are separate routes
}
