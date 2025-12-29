import { Component, OnInit, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { TenantService } from '../../services/tenant.service';

@Component({
  selector: 'app-checkout-success',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [],
  template: `
    <div class="success-page">
      <div class="success-card">
        @if (loading()) {
          <div class="loading-icon">
            <div class="spinner"></div>
          </div>
          <h1>Setting Up Your Account...</h1>
          <p>Please wait while we activate your subscription.</p>
        } @else {
          <div class="success-icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </div>
          <h1>Welcome to PhotoDeck!</h1>
          <p>Your subscription is now active. You'll be redirected to your dashboard in a moment.</p>
          <div class="trial-note">
            <span class="trial-badge">14-Day Free Trial</span>
            <p>You won't be charged until your trial ends.</p>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .success-page {
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      padding: 2rem;
      background: var(--dark-bg);
    }

    .success-card {
      text-align: center;
      background: var(--dark-surface);
      border-radius: 16px;
      padding: 3rem;
      max-width: 420px;
    }

    .loading-icon {
      margin-bottom: 1.5rem;
    }

    .spinner {
      width: 64px;
      height: 64px;
      border: 3px solid rgba(124, 58, 237, 0.2);
      border-top-color: #7c3aed;
      border-radius: 50%;
      animation: spin 1s linear infinite;
      margin: 0 auto;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    .success-icon {
      width: 80px;
      height: 80px;
      border-radius: 50%;
      background: rgba(34, 197, 94, 0.15);
      color: #22c55e;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 1.5rem;
    }

    h1 {
      margin: 0 0 1rem;
      font-size: 1.5rem;
      color: var(--text-light);
    }

    p {
      color: var(--text-muted);
      margin-bottom: 1.5rem;
    }

    .trial-note {
      background: rgba(34, 197, 94, 0.1);
      border: 1px solid rgba(34, 197, 94, 0.2);
      border-radius: 8px;
      padding: 1rem;
      margin-top: 1.5rem;
    }

    .trial-badge {
      display: inline-block;
      background: #22c55e;
      color: white;
      padding: 0.25rem 0.75rem;
      border-radius: 4px;
      font-size: 0.75rem;
      font-weight: 600;
      margin-bottom: 0.5rem;
    }

    .trial-note p {
      margin: 0;
      font-size: 0.875rem;
    }
  `]
})
export class CheckoutSuccessComponent implements OnInit {
  private router = inject(Router);
  private tenantService = inject(TenantService);

  loading = signal(true);

  private maxRetries = 10;
  private retryDelay = 1500;

  async ngOnInit() {
    await this.waitForSubscription();
  }

  private async waitForSubscription() {
    let attempts = 0;

    while (attempts < this.maxRetries) {
      attempts++;

      // Refresh tenant data from Firestore
      const tenant = await this.tenantService.refreshTenant();

      if (tenant) {
        // Check if subscription is active
        const hasActiveSubscription =
          tenant.stripe?.subscriptionStatus === 'active' ||
          tenant.stripe?.subscriptionStatus === 'trialing' ||
          tenant.status === 'trial';

        if (hasActiveSubscription) {
          this.loading.set(false);

          // Wait a moment to show success, then redirect
          setTimeout(() => {
            this.router.navigate(['/gallery-admin']);
          }, 2500);

          return;
        }
      }

      // Wait before next attempt
      await this.delay(this.retryDelay);
    }

    // After all retries, show success anyway and redirect
    // The webhook might just be slow
    this.loading.set(false);
    setTimeout(() => {
      this.router.navigate(['/gallery-admin']);
    }, 2500);
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
