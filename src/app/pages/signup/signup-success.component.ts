import { Component, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-signup-success',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="success-page">
      <div class="success-container">
        <div class="success-icon">
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
          </svg>
        </div>

        <h1>Welcome to PhotoDeck!</h1>
        <p class="subtitle">Your account has been created successfully.</p>

        <div class="info-card">
          <div class="info-icon">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/>
            </svg>
          </div>
          <div class="info-content">
            <h3>Check Your Email</h3>
            <p>
              We've sent you an email with instructions to set up your password.
              Please check your inbox (and spam folder) to complete your account setup.
            </p>
          </div>
        </div>

        <div class="next-steps">
          <h3>What's Next?</h3>
          <ol>
            <li>
              <span class="step-number">1</span>
              <span>Check your email and click the password setup link</span>
            </li>
            <li>
              <span class="step-number">2</span>
              <span>Create a secure password for your account</span>
            </li>
            <li>
              <span class="step-number">3</span>
              <span>Log in and start building your photography website</span>
            </li>
          </ol>
        </div>

        <div class="actions">
          <a routerLink="/login" class="login-btn">
            Go to Login
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z"/>
            </svg>
          </a>
        </div>

        <p class="help-text">
          Didn't receive the email?
          <a href="mailto:support@photodeck.us">Contact Support</a>
        </p>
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
    $success: #10b981;

    .success-page {
      min-height: 100vh;
      background: linear-gradient(135deg, $bg-dark 0%, darken($bg-dark, 3%) 100%);
      color: $text-light;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2rem;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    }

    .success-container {
      max-width: 520px;
      width: 100%;
      text-align: center;
    }

    .success-icon {
      width: 80px;
      height: 80px;
      margin: 0 auto 1.5rem;
      background: linear-gradient(135deg, $success, darken($success, 10%));
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      animation: scaleIn 0.4s ease;

      svg {
        width: 40px;
        height: 40px;
        color: white;
      }
    }

    h1 {
      font-size: 2rem;
      font-weight: 700;
      margin-bottom: 0.5rem;
    }

    .subtitle {
      color: $text-muted;
      font-size: 1.125rem;
      margin-bottom: 2rem;
    }

    .info-card {
      display: flex;
      align-items: flex-start;
      gap: 1rem;
      padding: 1.25rem;
      background: $bg-surface;
      border: 1px solid rgba($primary, 0.2);
      border-radius: 12px;
      text-align: left;
      margin-bottom: 2rem;

      .info-icon {
        width: 44px;
        height: 44px;
        background: rgba($primary, 0.15);
        border-radius: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;

        svg {
          width: 24px;
          height: 24px;
          color: $primary-light;
        }
      }

      .info-content {
        h3 {
          font-size: 1rem;
          font-weight: 600;
          margin-bottom: 0.375rem;
        }

        p {
          font-size: 0.875rem;
          color: $text-muted;
          line-height: 1.5;
          margin: 0;
        }
      }
    }

    .next-steps {
      background: rgba($bg-surface, 0.5);
      border-radius: 12px;
      padding: 1.5rem;
      margin-bottom: 2rem;
      text-align: left;

      h3 {
        font-size: 1rem;
        font-weight: 600;
        margin-bottom: 1rem;
        text-align: center;
      }

      ol {
        list-style: none;
        padding: 0;
        margin: 0;

        li {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.75rem 0;
          border-bottom: 1px solid rgba($primary, 0.1);
          font-size: 0.9rem;
          color: $text-muted;

          &:last-child {
            border-bottom: none;
          }

          .step-number {
            width: 24px;
            height: 24px;
            background: rgba($primary, 0.2);
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 0.75rem;
            font-weight: 600;
            color: $primary-light;
            flex-shrink: 0;
          }
        }
      }
    }

    .actions {
      margin-bottom: 1.5rem;
    }

    .login-btn {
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

    .help-text {
      font-size: 0.875rem;
      color: $text-muted;

      a {
        color: $primary-light;
        text-decoration: none;

        &:hover {
          text-decoration: underline;
        }
      }
    }

    @keyframes scaleIn {
      from {
        transform: scale(0);
        opacity: 0;
      }
      to {
        transform: scale(1);
        opacity: 1;
      }
    }
  `]
})
export class SignupSuccessComponent {}
