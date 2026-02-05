import { Component, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-signup-canceled',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="canceled-page">
      <div class="canceled-container">
        <div class="canceled-icon">
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8z"/>
            <path d="M12 6c-.55 0-1 .45-1 1v6c0 .55.45 1 1 1s1-.45 1-1V7c0-.55-.45-1-1-1z"/>
            <circle cx="12" cy="16" r="1"/>
          </svg>
        </div>

        <h1>Checkout Canceled</h1>
        <p class="subtitle">No worries! Your account was not created and you haven't been charged.</p>

        <div class="info-card">
          <h3>Ready to try again?</h3>
          <p>
            If you encountered any issues during checkout or have questions about our plans,
            we're here to help.
          </p>
        </div>

        <div class="actions">
          <a routerLink="/signup" class="retry-btn">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/>
            </svg>
            Try Again
          </a>
          <a routerLink="/" class="home-btn">
            Back to Home
          </a>
        </div>

        <div class="help-section">
          <h3>Need Help?</h3>
          <div class="help-options">
            <a href="mailto:support@photodeck.us" class="help-link">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/>
              </svg>
              Email Support
            </a>
            <a routerLink="/#faq" class="help-link">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm2.07-7.75l-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H8c0-2.21 1.79-4 4-4s4 1.79 4 4c0 .88-.36 1.68-.93 2.25z"/>
              </svg>
              View FAQ
            </a>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    $primary: #6366f1;
    $primary-dark: #4f46e5;
    $primary-light: #818cf8;
    $bg-dark: #0f172a;
    $bg-surface: #1e293b;
    $text-light: #f1f5f9;
    $text-muted: #94a3b8;
    $warning: #f59e0b;

    .canceled-page {
      min-height: 100vh;
      background: linear-gradient(135deg, $bg-dark 0%, darken($bg-dark, 3%) 100%);
      color: $text-light;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2rem;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    }

    .canceled-container {
      max-width: 480px;
      width: 100%;
      text-align: center;
    }

    .canceled-icon {
      width: 80px;
      height: 80px;
      margin: 0 auto 1.5rem;
      background: rgba($warning, 0.15);
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;

      svg {
        width: 40px;
        height: 40px;
        color: $warning;
      }
    }

    h1 {
      font-size: 2rem;
      font-weight: 700;
      margin-bottom: 0.5rem;
    }

    .subtitle {
      color: $text-muted;
      font-size: 1rem;
      margin-bottom: 2rem;
      line-height: 1.5;
    }

    .info-card {
      padding: 1.5rem;
      background: $bg-surface;
      border: 1px solid rgba($primary, 0.2);
      border-radius: 12px;
      margin-bottom: 2rem;

      h3 {
        font-size: 1.125rem;
        font-weight: 600;
        margin-bottom: 0.5rem;
      }

      p {
        font-size: 0.9rem;
        color: $text-muted;
        line-height: 1.5;
        margin: 0;
      }
    }

    .actions {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      margin-bottom: 2rem;
    }

    .retry-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      padding: 0.875rem 2rem;
      background: linear-gradient(135deg, $primary, $primary-dark);
      border: none;
      border-radius: 10px;
      color: white;
      text-decoration: none;
      font-size: 1rem;
      font-weight: 600;
      transition: all 0.2s ease;

      &:hover {
        transform: translateY(-2px);
        box-shadow: 0 8px 20px rgba($primary, 0.4);
      }

      svg {
        width: 20px;
        height: 20px;
      }
    }

    .home-btn {
      padding: 0.75rem 1.5rem;
      background: rgba($primary, 0.1);
      border: 1px solid rgba($primary, 0.2);
      border-radius: 8px;
      color: $primary-light;
      text-decoration: none;
      font-size: 0.9rem;
      font-weight: 500;
      transition: all 0.2s ease;

      &:hover {
        background: rgba($primary, 0.2);
        border-color: rgba($primary, 0.4);
      }
    }

    .help-section {
      padding-top: 1.5rem;
      border-top: 1px solid rgba($primary, 0.1);

      h3 {
        font-size: 0.875rem;
        font-weight: 600;
        color: $text-muted;
        margin-bottom: 1rem;
      }
    }

    .help-options {
      display: flex;
      justify-content: center;
      gap: 1.5rem;
    }

    .help-link {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      color: $text-muted;
      text-decoration: none;
      font-size: 0.875rem;
      transition: color 0.2s ease;

      &:hover {
        color: $primary-light;
      }

      svg {
        width: 18px;
        height: 18px;
      }
    }
  `]
})
export class SignupCanceledComponent {}
