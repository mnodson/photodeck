import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { SuperAdminTenantService } from '../../../services/super-admin-tenant.service';
import { Tenant } from '../../../models/tenant.model';

@Component({
  selector: 'app-tenant-edit',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, FormsModule],
  template: `
    <div class="super-admin-container">
      <div class="admin-header">
        <div class="header-with-back">
          <a routerLink="/super-admin/tenants" class="back-link">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="19" y1="12" x2="5" y2="12"></line>
              <polyline points="12 19 5 12 12 5"></polyline>
            </svg>
            Back to Tenants
          </a>
        </div>
        <h1>Edit Tenant</h1>
        <p class="admin-subtitle">Update tenant account settings</p>
      </div>

      @if (loading()) {
        <div class="loading-state">
          <div class="spinner"></div>
          <p>Loading tenant...</p>
        </div>
      }

      @if (loadError()) {
        <div class="error-state">
          <p>{{ loadError() }}</p>
          <button (click)="loadTenant()" class="btn-secondary">Retry</button>
        </div>
      }

      @if (!loading() && !loadError() && tenantForm) {
        <div class="form-container">
          <form [formGroup]="tenantForm" (ngSubmit)="onSubmit()">

            <!-- Business Information -->
            <div class="form-section">
              <h2 class="section-title">Business Information</h2>

              <div class="form-group">
                <label for="businessName">Business Name *</label>
                <input
                  id="businessName"
                  type="text"
                  formControlName="businessName"
                  class="form-control"
                  [class.error]="isFieldInvalid('businessName')" />
                @if (isFieldInvalid('businessName')) {
                  <span class="error-message">Business name is required</span>
                }
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label for="slug">URL Slug *</label>
                  <input
                    id="slug"
                    type="text"
                    formControlName="slug"
                    class="form-control"
                    [class.error]="isFieldInvalid('slug')" />
                  <small class="help-text">Used in subdomain: <code>{{ tenantForm.get('slug')?.value }}.yourplatform.com</code></small>
                  @if (isFieldInvalid('slug')) {
                    <span class="error-message">Valid slug is required</span>
                  }
                </div>

                <div class="form-group">
                  <label for="domain">Custom Domain *</label>
                  <input
                    id="domain"
                    type="text"
                    formControlName="domain"
                    class="form-control"
                    [class.error]="isFieldInvalid('domain')" />
                  @if (isFieldInvalid('domain')) {
                    <span class="error-message">Valid domain is required</span>
                  }
                </div>
              </div>
            </div>

            <!-- Owner Information -->
            <div class="form-section">
              <h2 class="section-title">Owner Information</h2>

              <div class="form-row">
                <div class="form-group">
                  <label for="ownerName">Owner Name *</label>
                  <input
                    id="ownerName"
                    type="text"
                    formControlName="ownerName"
                    class="form-control"
                    [class.error]="isFieldInvalid('ownerName')" />
                  @if (isFieldInvalid('ownerName')) {
                    <span class="error-message">Owner name is required</span>
                  }
                </div>

                <div class="form-group">
                  <label for="ownerEmail">Owner Email *</label>
                  <input
                    id="ownerEmail"
                    type="email"
                    formControlName="ownerEmail"
                    class="form-control"
                    [class.error]="isFieldInvalid('ownerEmail')" />
                  @if (isFieldInvalid('ownerEmail')) {
                    <span class="error-message">Valid email is required</span>
                  }
                </div>
              </div>
            </div>

            <!-- Account Settings -->
            <div class="form-section">
              <h2 class="section-title">Account Settings</h2>

              <div class="form-row">
                <div class="form-group">
                  <label for="status">Status *</label>
                  <select
                    id="status"
                    formControlName="status"
                    class="form-control">
                    <option value="trial">Trial</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>

                <div class="form-group">
                  <label for="subscriptionTier">Subscription Tier *</label>
                  <select
                    id="subscriptionTier"
                    formControlName="subscriptionTier"
                    class="form-control">
                    <option value="basic">Basic</option>
                    <option value="premium">Premium</option>
                    <option value="enterprise">Enterprise</option>
                  </select>
                </div>
              </div>
            </div>

            <!-- Admin Emails Management -->
            <div class="form-section">
              <h2 class="section-title">Admin Emails</h2>
              <p class="section-description">Manage who can access the admin panel for this tenant.</p>

              <div class="admin-emails-list">
                @for (email of currentTenant()?.adminEmails; track email) {
                  <div class="email-item">
                    <span class="email">{{ email }}</span>
                    @if (email === currentTenant()?.ownerEmail?.toLowerCase()) {
                      <span class="badge">Owner</span>
                    } @else {
                      <button
                        type="button"
                        (click)="removeAdminEmail(email)"
                        class="btn-remove"
                        title="Remove admin">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <line x1="18" y1="6" x2="6" y2="18"></line>
                          <line x1="6" y1="6" x2="18" y2="18"></line>
                        </svg>
                      </button>
                    }
                  </div>
                }
              </div>

              <div class="add-email-form">
                <input
                  type="email"
                  [(ngModel)]="newAdminEmail"
                  [ngModelOptions]="{standalone: true}"
                  placeholder="email@example.com"
                  class="form-control"
                  (keyup.enter)="addAdminEmail()" />
                <button
                  type="button"
                  (click)="addAdminEmail()"
                  class="btn-add">
                  Add Email
                </button>
              </div>
            </div>

            <!-- Error Display -->
            @if (submitError()) {
              <div class="error-alert">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="12" y1="8" x2="12" y2="12"></line>
                  <line x1="12" y1="16" x2="12.01" y2="16"></line>
                </svg>
                <span>{{ submitError() }}</span>
              </div>
            }

            <!-- Form Actions -->
            <div class="form-actions">
              <a routerLink="/super-admin/tenants" class="btn-secondary">Cancel</a>
              <button
                type="submit"
                [disabled]="tenantForm.invalid || submitting()"
                class="btn-primary">
                @if (submitting()) {
                  <span class="spinner-small"></span>
                  Saving...
                } @else {
                  Save Changes
                }
              </button>
            </div>
          </form>
        </div>
      }
    </div>
  `,
  styles: [`
    .super-admin-container {
      max-width: 900px;
      margin: 0 auto;
      padding: 2rem;
    }

    .admin-header {
      margin-bottom: 2rem;
    }

    .header-with-back {
      margin-bottom: 1rem;
    }

    .back-link {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      color: var(--primary-purple);
      text-decoration: none;
      font-size: 0.9rem;
      transition: all 0.2s;
    }

    .back-link:hover {
      color: var(--secondary-purple);
      transform: translateX(-4px);
    }

    .admin-header h1 {
      font-size: 2rem;
      margin: 0 0 0.5rem 0;
      color: var(--text-light);
    }

    .admin-subtitle {
      color: var(--text-muted);
      margin: 0;
    }

    .loading-state, .error-state {
      text-align: center;
      padding: 4rem 2rem;
      color: var(--text-muted);
    }

    .spinner {
      width: 48px;
      height: 48px;
      border: 4px solid rgba(255, 255, 255, 0.1);
      border-top-color: var(--primary-purple);
      border-radius: 50%;
      animation: spin 1s linear infinite;
      margin: 0 auto 1rem;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    .form-container {
      background: var(--dark-surface);
      border-radius: 12px;
      padding: 2rem;
      border: 1px solid rgba(255, 255, 255, 0.05);
    }

    .form-section {
      margin-bottom: 2.5rem;
    }

    .section-title {
      font-size: 1.25rem;
      color: var(--text-light);
      margin: 0 0 0.5rem 0;
      font-weight: 600;
    }

    .section-description {
      color: var(--text-muted);
      margin: 0 0 1rem 0;
      font-size: 0.9rem;
    }

    .form-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1.5rem;
    }

    .form-group {
      margin-bottom: 1.5rem;
    }

    .form-group label {
      display: block;
      color: var(--text-light);
      font-weight: 500;
      margin-bottom: 0.5rem;
      font-size: 0.9rem;
    }

    .form-control {
      width: 100%;
      padding: 0.75rem 1rem;
      background: var(--dark-bg);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      color: var(--text-light);
      font-size: 0.95rem;
      transition: all 0.2s;
    }

    .form-control:focus {
      outline: none;
      border-color: var(--primary-purple);
      background: var(--dark-surface-alt);
    }

    .form-control.error {
      border-color: #ef4444;
    }

    .help-text {
      display: block;
      color: var(--text-muted);
      font-size: 0.8rem;
      margin-top: 0.25rem;
    }

    .help-text code {
      background: rgba(192, 132, 252, 0.1);
      color: var(--primary-purple);
      padding: 0.125rem 0.375rem;
      border-radius: 3px;
      font-family: monospace;
    }

    .error-message {
      display: block;
      color: #ef4444;
      font-size: 0.8rem;
      margin-top: 0.25rem;
    }

    .admin-emails-list {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      margin-bottom: 1rem;
    }

    .email-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.75rem 1rem;
      background: var(--dark-bg);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 8px;
    }

    .email {
      color: var(--text-light);
    }

    .badge {
      padding: 0.25rem 0.75rem;
      background: rgba(192, 132, 252, 0.2);
      color: var(--primary-purple);
      border-radius: 12px;
      font-size: 0.75rem;
      font-weight: 600;
    }

    .btn-remove {
      background: transparent;
      border: none;
      color: #ef4444;
      cursor: pointer;
      padding: 0.25rem;
      display: flex;
      align-items: center;
      transition: all 0.2s;
    }

    .btn-remove:hover {
      transform: scale(1.1);
    }

    .add-email-form {
      display: flex;
      gap: 0.5rem;
    }

    .add-email-form .form-control {
      flex: 1;
      margin-bottom: 0;
    }

    .btn-add {
      padding: 0.75rem 1.5rem;
      background: var(--dark-surface-alt);
      color: var(--text-light);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      cursor: pointer;
      font-weight: 500;
      white-space: nowrap;
    }

    .btn-add:hover {
      background: rgba(255, 255, 255, 0.05);
    }

    .error-alert {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      background: rgba(239, 68, 68, 0.1);
      border: 1px solid rgba(239, 68, 68, 0.3);
      border-radius: 8px;
      padding: 1rem;
      color: #ef4444;
      margin-bottom: 1.5rem;
    }

    .form-actions {
      display: flex;
      gap: 1rem;
      justify-content: flex-end;
      padding-top: 1.5rem;
      border-top: 1px solid rgba(255, 255, 255, 0.05);
    }

    .btn-primary, .btn-secondary {
      padding: 0.75rem 1.5rem;
      border-radius: 8px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s;
      display: flex;
      align-items: center;
      gap: 0.5rem;
      text-decoration: none;
    }

    .btn-primary {
      background: var(--primary-purple);
      color: white;
      border: none;
    }

    .btn-primary:hover:not(:disabled) {
      background: var(--secondary-purple);
      transform: translateY(-1px);
    }

    .btn-primary:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .btn-secondary {
      background: transparent;
      color: var(--text-light);
      border: 1px solid rgba(255, 255, 255, 0.1);
    }

    .btn-secondary:hover {
      background: rgba(255, 255, 255, 0.05);
    }

    .spinner-small {
      width: 16px;
      height: 16px;
      border: 2px solid rgba(255, 255, 255, 0.3);
      border-top-color: white;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }
  `]
})
export class TenantEditComponent implements OnInit {
  private fb = inject(FormBuilder);
  private tenantService = inject(SuperAdminTenantService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  tenantId = signal<string>('');
  currentTenant = signal<Tenant | null>(null);
  loading = signal(true);
  loadError = signal<string | null>(null);
  submitting = signal(false);
  submitError = signal<string | null>(null);
  newAdminEmail = '';

  tenantForm!: FormGroup;

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.tenantId.set(id);
      this.loadTenant();
    } else {
      this.router.navigate(['/super-admin/tenants']);
    }
  }

  loadTenant() {
    this.loading.set(true);
    this.loadError.set(null);

    this.tenantService.getTenantById(this.tenantId()).subscribe({
      next: (tenant) => {
        if (!tenant) {
          this.loadError.set('Tenant not found');
          this.loading.set(false);
          return;
        }

        this.currentTenant.set(tenant);
        this.initializeForm(tenant);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error loading tenant:', err);
        this.loadError.set('Failed to load tenant. Please try again.');
        this.loading.set(false);
      }
    });
  }

  initializeForm(tenant: Tenant) {
    this.tenantForm = this.fb.group({
      businessName: [tenant.businessName, [Validators.required]],
      slug: [tenant.slug, [Validators.required, Validators.pattern(/^[a-z0-9-]+$/)]],
      domain: [tenant.domain, [Validators.required, Validators.pattern(/^[a-z0-9.-]+\.[a-z]{2,}$/)]],
      ownerName: [tenant.ownerName, [Validators.required]],
      ownerEmail: [tenant.ownerEmail, [Validators.required, Validators.email]],
      status: [tenant.status, [Validators.required]],
      subscriptionTier: [tenant.subscriptionTier, [Validators.required]]
    });
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.tenantForm?.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  addAdminEmail() {
    const email = this.newAdminEmail.trim().toLowerCase();
    if (!email || !email.includes('@')) return;

    const tenant = this.currentTenant();
    if (!tenant) return;

    if (tenant.adminEmails.includes(email)) {
      this.submitError.set('Email already in admin list');
      return;
    }

    this.submitting.set(true);
    this.submitError.set(null);

    this.tenantService.addAdminEmail(this.tenantId(), email).subscribe({
      next: () => {
        this.newAdminEmail = '';
        this.loadTenant(); // Reload to get updated list
        this.submitting.set(false);
      },
      error: (err) => {
        this.submitError.set(err.message || 'Failed to add admin email');
        this.submitting.set(false);
      }
    });
  }

  removeAdminEmail(email: string) {
    if (!confirm(`Remove ${email} from admin list?`)) return;

    this.submitting.set(true);
    this.submitError.set(null);

    this.tenantService.removeAdminEmail(this.tenantId(), email).subscribe({
      next: () => {
        this.loadTenant(); // Reload to get updated list
        this.submitting.set(false);
      },
      error: (err) => {
        this.submitError.set(err.message || 'Failed to remove admin email');
        this.submitting.set(false);
      }
    });
  }

  onSubmit() {
    if (this.tenantForm.invalid) {
      Object.keys(this.tenantForm.controls).forEach(key => {
        this.tenantForm.get(key)?.markAsTouched();
      });
      return;
    }

    this.submitting.set(true);
    this.submitError.set(null);

    const updates: Partial<Tenant> = {
      businessName: this.tenantForm.value.businessName,
      slug: this.tenantForm.value.slug,
      domain: this.tenantForm.value.domain,
      ownerName: this.tenantForm.value.ownerName,
      ownerEmail: this.tenantForm.value.ownerEmail.toLowerCase(),
      status: this.tenantForm.value.status,
      subscriptionTier: this.tenantForm.value.subscriptionTier
    };

    this.tenantService.updateTenant(this.tenantId(), updates).subscribe({
      next: () => {
        console.log('Tenant updated successfully');
        this.router.navigate(['/super-admin/tenants']);
      },
      error: (err) => {
        console.error('Error updating tenant:', err);
        this.submitError.set(err.message || 'Failed to update tenant. Please try again.');
        this.submitting.set(false);
      }
    });
  }
}
