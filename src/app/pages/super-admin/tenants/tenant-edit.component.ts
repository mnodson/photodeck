import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { Functions, httpsCallable } from '@angular/fire/functions';
import { SuperAdminTenantService } from '../../../services/super-admin-tenant.service';
import { PageLayoutService } from '../../../services/page-layout.service';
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

            <!-- Subscription Sync -->
            <div class="form-section">
              <h2 class="section-title">Subscription Status</h2>
              <p class="section-description">Sync subscription data from Stripe if webhook processing failed.</p>

              <div class="subscription-info">
                @if (currentTenant()?.stripe?.subscriptionStatus) {
                  <div class="status-row">
                    <span class="label">Status:</span>
                    <span class="status-badge" [class]="'status-' + currentTenant()?.stripe?.subscriptionStatus">
                      {{ currentTenant()?.stripe?.subscriptionStatus }}
                    </span>
                  </div>
                } @else {
                  <div class="warning-message">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                      <line x1="12" y1="9" x2="12" y2="13"></line>
                      <line x1="12" y1="17" x2="12.01" y2="17"></line>
                    </svg>
                    <span>No subscription status found. Click sync to pull from Stripe.</span>
                  </div>
                }

                @if (currentTenant()?.stripe?.customerId) {
                  <div class="sync-action">
                    @if (syncSuccess()) {
                      <div class="success-message">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                          <polyline points="22 4 12 14.01 9 11.01"></polyline>
                        </svg>
                        {{ syncSuccess() }}
                      </div>
                    } @else {
                      <button
                        type="button"
                        (click)="syncSubscription()"
                        [disabled]="syncingSubscription()"
                        class="btn-sync">
                        @if (syncingSubscription()) {
                          <span class="spinner-small"></span>
                          Syncing...
                        } @else {
                          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="23 4 23 10 17 10"></polyline>
                            <polyline points="1 20 1 14 7 14"></polyline>
                            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
                          </svg>
                          Sync from Stripe
                        }
                      </button>
                    }
                  </div>
                } @else {
                  <p class="no-customer">No Stripe customer ID. Tenant needs to start checkout first.</p>
                }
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

            <!-- Core Pages Initialization -->
            <div class="form-section">
              <h2 class="section-title">Core Pages</h2>
              <p class="section-description">Initialize default core pages (Home, About, Packages, Contact) for this tenant.</p>

              <div class="init-pages-action">
                @if (pagesInitialized()) {
                  <div class="success-message">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                      <polyline points="22 4 12 14.01 9 11.01"></polyline>
                    </svg>
                    Core pages initialized successfully!
                  </div>
                } @else {
                  <button
                    type="button"
                    (click)="initializeCorePages()"
                    [disabled]="initializingPages()"
                    class="btn-init-pages">
                    @if (initializingPages()) {
                      <span class="spinner-small"></span>
                      Initializing...
                    } @else {
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                        <polyline points="14 2 14 8 20 8"></polyline>
                        <line x1="12" y1="18" x2="12" y2="12"></line>
                        <line x1="9" y1="15" x2="15" y2="15"></line>
                      </svg>
                      Initialize Core Pages
                    }
                  </button>
                  <small class="help-text">This will create Home, About, Packages, and Contact pages with default content.</small>
                }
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

    .init-pages-action {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .btn-init-pages {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.75rem 1.5rem;
      background: var(--dark-surface-alt);
      color: var(--text-light);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      cursor: pointer;
      font-weight: 500;
      transition: all 0.2s;
      width: fit-content;
    }

    .btn-init-pages:hover:not(:disabled) {
      background: rgba(255, 255, 255, 0.05);
      border-color: var(--primary-purple);
    }

    .btn-init-pages:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .success-message {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      color: #22c55e;
      font-weight: 500;
      padding: 0.75rem 1rem;
      background: rgba(34, 197, 94, 0.1);
      border: 1px solid rgba(34, 197, 94, 0.3);
      border-radius: 8px;
      width: fit-content;
    }

    .subscription-info {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    .status-row {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }

    .status-row .label {
      color: var(--text-muted);
    }

    .status-badge {
      padding: 0.25rem 0.75rem;
      border-radius: 12px;
      font-size: 0.8rem;
      font-weight: 600;
      text-transform: capitalize;
    }

    .status-active, .status-trialing {
      background: rgba(34, 197, 94, 0.2);
      color: #22c55e;
    }

    .status-canceled, .status-unpaid {
      background: rgba(239, 68, 68, 0.2);
      color: #ef4444;
    }

    .status-past_due {
      background: rgba(245, 158, 11, 0.2);
      color: #f59e0b;
    }

    .warning-message {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.75rem 1rem;
      background: rgba(245, 158, 11, 0.1);
      border: 1px solid rgba(245, 158, 11, 0.3);
      border-radius: 8px;
      color: #f59e0b;
    }

    .sync-action {
      margin-top: 0.5rem;
    }

    .btn-sync {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.75rem 1.5rem;
      background: var(--primary-purple);
      color: white;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      font-weight: 500;
      transition: all 0.2s;
    }

    .btn-sync:hover:not(:disabled) {
      background: var(--secondary-purple);
    }

    .btn-sync:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .no-customer {
      color: var(--text-muted);
      font-size: 0.9rem;
    }
  `]
})
export class TenantEditComponent implements OnInit {
  private fb = inject(FormBuilder);
  private tenantService = inject(SuperAdminTenantService);
  private pageLayoutService = inject(PageLayoutService);
  private functions = inject(Functions);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  tenantId = signal<string>('');
  currentTenant = signal<Tenant | null>(null);
  loading = signal(true);
  loadError = signal<string | null>(null);
  submitting = signal(false);
  submitError = signal<string | null>(null);
  initializingPages = signal(false);
  pagesInitialized = signal(false);
  syncingSubscription = signal(false);
  syncSuccess = signal<string | null>(null);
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

  async initializeCorePages() {
    this.initializingPages.set(true);
    this.submitError.set(null);

    try {
      await this.pageLayoutService.createDefaultCorePages(this.tenantId());
      this.pagesInitialized.set(true);
      console.log('Core pages initialized successfully');
    } catch (error: any) {
      console.error('Error initializing core pages:', error);
      this.submitError.set(error.message || 'Failed to initialize core pages');
    } finally {
      this.initializingPages.set(false);
    }
  }

  async syncSubscription() {
    this.syncingSubscription.set(true);
    this.submitError.set(null);
    this.syncSuccess.set(null);

    try {
      const syncFn = httpsCallable<{ tenantId: string }, { success: boolean; status: string; message: string }>(
        this.functions,
        'syncSubscriptionFromStripe'
      );

      const result = await syncFn({ tenantId: this.tenantId() });

      if (result.data.success) {
        this.syncSuccess.set(`Synced: ${result.data.status}`);
        // Reload tenant to show updated data
        this.loadTenant();
      } else {
        this.submitError.set(result.data.message || 'Sync failed');
      }
    } catch (error: any) {
      console.error('Error syncing subscription:', error);
      this.submitError.set(error.message || 'Failed to sync subscription from Stripe');
    } finally {
      this.syncingSubscription.set(false);
    }
  }
}
