import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-admin-subnav',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <nav class="admin-subnav">
      <div class="admin-subnav-container">
        <a routerLink="/analytics-dashboard" routerLinkActive="active" class="subnav-item">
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
        <a routerLink="/promotion-admin" routerLinkActive="active" class="subnav-item">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path>
            <line x1="7" y1="7" x2="7.01" y2="7"></line>
          </svg>
          <span>Promotions</span>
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
        <a routerLink="/asset-library" routerLinkActive="active" class="subnav-item">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
            <circle cx="8.5" cy="8.5" r="1.5"></circle>
            <polyline points="21 15 16 10 5 21"></polyline>
          </svg>
          <span>Assets</span>
        </a>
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
      gap: 0.5rem;
      padding: 0.75rem;
      background: rgba(26, 15, 46, 0.95);
      backdrop-filter: blur(20px);
      border: 1px solid rgba(192, 132, 252, 0.3);
      border-radius: 16px;
      box-shadow:
        0 8px 32px rgba(0, 0, 0, 0.4),
        0 2px 8px rgba(192, 132, 252, 0.2),
        inset 0 1px 0 rgba(255, 255, 255, 0.1);
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;

      /* Hide scrollbar but keep functionality */
      scrollbar-width: none;
      -ms-overflow-style: none;
      &::-webkit-scrollbar {
        display: none;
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

      .subnav-item {
        padding: 0.75rem;
        min-width: 44px;
        justify-content: center;

        span {
          display: none;
        }

        svg {
          width: 20px;
          height: 20px;
        }
      }
    }
  `]
})
export class AdminSubnavComponent {
  private router = inject(Router);
}
