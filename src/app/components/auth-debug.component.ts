import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../services/auth.service';
import { TenantService } from '../services/tenant.service';

/**
 * Debug component to show current auth and tenant state
 * Add this to your home page temporarily to debug
 *
 * Usage: <app-auth-debug></app-auth-debug>
 */
@Component({
  selector: 'app-auth-debug',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="debug-panel">
      <h3>🔧 Auth Debug Panel</h3>

      <div class="debug-section">
        <h4>Authentication</h4>
        <div class="debug-row">
          <span class="label">Loading:</span>
          <span class="value">{{ auth.loading() }}</span>
        </div>
        <div class="debug-row">
          <span class="label">Authenticated:</span>
          <span class="value">{{ auth.isAuthenticated() }}</span>
        </div>
        <div class="debug-row">
          <span class="label">Current User:</span>
          <span class="value">{{ auth.currentUser()?.email || 'null' }}</span>
        </div>
      </div>

      <div class="debug-section">
        <h4>User Profile</h4>
        <div class="debug-row">
          <span class="label">Email:</span>
          <span class="value">{{ auth.userProfile()?.email || 'null' }}</span>
        </div>
        <div class="debug-row">
          <span class="label">Role:</span>
          <span class="value">{{ auth.userProfile()?.role || 'null' }}</span>
        </div>
        <div class="debug-row">
          <span class="label">Tenant ID:</span>
          <span class="value">{{ auth.userProfile()?.tenantId || 'null' }}</span>
        </div>
        <div class="debug-row">
          <span class="label">Is Super Admin:</span>
          <span class="value" [class.success]="auth.isSuperAdmin()">
            {{ auth.isSuperAdmin() }}
          </span>
        </div>
        <div class="debug-row">
          <span class="label">Is Tenant Admin:</span>
          <span class="value">{{ auth.isTenantAdmin() }}</span>
        </div>
      </div>

      <div class="debug-section">
        <h4>Tenant</h4>
        <div class="debug-row">
          <span class="label">Tenant ID:</span>
          <span class="value">{{ tenant.currentTenant()?.id || 'null' }}</span>
        </div>
        <div class="debug-row">
          <span class="label">Business Name:</span>
          <span class="value">{{ tenant.currentTenant()?.businessName || 'null' }}</span>
        </div>
        <div class="debug-row">
          <span class="label">Slug:</span>
          <span class="value">{{ tenant.currentTenant()?.slug || 'null' }}</span>
        </div>
        <div class="debug-row">
          <span class="label">Domain:</span>
          <span class="value">{{ tenant.currentTenant()?.domain || 'null' }}</span>
        </div>
      </div>

      <div class="debug-section">
        <h4>Actions</h4>
        <p class="help-text">
          @if (!auth.isAuthenticated()) {
            ⚠️ You need to sign in first
          } @else if (!auth.isSuperAdmin()) {
            ❌ Not a super admin. Check Firestore super-admins collection for {{ auth.currentUser()?.email }}
          } @else {
            ✅ You are a super admin! You can access /super-admin/tenants
          }
        </p>
      </div>
    </div>
  `,
  styles: [`
    .debug-panel {
      position: fixed;
      bottom: 20px;
      right: 20px;
      background: rgba(0, 0, 0, 0.95);
      border: 2px solid var(--primary-purple);
      border-radius: 12px;
      padding: 1.5rem;
      color: var(--text-light);
      max-width: 400px;
      font-size: 0.875rem;
      z-index: 9999;
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
    }

    h3 {
      margin: 0 0 1rem 0;
      color: var(--primary-purple);
      font-size: 1rem;
    }

    .debug-section {
      margin-bottom: 1rem;
      padding-bottom: 1rem;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    }

    .debug-section:last-child {
      border-bottom: none;
      margin-bottom: 0;
    }

    h4 {
      margin: 0 0 0.5rem 0;
      font-size: 0.85rem;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .debug-row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 0.5rem;
      font-family: monospace;
    }

    .label {
      color: var(--text-muted);
      margin-right: 1rem;
    }

    .value {
      color: var(--text-light);
      font-weight: 600;
    }

    .value.success {
      color: #10b981;
    }

    .help-text {
      margin: 0;
      padding: 0.75rem;
      background: rgba(192, 132, 252, 0.1);
      border-radius: 6px;
      font-size: 0.8rem;
      line-height: 1.5;
    }
  `]
})
export class AuthDebugComponent {
  auth = inject(AuthService);
  tenant = inject(TenantService);
}
