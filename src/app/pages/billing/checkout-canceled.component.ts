import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-checkout-canceled',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <div class="canceled-page">
      <div class="canceled-card">
        <div class="canceled-icon">✗</div>
        <h1>Checkout Canceled</h1>
        <p>Your checkout was canceled. No charges were made.</p>
        <div class="actions">
          <a routerLink="/billing" class="btn btn-primary">Try Again</a>
          <a routerLink="/" class="btn btn-outline">Go Home</a>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .canceled-page {
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 60vh;
      padding: 2rem;
    }

    .canceled-card {
      text-align: center;
      background: var(--dark-surface);
      border-radius: 12px;
      padding: 3rem;
      max-width: 400px;
    }

    .canceled-icon {
      width: 80px;
      height: 80px;
      border-radius: 50%;
      background: rgba(239, 68, 68, 0.2);
      color: #ef4444;
      font-size: 2.5rem;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 1.5rem;
    }

    h1 {
      margin: 0 0 1rem;
      font-size: 1.5rem;
    }

    p {
      color: var(--text-muted);
      margin-bottom: 1.5rem;
    }

    .actions {
      display: flex;
      gap: 0.5rem;
      justify-content: center;
    }

    .btn {
      display: inline-block;
      padding: 0.75rem 1.5rem;
      border-radius: 6px;
      text-decoration: none;
      font-weight: 500;
    }

    .btn-primary {
      background: var(--primary-purple);
      color: white;
    }

    .btn-outline {
      background: transparent;
      border: 1px solid var(--dark-surface-alt);
      color: var(--text-light);
    }
  `]
})
export class CheckoutCanceledComponent {}
