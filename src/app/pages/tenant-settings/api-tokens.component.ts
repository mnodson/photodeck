import { Component, OnInit, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiTokenService, ApiTokenDisplay, LIGHTROOM_PERMISSIONS, LightroomPermission } from '../../services/api-token.service';
import { TenantService } from '../../services/tenant.service';
import { AnalyticsService } from '../../services/analytics.service';
import { TIER_FEATURES } from '../../models/tenant.model';

@Component({
  selector: 'app-api-tokens',
  imports: [CommonModule, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="api-tokens-section">
      <div class="section-header">
        <div class="header-content">
          <h3>
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
            </svg>
            Lightroom Integration
          </h3>
          <p class="section-description">
            Connect Adobe Lightroom Classic to upload images directly to your galleries.
          </p>
        </div>
      </div>

      @if (!canUseLightroomIntegration()) {
        <!-- Tier gate for Basic users -->
        <div class="tier-gate">
          <div class="tier-gate-icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
            </svg>
          </div>
          <h4>Premium Feature</h4>
          <p>Lightroom integration is available on Premium and Enterprise plans.</p>
          <p class="upgrade-hint">Upgrade your subscription to connect Lightroom Classic and streamline your workflow.</p>
        </div>
      } @else {
        @if (tokenService.error()) {
          <div class="error-message">
            {{ tokenService.error() }}
            <button class="btn-dismiss" (click)="tokenService.clearError()">×</button>
          </div>
        }

        @if (successMessage()) {
          <div class="success-message">{{ successMessage() }}</div>
        }

        <!-- Newly created token display -->
        @if (newlyCreatedToken()) {
          <div class="new-token-display">
            <div class="new-token-header">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                <polyline points="22 4 12 14.01 9 11.01"></polyline>
              </svg>
              <span>API Token Created Successfully</span>
            </div>
            <p class="token-warning">
              Copy this token now. It will not be shown again.
            </p>
            <div class="token-value">
              <code>{{ newlyCreatedToken() }}</code>
              <button class="btn-copy" (click)="copyToken()" [title]="copiedToken() ? 'Copied!' : 'Copy to clipboard'">
                @if (copiedToken()) {
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                } @else {
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                  </svg>
                }
              </button>
            </div>
            <button class="btn-dismiss-token" (click)="dismissNewToken()">I've saved this token</button>
          </div>
        }

        <!-- Create Token Form -->
        @if (!showCreateForm()) {
          <button class="btn-create-token" (click)="showCreateForm.set(true)">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            Create API Token
          </button>
        } @else {
          <div class="create-token-form">
            <h4>Create New API Token</h4>
            <form [formGroup]="tokenForm" (ngSubmit)="createToken()">
              <div class="form-group">
                <label for="tokenName">Token Name</label>
                <input
                  id="tokenName"
                  type="text"
                  formControlName="name"
                  placeholder="e.g., My Laptop, Studio Computer"
                  [class.error]="tokenForm.get('name')?.invalid && tokenForm.get('name')?.touched">
                @if (tokenForm.get('name')?.hasError('required') && tokenForm.get('name')?.touched) {
                  <span class="error-text">Name is required</span>
                }
                @if (tokenForm.get('name')?.hasError('minlength') && tokenForm.get('name')?.touched) {
                  <span class="error-text">Name must be at least 2 characters</span>
                }
              </div>

              <div class="form-group">
                <label>Permissions</label>
                <div class="permissions-list">
                  @for (perm of permissions; track perm.id) {
                    <label class="permission-checkbox">
                      <input
                        type="checkbox"
                        [checked]="selectedPermissions().includes(perm.id)"
                        (change)="togglePermission(perm.id)">
                      <span class="checkbox-custom"></span>
                      <span class="permission-label">{{ perm.label }}</span>
                      <span class="permission-description">{{ perm.description }}</span>
                    </label>
                  }
                </div>
              </div>

              <div class="form-group">
                <label for="expiresIn">Expiration (Optional)</label>
                <select id="expiresIn" formControlName="expiresInDays">
                  <option [ngValue]="null">Never expires</option>
                  <option [ngValue]="30">30 days</option>
                  <option [ngValue]="90">90 days</option>
                  <option [ngValue]="180">6 months</option>
                  <option [ngValue]="365">1 year</option>
                </select>
              </div>

              <div class="form-actions">
                <button
                  type="button"
                  class="btn-cancel"
                  (click)="cancelCreate()">
                  Cancel
                </button>
                <button
                  type="submit"
                  class="btn-primary"
                  [disabled]="tokenForm.invalid || tokenService.loading() || selectedPermissions().length === 0">
                  @if (tokenService.loading()) {
                    <div class="spinner small"></div>
                    <span>Creating...</span>
                  } @else {
                    <span>Create Token</span>
                  }
                </button>
              </div>
            </form>
          </div>
        }

        <!-- Token List -->
        <div class="tokens-list">
          <h4>Your API Tokens</h4>

          @if (tokenService.loading() && !tokenService.tokensLoaded()) {
            <div class="tokens-loading">
              <div class="spinner"></div>
              <span>Loading tokens...</span>
            </div>
          } @else if (tokenService.tokens().length === 0) {
            <div class="tokens-empty">
              <p>No API tokens yet. Create one to connect Lightroom.</p>
            </div>
          } @else {
            <div class="tokens-table">
              @for (token of tokenService.tokens(); track token.id) {
                <div class="token-row" [class.inactive]="!token.isActive">
                  <div class="token-info">
                    <div class="token-name">
                      {{ token.name }}
                      @if (!token.isActive) {
                        <span class="badge revoked">Revoked</span>
                      }
                    </div>
                    <div class="token-prefix">
                      <code>{{ token.tokenPrefix }}...</code>
                    </div>
                    <div class="token-meta">
                      <span>Created {{ tokenService.formatRelativeTime(token.createdAt) }}</span>
                      @if (token.lastUsedAt) {
                        <span class="separator">•</span>
                        <span>Last used {{ tokenService.formatRelativeTime(token.lastUsedAt) }}</span>
                      }
                      @if (token.expiresAt) {
                        <span class="separator">•</span>
                        <span [class.expiring-soon]="isExpiringSoon(token.expiresAt)">
                          Expires {{ formatDate(token.expiresAt) }}
                        </span>
                      }
                    </div>
                  </div>
                  <div class="token-actions">
                    @if (token.isActive) {
                      <button
                        class="btn-icon revoke"
                        (click)="revokeToken(token)"
                        title="Revoke token"
                        [disabled]="tokenService.loading()">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <circle cx="12" cy="12" r="10"></circle>
                          <line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line>
                        </svg>
                      </button>
                    } @else {
                      <button
                        class="btn-icon delete"
                        (click)="deleteToken(token)"
                        title="Delete token"
                        [disabled]="tokenService.loading()">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <polyline points="3 6 5 6 21 6"></polyline>
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                      </button>
                    }
                  </div>
                </div>
              }
            </div>
          }
        </div>

        <!-- Download Plugin -->
        <div class="download-plugin">
          <h4>
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="7 10 12 15 17 10"></polyline>
              <line x1="12" y1="15" x2="12" y2="3"></line>
            </svg>
            Download Lightroom Plugin
          </h4>
          <p>Get the PhotoDeck Uploader plugin for Adobe Lightroom Classic.</p>
          <a href="downloads/PhotoDeckUploader.lrplugin.zip" download class="btn-download">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="7 10 12 15 17 10"></polyline>
              <line x1="12" y1="15" x2="12" y2="3"></line>
            </svg>
            Download Plugin (.zip)
          </a>
        </div>

        <!-- Setup Instructions -->
        <div class="setup-instructions">
          <h4>
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"></circle>
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
              <line x1="12" y1="17" x2="12.01" y2="17"></line>
            </svg>
            Setup Instructions
          </h4>
          <ol>
            <li>Download the plugin using the button above</li>
            <li>Extract the zip file to get the <strong>PhotoDeckUploader.lrplugin</strong> folder</li>
            <li>Open Lightroom Classic and go to <strong>File → Plug-in Manager</strong></li>
            <li>Click <strong>Add</strong> and select the PhotoDeckUploader.lrplugin folder</li>
            <li>Create an API token above and copy it</li>
            <li>In Lightroom, go to <strong>File → Export</strong> and select <strong>PhotoDeck</strong></li>
            <li>Paste your API token and click <strong>Verify</strong></li>
            <li>Select a gallery and start uploading!</li>
          </ol>
        </div>
      }
    </div>
  `,
  styles: [`
    .api-tokens-section {
      margin-top: 1rem;
    }

    .section-header {
      margin-bottom: 1.5rem;
    }

    h3 {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      font-size: 1.25rem;
      font-weight: 500;
      color: #e6d7ff;
      margin: 0 0 0.5rem 0;

      svg {
        color: #c084fc;
      }
    }

    .section-description {
      color: #b8a9d1;
      font-size: 0.95rem;
      margin: 0;
    }

    /* Tier Gate */
    .tier-gate {
      text-align: center;
      padding: 2.5rem 2rem;
      background: rgba(30, 20, 40, 0.4);
      border: 1px solid rgba(192, 132, 252, 0.15);
      border-radius: 12px;
    }

    .tier-gate-icon {
      width: 64px;
      height: 64px;
      background: rgba(192, 132, 252, 0.1);
      border: 1px solid rgba(192, 132, 252, 0.3);
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 1.5rem;
      color: #c084fc;
    }

    .tier-gate h4 {
      font-size: 1.2rem;
      color: #e6d7ff;
      margin: 0 0 0.75rem 0;
    }

    .tier-gate p {
      color: #b8a9d1;
      margin: 0 0 0.5rem 0;
    }

    .upgrade-hint {
      color: #c084fc !important;
      font-style: italic;
    }

    /* Messages */
    .error-message {
      display: flex;
      align-items: center;
      justify-content: space-between;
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

    .btn-dismiss {
      background: transparent;
      border: none;
      color: inherit;
      font-size: 1.25rem;
      cursor: pointer;
      padding: 0;
      opacity: 0.7;

      &:hover {
        opacity: 1;
      }
    }

    /* New Token Display */
    .new-token-display {
      background: rgba(34, 197, 94, 0.1);
      border: 1px solid rgba(34, 197, 94, 0.3);
      border-radius: 12px;
      padding: 1.5rem;
      margin-bottom: 1.5rem;
    }

    .new-token-header {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      color: #4ade80;
      font-weight: 500;
      margin-bottom: 0.75rem;
    }

    .token-warning {
      color: #facc15;
      font-size: 0.9rem;
      margin: 0 0 1rem 0;
    }

    .token-value {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      background: rgba(15, 10, 25, 0.6);
      border: 1px solid rgba(192, 132, 252, 0.2);
      border-radius: 8px;
      padding: 1rem;
      margin-bottom: 1rem;

      code {
        flex: 1;
        font-family: 'Fira Code', 'Consolas', monospace;
        font-size: 0.9rem;
        color: #e6d7ff;
        word-break: break-all;
      }
    }

    .btn-copy {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 40px;
      height: 40px;
      background: rgba(192, 132, 252, 0.1);
      border: 1px solid rgba(192, 132, 252, 0.3);
      border-radius: 8px;
      color: #c084fc;
      cursor: pointer;
      transition: all 0.2s ease;
      flex-shrink: 0;

      &:hover {
        background: rgba(192, 132, 252, 0.2);
        border-color: #c084fc;
      }
    }

    .btn-dismiss-token {
      width: 100%;
      padding: 0.75rem;
      background: transparent;
      border: 1px solid rgba(34, 197, 94, 0.4);
      border-radius: 8px;
      color: #4ade80;
      cursor: pointer;
      transition: all 0.2s ease;

      &:hover {
        background: rgba(34, 197, 94, 0.1);
      }
    }

    /* Create Token Button */
    .btn-create-token {
      display: flex;
      align-items: center;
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
      margin-bottom: 1.5rem;

      &:hover {
        transform: translateY(-2px);
        box-shadow: 0 8px 25px rgba(192, 132, 252, 0.4);
      }
    }

    /* Create Token Form */
    .create-token-form {
      background: rgba(30, 20, 40, 0.4);
      border: 1px solid rgba(192, 132, 252, 0.2);
      border-radius: 12px;
      padding: 1.5rem;
      margin-bottom: 1.5rem;

      h4 {
        font-size: 1.1rem;
        color: #e6d7ff;
        margin: 0 0 1.25rem 0;
      }
    }

    .form-group {
      margin-bottom: 1.25rem;

      label {
        display: block;
        color: #e6d7ff;
        font-size: 0.9rem;
        font-weight: 500;
        margin-bottom: 0.5rem;
      }

      input, select {
        width: 100%;
        padding: 0.875rem 1rem;
        background: rgba(15, 10, 25, 0.6);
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

      select {
        cursor: pointer;
        appearance: none;
        background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%238e7fa5' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E");
        background-repeat: no-repeat;
        background-position: right 1rem center;
        padding-right: 2.5rem;
      }
    }

    .error-text {
      display: block;
      color: #f87171;
      font-size: 0.8rem;
      margin-top: 0.4rem;
    }

    /* Permissions */
    .permissions-list {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .permission-checkbox {
      display: flex;
      align-items: flex-start;
      gap: 0.75rem;
      padding: 0.75rem 1rem;
      background: rgba(15, 10, 25, 0.4);
      border: 1px solid rgba(192, 132, 252, 0.15);
      border-radius: 8px;
      cursor: pointer;
      transition: all 0.2s ease;

      &:hover {
        border-color: rgba(192, 132, 252, 0.3);
      }

      input[type="checkbox"] {
        display: none;
      }

      .checkbox-custom {
        width: 20px;
        height: 20px;
        border: 2px solid rgba(192, 132, 252, 0.4);
        border-radius: 4px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s ease;
        flex-shrink: 0;
        margin-top: 2px;
      }

      input:checked + .checkbox-custom {
        background: #c084fc;
        border-color: #c084fc;

        &::after {
          content: '';
          width: 6px;
          height: 10px;
          border: solid white;
          border-width: 0 2px 2px 0;
          transform: rotate(45deg);
          margin-bottom: 2px;
        }
      }

      .permission-label {
        flex: 1;
        color: #e6d7ff;
        font-weight: 500;
        display: block;
      }

      .permission-description {
        color: #8e7fa5;
        font-size: 0.85rem;
        display: block;
        margin-top: 0.25rem;
      }
    }

    .form-actions {
      display: flex;
      gap: 1rem;
      justify-content: flex-end;
      margin-top: 1.5rem;
    }

    .btn-cancel {
      padding: 0.75rem 1.5rem;
      background: transparent;
      border: 1px solid rgba(192, 132, 252, 0.3);
      border-radius: 8px;
      color: #b8a9d1;
      cursor: pointer;
      transition: all 0.2s ease;

      &:hover {
        border-color: rgba(192, 132, 252, 0.5);
        color: #e6d7ff;
      }
    }

    .btn-primary {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.75rem;
      padding: 0.75rem 1.5rem;
      background: linear-gradient(135deg, #c084fc, #9333ea);
      color: white;
      border: none;
      border-radius: 8px;
      font-size: 1rem;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.3s ease;

      &:hover:not(:disabled) {
        transform: translateY(-1px);
        box-shadow: 0 4px 15px rgba(192, 132, 252, 0.4);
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

      &.small {
        width: 16px;
        height: 16px;
      }
    }

    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    /* Tokens List */
    .tokens-list {
      margin-top: 1.5rem;

      h4 {
        font-size: 1rem;
        color: #e6d7ff;
        margin: 0 0 1rem 0;
      }
    }

    .tokens-loading, .tokens-empty {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 1rem;
      padding: 2rem;
      background: rgba(30, 20, 40, 0.4);
      border: 1px solid rgba(192, 132, 252, 0.15);
      border-radius: 8px;
      color: #8e7fa5;
    }

    .tokens-table {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .token-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 1rem 1.25rem;
      background: rgba(30, 20, 40, 0.4);
      border: 1px solid rgba(192, 132, 252, 0.15);
      border-radius: 8px;
      transition: all 0.2s ease;

      &:hover {
        border-color: rgba(192, 132, 252, 0.3);
      }

      &.inactive {
        opacity: 0.6;
      }
    }

    .token-info {
      flex: 1;
      min-width: 0;
    }

    .token-name {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      color: #e6d7ff;
      font-weight: 500;
      margin-bottom: 0.25rem;
    }

    .badge {
      display: inline-block;
      padding: 0.2rem 0.5rem;
      border-radius: 4px;
      font-size: 0.7rem;
      font-weight: 600;
      text-transform: uppercase;

      &.revoked {
        background: rgba(239, 68, 68, 0.2);
        color: #f87171;
        border: 1px solid rgba(239, 68, 68, 0.3);
      }
    }

    .token-prefix code {
      font-family: 'Fira Code', 'Consolas', monospace;
      font-size: 0.85rem;
      color: #8e7fa5;
    }

    .token-meta {
      font-size: 0.8rem;
      color: #8e7fa5;
      margin-top: 0.5rem;

      .separator {
        margin: 0 0.5rem;
      }

      .expiring-soon {
        color: #facc15;
      }
    }

    .token-actions {
      display: flex;
      gap: 0.5rem;
    }

    .btn-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      background: transparent;
      border: 1px solid rgba(192, 132, 252, 0.3);
      border-radius: 6px;
      color: #b8a9d1;
      cursor: pointer;
      transition: all 0.2s ease;

      &:hover:not(:disabled) {
        background: rgba(192, 132, 252, 0.1);
        border-color: #c084fc;
        color: #c084fc;
      }

      &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }

      &.revoke:hover:not(:disabled) {
        background: rgba(234, 179, 8, 0.1);
        border-color: #facc15;
        color: #facc15;
      }

      &.delete:hover:not(:disabled) {
        background: rgba(239, 68, 68, 0.1);
        border-color: #f87171;
        color: #f87171;
      }
    }

    /* Download Plugin */
    .download-plugin {
      margin-top: 2rem;
      padding: 1.5rem;
      background: rgba(30, 20, 40, 0.4);
      border: 1px solid rgba(192, 132, 252, 0.15);
      border-radius: 12px;

      h4 {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        font-size: 1rem;
        color: #e6d7ff;
        margin: 0 0 0.75rem 0;

        svg {
          color: #c084fc;
        }
      }

      p {
        color: #b8a9d1;
        margin: 0 0 1rem 0;
        font-size: 0.95rem;
      }
    }

    .btn-download {
      display: inline-flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.875rem 1.5rem;
      background: linear-gradient(135deg, #c084fc, #9333ea);
      color: white;
      text-decoration: none;
      border-radius: 8px;
      font-size: 1rem;
      font-weight: 500;
      transition: all 0.3s ease;

      &:hover {
        transform: translateY(-2px);
        box-shadow: 0 8px 25px rgba(192, 132, 252, 0.4);
      }

      svg {
        flex-shrink: 0;
      }
    }

    /* Setup Instructions */
    .setup-instructions {
      margin-top: 1.5rem;
      padding: 1.5rem;
      background: rgba(30, 20, 40, 0.4);
      border: 1px solid rgba(192, 132, 252, 0.15);
      border-radius: 12px;

      h4 {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        font-size: 1rem;
        color: #e6d7ff;
        margin: 0 0 1rem 0;

        svg {
          color: #c084fc;
        }
      }

      ol {
        margin: 0;
        padding-left: 1.5rem;
        color: #b8a9d1;

        li {
          margin-bottom: 0.75rem;
          line-height: 1.5;

          &:last-child {
            margin-bottom: 0;
          }

          strong {
            color: #e6d7ff;
          }
        }
      }
    }

    @media (max-width: 768px) {
      .token-row {
        flex-direction: column;
        align-items: flex-start;
        gap: 1rem;
      }

      .token-actions {
        width: 100%;
        justify-content: flex-end;
      }

      .form-actions {
        flex-direction: column;

        button {
          width: 100%;
        }
      }
    }
  `]
})
export class ApiTokensComponent implements OnInit {
  private fb = inject(FormBuilder);
  private tenantService = inject(TenantService);
  private analytics = inject(AnalyticsService);
  tokenService = inject(ApiTokenService);

  permissions = LIGHTROOM_PERMISSIONS;

  showCreateForm = signal(false);
  newlyCreatedToken = signal<string | null>(null);
  copiedToken = signal(false);
  successMessage = signal('');
  selectedPermissions = signal<LightroomPermission[]>(['lightroom:upload', 'lightroom:galleries']);

  tokenForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    expiresInDays: [null as number | null],
  });

  canUseLightroomIntegration = computed(() => {
    const tenant = this.tenantService.currentTenant();
    if (!tenant) return false;
    return TIER_FEATURES[tenant.subscriptionTier]?.lightroomIntegration ?? false;
  });

  ngOnInit(): void {
    this.analytics.trackPageView('api_tokens');

    // Load tokens if user has access
    if (this.canUseLightroomIntegration()) {
      this.tokenService.loadTokens().subscribe();
    }
  }

  togglePermission(permId: LightroomPermission): void {
    this.selectedPermissions.update((perms) => {
      if (perms.includes(permId)) {
        return perms.filter((p) => p !== permId);
      } else {
        return [...perms, permId];
      }
    });
  }

  createToken(): void {
    if (this.tokenForm.invalid || this.selectedPermissions().length === 0) {
      this.tokenForm.markAllAsTouched();
      return;
    }

    const { name, expiresInDays } = this.tokenForm.getRawValue();

    this.tokenService
      .createToken(name, this.selectedPermissions(), expiresInDays ?? undefined)
      .subscribe({
        next: (result) => {
          if (result.success && result.token) {
            this.newlyCreatedToken.set(result.token);
            this.showCreateForm.set(false);
            this.tokenForm.reset();
            this.selectedPermissions.set(['lightroom:upload', 'lightroom:galleries']);
            this.analytics.trackCustomEvent('api_token_created', { name });
          }
        },
      });
  }

  cancelCreate(): void {
    this.showCreateForm.set(false);
    this.tokenForm.reset();
    this.selectedPermissions.set(['lightroom:upload', 'lightroom:galleries']);
  }

  copyToken(): void {
    const token = this.newlyCreatedToken();
    if (token) {
      navigator.clipboard.writeText(token).then(() => {
        this.copiedToken.set(true);
        setTimeout(() => this.copiedToken.set(false), 2000);
      });
    }
  }

  dismissNewToken(): void {
    this.newlyCreatedToken.set(null);
  }

  revokeToken(token: ApiTokenDisplay): void {
    const confirmed = confirm(
      `Are you sure you want to revoke the token "${token.name}"?\n\n` +
        `This will immediately prevent Lightroom from using this token.`
    );

    if (confirmed) {
      this.tokenService.revokeToken(token.id).subscribe({
        next: (result) => {
          if (result.success) {
            this.showSuccess('Token revoked successfully');
            this.analytics.trackCustomEvent('api_token_revoked', { tokenId: token.id });
          }
        },
      });
    }
  }

  deleteToken(token: ApiTokenDisplay): void {
    const confirmed = confirm(
      `Are you sure you want to permanently delete the token "${token.name}"?`
    );

    if (confirmed) {
      this.tokenService.deleteToken(token.id).subscribe({
        next: (result) => {
          if (result.success) {
            this.showSuccess('Token deleted successfully');
            this.analytics.trackCustomEvent('api_token_deleted', { tokenId: token.id });
          }
        },
      });
    }
  }

  isExpiringSoon(expiresAt: Date): boolean {
    const daysUntilExpiry = Math.floor(
      (expiresAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    );
    return daysUntilExpiry <= 7;
  }

  formatDate(date: Date): string {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  private showSuccess(message: string): void {
    this.successMessage.set(message);
    setTimeout(() => this.successMessage.set(''), 3000);
  }
}
