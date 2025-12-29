import { Component, OnInit, signal, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Auth, updatePassword, EmailAuthProvider, reauthenticateWithCredential } from '@angular/fire/auth';
import { AuthService } from '../../services/auth.service';
import { TenantService } from '../../services/tenant.service';
import { AnalyticsService } from '../../services/analytics.service';
import { DomainManagementService } from '../../services/domain-management.service';
import { TIER_FEATURES } from '../../models/tenant.model';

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

      <!-- Domain Management -->
      <div class="settings-section">
        <h2>Domain Settings</h2>
        <p class="section-description">Manage your website domain</p>

        @if (tenantInfo(); as tenant) {
          <!-- Current Domain Display -->
          <div class="domain-current">
            <div class="domain-info">
              <label>Current Domain</label>
              <div class="domain-value">
                <span class="domain-url">{{ tenant.domain }}</span>
                @if (tenant.customDomainConfig) {
                  <span [class]="'domain-status ' + domainService.getStatusBadgeClass(tenant.customDomainConfig.status)">
                    {{ domainService.getStatusDisplayText(tenant.customDomainConfig.status) }}
                  </span>
                }
              </div>
            </div>

            <!-- Subdomain info for Basic tier -->
            @if (!canUseCustomDomain()) {
              <div class="tier-info">
                <div class="tier-badge basic">Basic Tier</div>
                <p>Your site is accessible at <strong>{{ tenant.slug }}.photodeck.us</strong></p>
                <p class="upgrade-hint">
                  Upgrade to <strong>Premium</strong> or <strong>Enterprise</strong> to use your own custom domain.
                </p>
              </div>
            }
          </div>

          <!-- Custom Domain Management (Premium/Enterprise only) -->
          @if (canUseCustomDomain()) {
            <div class="custom-domain-section">
              @if (!tenant.customDomainConfig) {
                <!-- Add Custom Domain Form -->
                <div class="add-domain-form">
                  <h3>Add Custom Domain</h3>
                  <p>Connect your own domain to your photography website.</p>

                  @if (domainError()) {
                    <div class="error-message">{{ domainError() }}</div>
                  }

                  <form [formGroup]="domainForm" (ngSubmit)="addCustomDomain()">
                    <div class="form-group">
                      <label for="hostname">Domain Name</label>
                      <input
                        id="hostname"
                        type="text"
                        formControlName="hostname"
                        placeholder="yourdomain.com"
                        [class.error]="domainForm.get('hostname')?.invalid && domainForm.get('hostname')?.touched">
                      @if (domainForm.get('hostname')?.hasError('required') && domainForm.get('hostname')?.touched) {
                        <span class="error-text">Domain is required</span>
                      }
                      @if (domainForm.get('hostname')?.hasError('pattern') && domainForm.get('hostname')?.touched) {
                        <span class="error-text">Enter a valid domain (e.g., yourdomain.com)</span>
                      }
                    </div>

                    <button
                      type="submit"
                      class="btn-primary"
                      [disabled]="domainForm.invalid || domainService.loading()">
                      @if (domainService.loading()) {
                        <div class="spinner"></div>
                        <span>Adding Domain...</span>
                      } @else {
                        <span>Add Domain</span>
                      }
                    </button>
                  </form>
                </div>
              } @else {
                <!-- Domain Status & DNS Instructions -->
                <div class="domain-status-section">
                  @if (tenant.customDomainConfig.status === 'pending' || tenant.customDomainConfig.status === 'verifying') {
                    <div class="dns-instructions">
                      <h3>DNS Configuration Required</h3>
                      <p>Add the following DNS record at your domain registrar:</p>

                      <div class="dns-record">
                        <div class="dns-row">
                          <span class="dns-label">Type</span>
                          <span class="dns-value">CNAME</span>
                        </div>
                        <div class="dns-row">
                          <span class="dns-label">Name/Host</span>
                          <span class="dns-value">{{ tenant.customDomainConfig.hostname }}</span>
                        </div>
                        <div class="dns-row">
                          <span class="dns-label">Value/Target</span>
                          <span class="dns-value">photodeck.us</span>
                        </div>
                      </div>

                      @if (tenant.customDomainConfig.verificationRecords?.txt; as txtRecord) {
                        <p class="mt-4">For ownership verification, also add this TXT record:</p>
                        <div class="dns-record">
                          <div class="dns-row">
                            <span class="dns-label">Type</span>
                            <span class="dns-value">TXT</span>
                          </div>
                          <div class="dns-row">
                            <span class="dns-label">Name/Host</span>
                            <span class="dns-value">{{ txtRecord.name }}</span>
                          </div>
                          <div class="dns-row">
                            <span class="dns-label">Value</span>
                            <span class="dns-value copy-value">{{ txtRecord.value }}</span>
                          </div>
                        </div>
                      }

                      <div class="dns-note">
                        <strong>Note:</strong> DNS changes can take up to 24-48 hours to propagate.
                        We'll automatically check the status periodically.
                      </div>

                      <button
                        class="btn-secondary"
                        (click)="checkDomainStatus()"
                        [disabled]="domainService.loading()">
                        @if (domainService.loading()) {
                          <div class="spinner small"></div>
                          <span>Checking...</span>
                        } @else {
                          <span>Check Status Now</span>
                        }
                      </button>
                    </div>
                  }

                  @if (tenant.customDomainConfig.status === 'active') {
                    <div class="domain-active">
                      <div class="success-icon">✓</div>
                      <h3>Domain Active</h3>
                      <p>Your custom domain is fully configured and serving your website with SSL.</p>
                      <div class="ssl-info">
                        <span class="ssl-badge">🔒 SSL Active</span>
                      </div>
                    </div>
                  }

                  @if (tenant.customDomainConfig.status === 'failed') {
                    <div class="domain-failed">
                      <div class="error-icon">✕</div>
                      <h3>Verification Failed</h3>
                      <p>{{ tenant.customDomainConfig.errorMessage || 'Domain verification failed. Please check your DNS settings.' }}</p>
                      <button
                        class="btn-secondary"
                        (click)="checkDomainStatus()"
                        [disabled]="domainService.loading()">
                        Retry Verification
                      </button>
                    </div>
                  }

                  <!-- Remove Domain Button -->
                  <div class="domain-actions">
                    <button
                      class="btn-danger"
                      (click)="confirmRemoveDomain()"
                      [disabled]="domainService.loading()">
                      Remove Custom Domain
                    </button>
                  </div>
                </div>
              }
            </div>
          }
        }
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

    /* Domain Management Styles */
    .domain-current {
      margin-bottom: 2rem;
    }

    .domain-info {
      label {
        color: #8e7fa5;
        font-size: 0.85rem;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }
    }

    .domain-value {
      display: flex;
      align-items: center;
      gap: 1rem;
      flex-wrap: wrap;
      margin-top: 0.5rem;
    }

    .domain-url {
      font-size: 1.2rem;
      color: #e6d7ff;
      font-family: monospace;
    }

    .domain-status {
      padding: 0.35rem 0.75rem;
      border-radius: 6px;
      font-size: 0.8rem;
      font-weight: 500;
    }

    .badge-success {
      background: rgba(34, 197, 94, 0.2);
      color: #4ade80;
      border: 1px solid rgba(34, 197, 94, 0.4);
    }

    .badge-warning {
      background: rgba(234, 179, 8, 0.2);
      color: #facc15;
      border: 1px solid rgba(234, 179, 8, 0.4);
    }

    .badge-error {
      background: rgba(239, 68, 68, 0.2);
      color: #f87171;
      border: 1px solid rgba(239, 68, 68, 0.4);
    }

    .badge-neutral {
      background: rgba(156, 163, 175, 0.2);
      color: #9ca3af;
      border: 1px solid rgba(156, 163, 175, 0.4);
    }

    .tier-info {
      background: rgba(30, 20, 40, 0.4);
      border: 1px solid rgba(192, 132, 252, 0.15);
      border-radius: 8px;
      padding: 1.25rem;
      margin-top: 1rem;

      p {
        color: #b8a9d1;
        margin: 0.5rem 0;
        font-size: 0.95rem;
      }

      strong {
        color: #e6d7ff;
      }
    }

    .tier-badge {
      display: inline-block;
      padding: 0.35rem 0.75rem;
      border-radius: 6px;
      font-size: 0.8rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 0.5rem;

      &.basic {
        background: rgba(156, 163, 175, 0.2);
        color: #9ca3af;
        border: 1px solid rgba(156, 163, 175, 0.4);
      }
    }

    .upgrade-hint {
      color: #c084fc !important;
      font-style: italic;
    }

    .custom-domain-section {
      margin-top: 1.5rem;
      padding-top: 1.5rem;
      border-top: 1px solid rgba(192, 132, 252, 0.15);
    }

    .add-domain-form {
      h3 {
        font-size: 1.2rem;
        color: #e6d7ff;
        margin: 0 0 0.5rem 0;
      }

      > p {
        color: #b8a9d1;
        margin: 0 0 1.5rem 0;
      }
    }

    .dns-instructions {
      h3 {
        font-size: 1.2rem;
        color: #facc15;
        margin: 0 0 0.75rem 0;
      }

      > p {
        color: #b8a9d1;
        margin: 0 0 1rem 0;
      }
    }

    .dns-record {
      background: rgba(15, 10, 25, 0.6);
      border: 1px solid rgba(192, 132, 252, 0.2);
      border-radius: 8px;
      padding: 1rem;
      margin-bottom: 1rem;
      font-family: monospace;
    }

    .dns-row {
      display: flex;
      align-items: center;
      padding: 0.5rem 0;
      border-bottom: 1px solid rgba(192, 132, 252, 0.1);

      &:last-child {
        border-bottom: none;
      }
    }

    .dns-label {
      min-width: 120px;
      color: #8e7fa5;
      font-size: 0.85rem;
    }

    .dns-value {
      color: #e6d7ff;
      font-size: 0.9rem;
      word-break: break-all;
    }

    .copy-value {
      font-size: 0.8rem;
    }

    .dns-note {
      background: rgba(234, 179, 8, 0.1);
      border: 1px solid rgba(234, 179, 8, 0.3);
      border-radius: 8px;
      padding: 1rem;
      margin: 1rem 0;
      color: #facc15;
      font-size: 0.9rem;
    }

    .mt-4 {
      margin-top: 1rem;
    }

    .btn-secondary {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.75rem 1.5rem;
      background: transparent;
      border: 1px solid rgba(192, 132, 252, 0.5);
      color: #c084fc;
      border-radius: 8px;
      font-size: 0.95rem;
      cursor: pointer;
      transition: all 0.3s ease;

      &:hover:not(:disabled) {
        background: rgba(192, 132, 252, 0.1);
        border-color: #c084fc;
      }

      &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    }

    .btn-danger {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.75rem 1.5rem;
      background: rgba(239, 68, 68, 0.1);
      border: 1px solid rgba(239, 68, 68, 0.5);
      color: #f87171;
      border-radius: 8px;
      font-size: 0.95rem;
      cursor: pointer;
      transition: all 0.3s ease;

      &:hover:not(:disabled) {
        background: rgba(239, 68, 68, 0.2);
        border-color: #f87171;
      }

      &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    }

    .domain-active {
      text-align: center;
      padding: 2rem;

      .success-icon {
        width: 60px;
        height: 60px;
        background: rgba(34, 197, 94, 0.2);
        border: 2px solid #4ade80;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 2rem;
        color: #4ade80;
        margin: 0 auto 1rem;
      }

      h3 {
        color: #4ade80;
        margin: 0 0 0.5rem 0;
      }

      p {
        color: #b8a9d1;
        margin: 0;
      }
    }

    .ssl-info {
      margin-top: 1rem;
    }

    .ssl-badge {
      display: inline-block;
      padding: 0.5rem 1rem;
      background: rgba(34, 197, 94, 0.15);
      border: 1px solid rgba(34, 197, 94, 0.3);
      border-radius: 20px;
      color: #4ade80;
      font-size: 0.9rem;
    }

    .domain-failed {
      text-align: center;
      padding: 2rem;

      .error-icon {
        width: 60px;
        height: 60px;
        background: rgba(239, 68, 68, 0.2);
        border: 2px solid #f87171;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 2rem;
        color: #f87171;
        margin: 0 auto 1rem;
      }

      h3 {
        color: #f87171;
        margin: 0 0 0.5rem 0;
      }

      p {
        color: #b8a9d1;
        margin: 0 0 1.5rem 0;
      }
    }

    .domain-actions {
      margin-top: 2rem;
      padding-top: 1.5rem;
      border-top: 1px solid rgba(192, 132, 252, 0.15);
    }

    .spinner.small {
      width: 16px;
      height: 16px;
      border-width: 2px;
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

      .domain-value {
        flex-direction: column;
        align-items: flex-start;
        gap: 0.5rem;
      }

      .dns-row {
        flex-direction: column;
        align-items: flex-start;
        gap: 0.25rem;
      }

      .dns-label {
        min-width: auto;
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
  domainService = inject(DomainManagementService);

  changingPassword = signal(false);
  passwordError = signal('');
  passwordSuccess = signal('');
  domainError = signal('');

  userEmail = computed(() => this.authService.currentUser()?.email || 'N/A');
  userRole = computed(() => {
    const role = this.authService.userProfile()?.role;
    if (role === 'super-admin') return 'Super Administrator';
    if (role === 'tenant-admin') return 'Tenant Administrator';
    return 'User';
  });
  tenantInfo = computed(() => this.tenantService.currentTenant());

  // Check if current tier allows custom domains
  canUseCustomDomain = computed(() => {
    const tenant = this.tenantInfo();
    if (!tenant) return false;
    return TIER_FEATURES[tenant.subscriptionTier]?.customDomain ?? false;
  });

  passwordForm = this.fb.nonNullable.group({
    currentPassword: ['', [Validators.required]],
    newPassword: ['', [Validators.required, Validators.minLength(6)]],
    confirmPassword: ['', [Validators.required]]
  }, {
    validators: this.passwordMatchValidator
  });

  // Domain form with validation pattern for valid hostnames
  domainForm = this.fb.nonNullable.group({
    hostname: ['', [
      Validators.required,
      Validators.pattern(/^(?!:\/\/)([a-zA-Z0-9-_]+\.)*[a-zA-Z0-9][a-zA-Z0-9-_]+\.[a-zA-Z]{2,11}$/)
    ]]
  });

  ngOnInit() {
    this.analytics.trackPageView('tenant_settings');
  }

  /**
   * Add a custom domain for the tenant
   */
  addCustomDomain() {
    if (this.domainForm.invalid) {
      this.domainForm.markAllAsTouched();
      return;
    }

    this.domainError.set('');
    const { hostname } = this.domainForm.getRawValue();

    this.domainService.addCustomDomain(hostname.toLowerCase().trim()).subscribe({
      next: (result) => {
        if (result.success) {
          this.domainForm.reset();
          this.analytics.trackCustomEvent('custom_domain_added', {
            hostname,
            success: true
          });
          // Refresh tenant data
          this.tenantService.resolveTenant();
        } else {
          this.domainError.set(result.error || 'Failed to add domain');
          this.analytics.trackCustomEvent('custom_domain_added', {
            hostname,
            success: false,
            error: result.error
          });
        }
      },
      error: (err) => {
        this.domainError.set(err.message || 'Failed to add domain');
      }
    });
  }

  /**
   * Check the current domain verification status
   */
  checkDomainStatus() {
    this.domainService.verifyDomain().subscribe({
      next: (result) => {
        if (result.success) {
          // Refresh tenant data to get updated status
          this.tenantService.resolveTenant();
          this.analytics.trackCustomEvent('domain_status_checked', {
            status: result.status
          });
        }
      }
    });
  }

  /**
   * Confirm and remove the custom domain
   */
  confirmRemoveDomain() {
    const tenant = this.tenantInfo();
    if (!tenant?.customDomainConfig?.hostname) return;

    const confirmed = confirm(
      `Are you sure you want to remove the custom domain "${tenant.customDomainConfig.hostname}"?\n\n` +
      `Your site will revert to using ${tenant.slug}.photodeck.us`
    );

    if (confirmed) {
      this.removeCustomDomain();
    }
  }

  /**
   * Remove the custom domain
   */
  private removeCustomDomain() {
    const tenant = this.tenantInfo();

    this.domainService.removeCustomDomain().subscribe({
      next: (result) => {
        if (result.success) {
          this.analytics.trackCustomEvent('custom_domain_removed', {
            hostname: tenant?.customDomainConfig?.hostname,
            success: true
          });
          // Refresh tenant data
          this.tenantService.resolveTenant();
        } else {
          this.domainError.set(result.error || 'Failed to remove domain');
        }
      }
    });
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
