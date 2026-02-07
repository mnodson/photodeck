import { Component, computed, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MaintenanceService } from '../../services/maintenance.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-maintenance-banner',
  imports: [CommonModule],
  template: `
    @if (shouldShow()) {
      <div class="maintenance-banner">
        <span class="material-icons">construction</span>
        <span class="banner-text">Site is in maintenance mode - Only visible to you</span>
        <button class="manage-btn" (click)="goToSettings()">
          <span class="material-icons">settings</span>
          Manage
        </button>
      </div>
    }
  `,
  styles: [`
    .maintenance-banner {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      z-index: 10000;
      background: linear-gradient(135deg, #f59e0b, #d97706);
      color: white;
      padding: 0.75rem 1rem;
      display: flex;
      align-items: center;
      gap: 0.75rem;
      justify-content: center;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
      animation: slideDown 0.3s ease;
      font-weight: 500;
      font-size: 0.95rem;

      .material-icons {
        font-size: 20px;
      }

      .banner-text {
        flex-shrink: 0;
      }

      .manage-btn {
        display: flex;
        align-items: center;
        gap: 0.25rem;
        background: rgba(255, 255, 255, 0.2);
        border: 1px solid rgba(255, 255, 255, 0.3);
        color: white;
        padding: 0.375rem 0.875rem;
        border-radius: 6px;
        cursor: pointer;
        font-weight: 500;
        font-size: 0.9rem;
        transition: all 0.2s ease;
        font-family: inherit;
        margin-left: 0.5rem;

        .material-icons {
          font-size: 18px;
        }

        &:hover {
          background: rgba(255, 255, 255, 0.3);
          transform: translateY(-1px);
        }

        &:active {
          transform: translateY(0);
        }
      }
    }

    @keyframes slideDown {
      from {
        transform: translateY(-100%);
        opacity: 0;
      }
      to {
        transform: translateY(0);
        opacity: 1;
      }
    }

    @media (max-width: 768px) {
      .maintenance-banner {
        font-size: 0.85rem;
        padding: 0.625rem 0.75rem;

        .material-icons {
          font-size: 18px;
        }

        .banner-text {
          font-size: 0.8rem;
        }

        .manage-btn {
          padding: 0.25rem 0.625rem;
          font-size: 0.8rem;

          .material-icons {
            font-size: 16px;
          }
        }
      }
    }

    @media (max-width: 480px) {
      .maintenance-banner {
        .banner-text {
          display: none;
        }

        &::after {
          content: 'Maintenance Mode';
          font-size: 0.85rem;
        }
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MaintenanceBannerComponent {
  private maintenanceService = inject(MaintenanceService);
  private authService = inject(AuthService);
  private router = inject(Router);

  shouldShow = computed(() =>
    this.maintenanceService.isMaintenanceMode() &&
    this.authService.isSuperAdmin()
  );

  goToSettings(): void {
    this.router.navigate(['/super-admin/maintenance']);
  }
}
