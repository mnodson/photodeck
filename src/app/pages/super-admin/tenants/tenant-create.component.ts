import { Component, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Auth, createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithEmailAndPassword } from '@angular/fire/auth';
import { getApp, FirebaseApp, initializeApp, deleteApp } from '@angular/fire/app';
import { getAuth } from 'firebase/auth';
import { SuperAdminTenantService } from '../../../services/super-admin-tenant.service';
import { Tenant } from '../../../models/tenant.model';

@Component({
  selector: 'app-tenant-create',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule],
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
        <h1>Create New Tenant</h1>
        <p class="admin-subtitle">Add a new photographer account to the platform</p>
      </div>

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
                placeholder="e.g., John Doe Photography"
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
                  placeholder="e.g., john-doe"
                  class="form-control"
                  [class.error]="isFieldInvalid('slug')" />
                <small class="help-text">Used in subdomain: <code>{{ tenantForm.get('slug')?.value || 'slug' }}.yourplatform.com</code></small>
                @if (isFieldInvalid('slug')) {
                  <span class="error-message">Valid slug is required (lowercase, hyphens only)</span>
                }
              </div>

              <div class="form-group">
                <label for="domain">Custom Domain *</label>
                <input
                  id="domain"
                  type="text"
                  formControlName="domain"
                  placeholder="e.g., johndoephotography.com"
                  class="form-control"
                  [class.error]="isFieldInvalid('domain')" />
                <small class="help-text">Primary domain for this tenant</small>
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
                  placeholder="e.g., John Doe"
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
                  placeholder="e.g., john@example.com"
                  class="form-control"
                  [class.error]="isFieldInvalid('ownerEmail')" />
                <small class="help-text">Primary admin account (will be added to admin emails)</small>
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
                <small class="help-text">Account status determines access</small>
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
                <small class="help-text">Feature access level</small>
              </div>
            </div>
          </div>

          <!-- Additional Admin Emails -->
          <div class="form-section">
            <h2 class="section-title">Additional Admin Emails (Optional)</h2>
            <p class="section-description">Add additional email addresses that can manage this tenant. Owner email will be automatically included.</p>

            <div class="form-group">
              <label for="additionalEmails">Additional Emails</label>
              <textarea
                id="additionalEmails"
                formControlName="additionalEmails"
                rows="3"
                placeholder="assistant@example.com&#10;manager@example.com"
                class="form-control"></textarea>
              <small class="help-text">One email per line</small>
            </div>
          </div>

          <!-- Success Display -->
          @if (successMessage()) {
            <div class="success-alert">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                <polyline points="22 4 12 14.01 9 11.01"></polyline>
              </svg>
              <span>{{ successMessage() }}</span>
            </div>
          }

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
                Creating...
              } @else {
                Create Tenant
              }
            </button>
          </div>
        </form>
      </div>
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

    .form-container {
      background: var(--dark-surface);
      border-radius: 12px;
      padding: 2rem;
      border: 1px solid rgba(255, 255, 255, 0.05);
    }

    .form-section {
      margin-bottom: 2.5rem;
    }

    .form-section:last-child {
      margin-bottom: 0;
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
      font-size: 0.85em;
    }

    .error-message {
      display: block;
      color: #ef4444;
      font-size: 0.8rem;
      margin-top: 0.25rem;
    }

    .success-alert {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      background: rgba(16, 185, 129, 0.1);
      border: 1px solid rgba(16, 185, 129, 0.3);
      border-radius: 8px;
      padding: 1rem;
      color: #10b981;
      margin-bottom: 1.5rem;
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

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    @media (max-width: 768px) {
      .form-row {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class TenantCreateComponent {
  private fb = inject(FormBuilder);
  private auth = inject(Auth);
  private tenantService = inject(SuperAdminTenantService);
  private router = inject(Router);

  submitting = signal(false);
  submitError = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  tenantForm: FormGroup;

  constructor() {
    this.tenantForm = this.fb.group({
      businessName: ['', [Validators.required]],
      slug: ['', [Validators.required, Validators.pattern(/^[a-z0-9-]+$/)]],
      domain: ['', [Validators.required, Validators.pattern(/^[a-z0-9.-]+\.[a-z]{2,}$/)]],
      ownerName: ['', [Validators.required]],
      ownerEmail: ['', [Validators.required, Validators.email]],
      status: ['trial', [Validators.required]],
      subscriptionTier: ['basic', [Validators.required]],
      additionalEmails: ['']
    });

    // Auto-generate slug from business name
    this.tenantForm.get('businessName')?.valueChanges.subscribe(value => {
      if (value && !this.tenantForm.get('slug')?.dirty) {
        const slug = value.toLowerCase()
          .replace(/[^a-z0-9\s-]/g, '')
          .replace(/\s+/g, '-')
          .replace(/-+/g, '-');
        this.tenantForm.patchValue({ slug }, { emitEvent: false });
      }
    });
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.tenantForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  async onSubmit() {
    if (this.tenantForm.invalid) {
      Object.keys(this.tenantForm.controls).forEach(key => {
        this.tenantForm.get(key)?.markAsTouched();
      });
      return;
    }

    this.submitting.set(true);
    this.submitError.set(null);
    this.successMessage.set(null);

    const formValue = this.tenantForm.value;
    const ownerEmail = formValue.ownerEmail.toLowerCase();

    let secondaryApp: FirebaseApp | null = null;

    try {
      // Step 1: Create Firebase Auth user with temporary password using a secondary Firebase app
      // This prevents signing out the current super admin user
      const temporaryPassword = this.generateTemporaryPassword();
      console.log('Creating Firebase Auth user for:', ownerEmail);

      // Get the current Firebase app configuration
      const primaryApp = getApp();
      const firebaseConfig = primaryApp.options;

      // Create a secondary Firebase app with a unique name
      // This app will have its own Auth instance separate from the primary app
      secondaryApp = initializeApp(firebaseConfig, 'SecondaryApp-' + Date.now());
      const secondaryAuth = getAuth(secondaryApp);

      console.log('Created secondary Firebase app for user creation');

      // Create the user with the secondary auth instance
      // This won't affect the primary auth instance where super admin is signed in
      const userCredential = await createUserWithEmailAndPassword(
        secondaryAuth,
        ownerEmail,
        temporaryPassword
      );

      const userId = userCredential.user.uid;
      console.log('Firebase Auth user created:', userId);

      // Clean up: delete the secondary app since we don't need it anymore
      await deleteApp(secondaryApp);
      secondaryApp = null;
      console.log('Cleaned up secondary Firebase app');

      // Step 2: Parse additional emails
      const additionalEmails = formValue.additionalEmails
        .split('\n')
        .map((email: string) => email.trim().toLowerCase())
        .filter((email: string) => email.length > 0);

      // Create admin emails array (owner + additional)
      const adminEmails = [
        ownerEmail,
        ...additionalEmails.filter((email: string) => email !== ownerEmail)
      ];

      // Step 3: Create tenant with userId
      const tenantData: Omit<Tenant, 'id' | 'createdAt' | 'updatedAt'> = {
        userId, // Link tenant to Firebase Auth user
        businessName: formValue.businessName,
        slug: formValue.slug,
        domain: formValue.domain,
        ownerName: formValue.ownerName,
        ownerEmail: ownerEmail,
        contactEmail: ownerEmail, // Default to owner email
        status: formValue.status,
        subscriptionTier: formValue.subscriptionTier,
        adminEmails
      };

      console.log('📝 Attempting to create tenant in Firestore with data:', tenantData);

      this.tenantService.createTenant(tenantData).subscribe({
        next: async (tenantId) => {
          console.log('✅ Tenant created successfully in Firestore! ID:', tenantId);

          // Step 4: Send password reset email
          try {
            await sendPasswordResetEmail(this.auth, ownerEmail);
            this.successMessage.set(
              `Tenant created successfully! A password reset email has been sent to ${ownerEmail}. ` +
              `The tenant owner can use it to set their password and log in.`
            );

            // Redirect after showing success message
            setTimeout(() => {
              this.router.navigate(['/super-admin/tenants']);
            }, 5000);
          } catch (emailError) {
            console.warn('Error sending password reset email:', emailError);
            this.successMessage.set(
              `Tenant created successfully! However, the password reset email could not be sent. ` +
              `Please manually send a password reset link to ${ownerEmail}.`
            );

            setTimeout(() => {
              this.router.navigate(['/super-admin/tenants']);
            }, 5000);
          }
        },
        error: async (err) => {
          console.error('❌ Error creating tenant in Firestore:', err);
          console.error('Full error object:', JSON.stringify(err, null, 2));

          // Cleanup: Delete the Firebase Auth user if tenant creation failed
          // Note: We need to create another secondary app to delete the user
          let cleanupApp: FirebaseApp | null = null;
          try {
            const primaryApp = getApp();
            cleanupApp = initializeApp(primaryApp.options, 'CleanupApp-' + Date.now());
            const cleanupAuth = getAuth(cleanupApp);

            // Sign in as the user we just created, then delete it
            const cleanupCredential = await signInWithEmailAndPassword(
              cleanupAuth,
              ownerEmail,
              temporaryPassword
            );
            await cleanupCredential.user.delete();
            console.log('🧹 Cleaned up Firebase Auth user after tenant creation failure');
          } catch (deleteError) {
            console.error('⚠️ Error cleaning up Firebase Auth user:', deleteError);
          } finally {
            if (cleanupApp) {
              await deleteApp(cleanupApp);
            }
          }

          const errorMessage = err.message || err.error?.message || 'Failed to create tenant in Firestore. Check console for details.';
          this.submitError.set(errorMessage);
          this.submitting.set(false);

          // Also alert for visibility
          alert('Tenant Creation Failed:\n\n' + errorMessage + '\n\nCheck browser console (F12) for more details.');
        }
      });
    } catch (authError: any) {
      console.error('Error creating Firebase Auth user:', authError);

      // Clean up secondary app if it was created
      if (secondaryApp) {
        try {
          await deleteApp(secondaryApp);
          console.log('Cleaned up secondary app after auth error');
        } catch (cleanupError) {
          console.error('Error cleaning up secondary app:', cleanupError);
        }
      }

      let errorMessage = 'Failed to create user account. ';
      if (authError.code === 'auth/email-already-in-use') {
        errorMessage += 'This email is already registered.';
      } else if (authError.code === 'auth/invalid-email') {
        errorMessage += 'Invalid email address.';
      } else if (authError.code === 'auth/weak-password') {
        errorMessage += 'Password is too weak.';
      } else {
        errorMessage += authError.message || 'Please try again.';
      }

      this.submitError.set(errorMessage);
      this.submitting.set(false);
    }
  }

  /**
   * Generate a secure temporary password
   */
  private generateTemporaryPassword(): string {
    const length = 16;
    const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
    let password = '';
    for (let i = 0; i < length; i++) {
      password += charset.charAt(Math.floor(Math.random() * charset.length));
    }
    return password;
  }
}
