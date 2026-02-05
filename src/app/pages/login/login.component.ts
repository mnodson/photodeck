import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Auth, signInWithEmailAndPassword, sendPasswordResetEmail } from '@angular/fire/auth';
import { AuthService } from '../../services/auth.service';
import { AnalyticsService } from '../../services/analytics.service';
import { TenantService } from '../../services/tenant.service';

@Component({
  selector: 'app-login',
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="login-container">
      <div class="login-card">
        <div class="brand">
          <svg class="brand-icon" viewBox="0 0 44 36" fill="none" xmlns="http://www.w3.org/2000/svg">
            <!-- Back card -->
            <rect x="0" y="8" width="28" height="20" rx="2" fill="rgba(192, 132, 252, 0.25)" stroke="rgba(192, 132, 252, 0.4)" stroke-width="1.5"/>
            <!-- Middle card -->
            <rect x="6" y="4" width="28" height="20" rx="2" fill="rgba(192, 132, 252, 0.45)" stroke="rgba(192, 132, 252, 0.6)" stroke-width="1.5"/>
            <!-- Top card (main photo) -->
            <rect x="12" y="0" width="28" height="20" rx="2" fill="rgba(147, 51, 234, 0.8)" stroke="#c084fc" stroke-width="1.5"/>
            <!-- Photo content: landscape scene -->
            <rect x="14" y="2" width="24" height="16" rx="1" fill="rgba(30, 20, 40, 0.6)"/>
            <!-- Mountain silhouette -->
            <path d="M14 16 L22 8 L28 12 L34 6 L38 10 L38 18 L14 18 Z" fill="rgba(192, 132, 252, 0.5)"/>
            <!-- Sun -->
            <circle cx="33" cy="6" r="2.5" fill="#e6d7ff"/>
            <circle cx="33" cy="6" r="3.5" fill="none" stroke="rgba(230, 215, 255, 0.5)" stroke-width="1"/>
          </svg>
          <span class="brand-name">PhotoDeck</span>
        </div>
        <h1>Admin Login</h1>
        <p class="subtitle">Sign in to manage your galleries</p>

        @if (error()) {
          <div class="error-message">
            {{ error() }}
          </div>
        }

        @if (successMessage()) {
          <div class="success-message">
            {{ successMessage() }}
          </div>
        }

        <form [formGroup]="loginForm" (ngSubmit)="onSubmit()">
          <div class="form-group">
            <label for="email">Email</label>
            <input
              id="email"
              type="email"
              formControlName="email"
              placeholder="your@email.com"
              [class.error]="loginForm.get('email')?.invalid && loginForm.get('email')?.touched">
            @if (loginForm.get('email')?.invalid && loginForm.get('email')?.touched) {
              <span class="error-text">Please enter a valid email</span>
            }
          </div>

          <div class="form-group">
            <label for="password">Password</label>
            <input
              id="password"
              type="password"
              formControlName="password"
              placeholder="••••••••"
              [class.error]="loginForm.get('password')?.invalid && loginForm.get('password')?.touched">
            @if (loginForm.get('password')?.invalid && loginForm.get('password')?.touched) {
              <span class="error-text">Password is required</span>
            }
          </div>

          <button
            type="submit"
            class="btn-primary"
            [disabled]="loading()">
            @if (loading()) {
              <div class="spinner"></div>
              <span>Signing in...</span>
            } @else {
              <span>Sign In</span>
            }
          </button>
        </form>

        <div class="divider">
          <span>or</span>
        </div>

        <button
          class="btn-google"
          (click)="signInWithGoogle()"
          [disabled]="loading()">
          @if (loading()) {
            <div class="spinner"></div>
            <span>Signing in...</span>
          } @else {
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 48 48">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
              <path fill="none" d="M0 0h48v48H0z"/>
            </svg>
            <span>Sign in with Google</span>
          }
        </button>

        <button
          type="button"
          class="btn-text"
          (click)="forgotPassword()"
          [disabled]="loading()">
          Forgot password?
        </button>

        <p class="disclaimer">
          Only authorized users can access the admin panel
        </p>
      </div>
    </div>
  `,
  styles: [`
    .login-container {
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      background: linear-gradient(135deg, #1a0b2e 0%, #2d1b4e 100%);
      padding: 2rem;
    }

    .login-card {
      background: rgba(30, 20, 40, 0.8);
      backdrop-filter: blur(10px);
      border: 1px solid rgba(192, 132, 252, 0.2);
      padding: 3rem;
      border-radius: 16px;
      max-width: 420px;
      width: 100%;
      text-align: center;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
    }

    .brand {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 1rem;
      margin-bottom: 2rem;

      .brand-icon {
        width: 88px;
        height: 72px;
      }

      .brand-name {
        font-size: 2rem;
        font-weight: 700;
        background: linear-gradient(135deg, #c084fc, #e6d7ff);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        background-clip: text;
        letter-spacing: -0.5px;
      }
    }

    h1 {
      font-size: 2rem;
      font-weight: 300;
      margin: 0 0 0.5rem 0;
      color: #e6d7ff;
      background: linear-gradient(135deg, #e6d7ff, #c084fc);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
    }

    .subtitle {
      color: #b8a9d1;
      margin: 0 0 2rem 0;
      font-size: 1rem;
    }

    .error-message {
      background: rgba(239, 68, 68, 0.1);
      border: 1px solid rgba(239, 68, 68, 0.3);
      color: #f87171;
      padding: 1rem;
      border-radius: 8px;
      margin-bottom: 1.5rem;
      font-size: 0.9rem;
      text-align: left;
    }

    .success-message {
      background: rgba(34, 197, 94, 0.1);
      border: 1px solid rgba(34, 197, 94, 0.3);
      color: #4ade80;
      padding: 1rem;
      border-radius: 8px;
      margin-bottom: 1.5rem;
      font-size: 0.9rem;
      text-align: left;
    }

    form {
      margin-bottom: 1.5rem;
    }

    .form-group {
      margin-bottom: 1.25rem;
      text-align: left;
    }

    label {
      display: block;
      color: #e6d7ff;
      font-size: 0.9rem;
      font-weight: 500;
      margin-bottom: 0.5rem;
    }

    input {
      width: 100%;
      padding: 0.875rem 1rem;
      background: rgba(30, 20, 40, 0.6);
      border: 1px solid rgba(192, 132, 252, 0.3);
      border-radius: 8px;
      color: #e6d7ff;
      font-size: 1rem;
      transition: all 0.3s ease;
      box-sizing: border-box;

      &::placeholder {
        color: #8e7fa5;
      }

      &:focus {
        outline: none;
        border-color: #c084fc;
        box-shadow: 0 0 0 3px rgba(192, 132, 252, 0.1);
      }

      &.error {
        border-color: #f87171;
      }
    }

    .error-text {
      display: block;
      color: #f87171;
      font-size: 0.8rem;
      margin-top: 0.4rem;
    }

    .btn-primary {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.75rem;
      padding: 1rem 1.5rem;
      background: linear-gradient(135deg, #c084fc, #9333ea);
      color: white;
      border: none;
      border-radius: 8px;
      font-size: 1rem;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.3s ease;

      &:hover:not(:disabled) {
        transform: translateY(-2px);
        box-shadow: 0 8px 25px rgba(192, 132, 252, 0.4);
      }

      &:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }
    }

    .divider {
      position: relative;
      text-align: center;
      margin: 1.5rem 0;

      &::before {
        content: '';
        position: absolute;
        top: 50%;
        left: 0;
        right: 0;
        height: 1px;
        background: rgba(192, 132, 252, 0.2);
      }

      span {
        position: relative;
        background: rgba(30, 20, 40, 0.8);
        padding: 0 1rem;
        color: #8e7fa5;
        font-size: 0.875rem;
      }
    }

    .btn-google {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.75rem;
      padding: 1rem 1.5rem;
      background: white;
      color: #333;
      border: none;
      border-radius: 8px;
      font-size: 1rem;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.3s ease;
      margin-bottom: 1rem;

      svg {
        flex-shrink: 0;
      }

      &:hover:not(:disabled) {
        transform: translateY(-2px);
        box-shadow: 0 8px 25px rgba(255, 255, 255, 0.2);
      }

      &:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }
    }

    .btn-text {
      background: none;
      border: none;
      color: #c084fc;
      font-size: 0.9rem;
      cursor: pointer;
      padding: 0.5rem;
      margin-bottom: 1rem;
      transition: color 0.3s ease;

      &:hover:not(:disabled) {
        color: #e6d7ff;
        text-decoration: underline;
      }

      &:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }
    }

    .spinner {
      width: 20px;
      height: 20px;
      border: 2px solid rgba(255, 255, 255, 0.3);
      border-top: 2px solid white;
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }

    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    .disclaimer {
      color: #8e7fa5;
      font-size: 0.85rem;
      margin: 0;
    }
  `]
})
export class LoginComponent implements OnInit {
  private fb = inject(FormBuilder);
  private auth = inject(Auth);
  private authService = inject(AuthService);
  private tenantService = inject(TenantService);
  private router = inject(Router);
  private analytics = inject(AnalyticsService);

  loading = signal(false);
  error = signal('');
  successMessage = signal('');

  loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });

  constructor() {
    // If already authenticated, redirect to appropriate dashboard
    if (this.authService.isAuthenticated()) {
      this.redirectToDashboard();
    }
  }

  ngOnInit() {
    this.analytics.trackPageView('login');
  }

  async onSubmit() {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set('');
    this.successMessage.set('');

    const { email, password } = this.loginForm.getRawValue();

    try {
      await signInWithEmailAndPassword(this.auth, email, password);
      this.analytics.trackAdminLogin(true);

      // Flag to prevent duplicate redirects
      let hasRedirected = false;

      // Wait for auth state to be fully loaded before redirecting
      const checkAuthLoaded = setInterval(() => {
        if (!hasRedirected && !this.authService.loading() && this.authService.isAuthenticated()) {
          hasRedirected = true;
          clearInterval(checkAuthLoaded);
          this.redirectToDashboard();
        }
      }, 100);

      // Timeout after 5 seconds
      const timeout = setTimeout(() => {
        clearInterval(checkAuthLoaded);
        if (!hasRedirected) {
          if (this.authService.isAuthenticated()) {
            hasRedirected = true;
            this.redirectToDashboard();
          } else {
            this.error.set('Authentication timed out. Please try again.');
            this.loading.set(false);
          }
        }
      }, 5000);
    } catch (error: any) {
      console.error('Login error:', error);

      let errorMessage = 'Failed to sign in. ';
      if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
        errorMessage += 'Invalid email or password.';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage += 'Invalid email address.';
      } else if (error.code === 'auth/user-disabled') {
        errorMessage += 'This account has been disabled.';
      } else if (error.code === 'auth/too-many-requests') {
        errorMessage += 'Too many failed attempts. Please try again later.';
      } else {
        errorMessage += error.message || 'Please try again.';
      }

      this.error.set(errorMessage);
      this.loading.set(false);
      this.analytics.trackAdminLogin(false);
      this.analytics.trackError(error.message || 'Login failed', 'admin_login');
    }
  }

  async signInWithGoogle() {
    this.loading.set(true);
    this.error.set('');
    this.successMessage.set('');

    try {
      await this.authService.signInWithGoogle();
      this.analytics.trackAdminLogin(true);

      // Flag to prevent duplicate redirects
      let hasRedirected = false;

      // Wait for auth state to be fully loaded before redirecting
      const checkAuthLoaded = setInterval(() => {
        if (!hasRedirected && !this.authService.loading() && this.authService.isAuthenticated()) {
          hasRedirected = true;
          clearInterval(checkAuthLoaded);
          this.redirectToDashboard();
        }
      }, 100);

      // Timeout after 5 seconds
      const timeout = setTimeout(() => {
        clearInterval(checkAuthLoaded);
        if (!hasRedirected) {
          if (this.authService.isAuthenticated()) {
            hasRedirected = true;
            this.redirectToDashboard();
          } else {
            this.error.set('Authentication timed out. Please try again.');
            this.loading.set(false);
          }
        }
      }, 5000);
    } catch (error: any) {
      this.error.set(error.message || 'Failed to sign in with Google. Please try again.');
      this.loading.set(false);
      this.analytics.trackAdminLogin(false);
      this.analytics.trackError(error.message || 'Google login failed', 'admin_login');
    }
  }

  async forgotPassword() {
    const email = this.loginForm.get('email')?.value;

    if (!email || !this.loginForm.get('email')?.valid) {
      this.error.set('Please enter a valid email address first.');
      this.loginForm.get('email')?.markAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set('');
    this.successMessage.set('');

    try {
      await sendPasswordResetEmail(this.auth, email);
      this.successMessage.set('Password reset email sent! Check your inbox for instructions.');
      this.loading.set(false);
    } catch (error: any) {
      console.error('Password reset error:', error);

      let errorMessage = 'Failed to send password reset email. ';
      if (error.code === 'auth/user-not-found') {
        errorMessage += 'No account found with this email.';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage += 'Invalid email address.';
      } else {
        errorMessage += error.message || 'Please try again.';
      }

      this.error.set(errorMessage);
      this.loading.set(false);
    }
  }

  private redirectToDashboard() {
    if (this.authService.isSuperAdmin()) {
      this.router.navigate(['/super-admin']);
    } else {
      // Check if tenant has active subscription
      const tenant = this.tenantService.currentTenant();
      const hasActiveSubscription =
        tenant?.stripe?.subscriptionStatus === 'active' ||
        tenant?.stripe?.subscriptionStatus === 'trialing' ||
        tenant?.status === 'trial';

      if (!hasActiveSubscription) {
        // Redirect to billing if no active subscription
        this.router.navigate(['/billing']);
      } else {
        this.router.navigate(['/analytics-dashboard']);
      }
    }
  }
}
