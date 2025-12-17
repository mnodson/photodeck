import { Component, OnInit, signal, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Auth, updatePassword, EmailAuthProvider, reauthenticateWithCredential } from '@angular/fire/auth';
import { AuthService } from '../../services/auth.service';
import { TenantService } from '../../services/tenant.service';
import { AnalyticsService } from '../../services/analytics.service';

@Component({
  selector: 'app-tenant-settings',
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="settings-container">
      <div class="settings-header">
        <h1>Account Settings</h1>
        <p class="subtitle">Manage your account and business information</p>
      </div>

      <!-- Account Information -->
      <div class="settings-section">
        <h2>Account Information</h2>
        <div class="info-grid">
          <div class="info-item">
            <label>Email</label>
            <p>{{ userEmail() }}</p>
          </div>
          <div class="info-item">
            <label>Role</label>
            <p>{{ userRole() }}</p>
          </div>
          @if (tenantInfo(); as tenant) {
            <div class="info-item">
              <label>Business Name</label>
              <p>{{ tenant.businessName }}</p>
            </div>
            <div class="info-item">
              <label>Domain</label>
              <p>{{ tenant.domain }}</p>
            </div>
            <div class="info-item">
              <label>Subscription Tier</label>
              <p class="capitalize">{{ tenant.subscriptionTier }}</p>
            </div>
            <div class="info-item">
              <label>Status</label>
              <span [class]="'status-badge status-' + tenant.status">
                {{ tenant.status }}
              </span>
            </div>
          }
        </div>
      </div>

      <!-- Change Password -->
      <div class="settings-section">
        <h2>Change Password</h2>
        <p class="section-description">Update your account password</p>

        @if (passwordError()) {
          <div class="error-message">
            {{ passwordError() }}
          </div>
        }

        @if (passwordSuccess()) {
          <div class="success-message">
            {{ passwordSuccess() }}
          </div>
        }

        <form [formGroup]="passwordForm" (ngSubmit)="changePassword()">
          <div class="form-group">
            <label for="currentPassword">Current Password</label>
            <input
              id="currentPassword"
              type="password"
              formControlName="currentPassword"
              placeholder="Enter your current password"
              [class.error]="passwordForm.get('currentPassword')?.invalid && passwordForm.get('currentPassword')?.touched">
            @if (passwordForm.get('currentPassword')?.invalid && passwordForm.get('currentPassword')?.touched) {
              <span class="error-text">Current password is required</span>
            }
          </div>

          <div class="form-group">
            <label for="newPassword">New Password</label>
            <input
              id="newPassword"
              type="password"
              formControlName="newPassword"
              placeholder="Enter new password (min 6 characters)"
              [class.error]="passwordForm.get('newPassword')?.invalid && passwordForm.get('newPassword')?.touched">
            @if (passwordForm.get('newPassword')?.invalid && passwordForm.get('newPassword')?.touched) {
              <span class="error-text">Password must be at least 6 characters</span>
            }
          </div>

          <div class="form-group">
            <label for="confirmPassword">Confirm New Password</label>
            <input
              id="confirmPassword"
              type="password"
              formControlName="confirmPassword"
              placeholder="Confirm new password"
              [class.error]="passwordForm.get('confirmPassword')?.invalid && passwordForm.get('confirmPassword')?.touched">
            @if (passwordForm.get('confirmPassword')?.invalid && passwordForm.get('confirmPassword')?.touched) {
              <span class="error-text">Passwords do not match</span>
            }
          </div>

          <button
            type="submit"
            class="btn-primary"
            [disabled]="passwordForm.invalid || changingPassword()">
            @if (changingPassword()) {
              <div class="spinner"></div>
              <span>Updating...</span>
            } @else {
              <span>Update Password</span>
            }
          </button>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .settings-container {
      max-width: 900px;
      margin: 0 auto;
      padding: 6rem 2rem 2rem 2rem;
    }

    .settings-header {
      margin-bottom: 3rem;
    }

    h1 {
      font-size: 2.5rem;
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
      font-size: 1.1rem;
      margin: 0;
    }

    .settings-section {
      background: rgba(30, 20, 40, 0.6);
      border: 1px solid rgba(192, 132, 252, 0.2);
      border-radius: 12px;
      padding: 2rem;
      margin-bottom: 2rem;
    }

    h2 {
      font-size: 1.5rem;
      font-weight: 400;
      color: #e6d7ff;
      margin: 0 0 0.5rem 0;
    }

    .section-description {
      color: #b8a9d1;
      font-size: 0.95rem;
      margin: 0 0 1.5rem 0;
    }

    .info-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 1.5rem;
      margin-top: 1.5rem;
    }

    .info-item {
      label {
        display: block;
        color: #8e7fa5;
        font-size: 0.85rem;
        font-weight: 500;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        margin-bottom: 0.5rem;
      }

      p {
        color: #e6d7ff;
        font-size: 1.1rem;
        margin: 0;
      }
    }

    .capitalize {
      text-transform: capitalize;
    }

    .status-badge {
      display: inline-block;
      padding: 0.4rem 0.8rem;
      border-radius: 6px;
      font-size: 0.9rem;
      font-weight: 500;

      &.status-active {
        background: rgba(34, 197, 94, 0.2);
        color: #4ade80;
        border: 1px solid rgba(34, 197, 94, 0.4);
      }

      &.status-trial {
        background: rgba(59, 130, 246, 0.2);
        color: #60a5fa;
        border: 1px solid rgba(59, 130, 246, 0.4);
      }

      &.status-inactive {
        background: rgba(156, 163, 175, 0.2);
        color: #9ca3af;
        border: 1px solid rgba(156, 163, 175, 0.4);
      }

      &.status-suspended {
        background: rgba(239, 68, 68, 0.2);
        color: #f87171;
        border: 1px solid rgba(239, 68, 68, 0.4);
      }
    }

    .error-message {
      background: rgba(239, 68, 68, 0.1);
      border: 1px solid rgba(239, 68, 68, 0.3);
      color: #f87171;
      padding: 1rem;
      border-radius: 8px;
      margin-bottom: 1.5rem;
      font-size: 0.9rem;
    }

    .success-message {
      background: rgba(34, 197, 94, 0.1);
      border: 1px solid rgba(34, 197, 94, 0.3);
      color: #4ade80;
      padding: 1rem;
      border-radius: 8px;
      margin-bottom: 1.5rem;
      font-size: 0.9rem;
    }

    form {
      max-width: 500px;
    }

    .form-group {
      margin-bottom: 1.5rem;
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
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.75rem;
      padding: 1rem 2rem;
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

    @media (max-width: 768px) {
      .settings-container {
        padding: 5rem 1rem 1rem 1rem;
      }

      h1 {
        font-size: 2rem;
      }

      .info-grid {
        grid-template-columns: 1fr;
        gap: 1rem;
      }

      .settings-section {
        padding: 1.5rem;
      }
    }
  `]
})
export class TenantSettingsComponent implements OnInit {
  private fb = inject(FormBuilder);
  private auth = inject(Auth);
  private authService = inject(AuthService);
  private tenantService = inject(TenantService);
  private analytics = inject(AnalyticsService);

  changingPassword = signal(false);
  passwordError = signal('');
  passwordSuccess = signal('');

  userEmail = computed(() => this.authService.currentUser()?.email || 'N/A');
  userRole = computed(() => {
    const role = this.authService.userProfile()?.role;
    if (role === 'super-admin') return 'Super Administrator';
    if (role === 'tenant-admin') return 'Tenant Administrator';
    return 'User';
  });
  tenantInfo = computed(() => this.tenantService.currentTenant());

  passwordForm = this.fb.nonNullable.group({
    currentPassword: ['', [Validators.required]],
    newPassword: ['', [Validators.required, Validators.minLength(6)]],
    confirmPassword: ['', [Validators.required]]
  }, {
    validators: this.passwordMatchValidator
  });

  ngOnInit() {
    this.analytics.trackPageView('tenant_settings');
  }

  passwordMatchValidator(group: any) {
    const newPassword = group.get('newPassword')?.value;
    const confirmPassword = group.get('confirmPassword')?.value;
    return newPassword === confirmPassword ? null : { passwordMismatch: true };
  }

  async changePassword() {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    this.changingPassword.set(true);
    this.passwordError.set('');
    this.passwordSuccess.set('');

    const { currentPassword, newPassword } = this.passwordForm.getRawValue();
    const user = this.auth.currentUser;

    if (!user || !user.email) {
      this.passwordError.set('No user is currently logged in.');
      this.changingPassword.set(false);
      return;
    }

    try {
      // Re-authenticate user before changing password
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);

      // Update password
      await updatePassword(user, newPassword);

      this.passwordSuccess.set('Password updated successfully!');
      this.passwordForm.reset();
      this.changingPassword.set(false);

      this.analytics.trackCustomEvent('password_changed', { success: true });
    } catch (error: any) {
      console.error('Error changing password:', error);

      let errorMessage = 'Failed to change password. ';
      if (error.code === 'auth/wrong-password') {
        errorMessage += 'Current password is incorrect.';
      } else if (error.code === 'auth/weak-password') {
        errorMessage += 'New password is too weak.';
      } else if (error.code === 'auth/requires-recent-login') {
        errorMessage += 'Please sign out and sign in again before changing your password.';
      } else {
        errorMessage += error.message || 'Please try again.';
      }

      this.passwordError.set(errorMessage);
      this.changingPassword.set(false);

      this.analytics.trackCustomEvent('password_changed', { success: false, error: error.code });
    }
  }
}
