import { Component, OnInit, signal, inject, computed, viewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import { Auth, updatePassword, EmailAuthProvider, reauthenticateWithCredential } from '@angular/fire/auth';
import { AuthService } from '../../services/auth.service';
import { TenantService } from '../../services/tenant.service';
import { ThemeService } from '../../services/theme.service';
import { AnalyticsService } from '../../services/analytics.service';
import { DomainManagementService } from '../../services/domain-management.service';
import { GalleryCategoryService } from '../../services/gallery-category.service';
import { TIER_FEATURES } from '../../models/tenant.model';
import { GalleryCategory, GalleryLayoutConfig } from '../../models/gallery.model';
import { ApiTokensComponent } from './api-tokens.component';
import { PortfolioLayoutSettingsComponent } from '../../components/portfolio-layout-settings/portfolio-layout-settings.component';

type SettingsTab = 'account' | 'domain' | 'categories' | 'portfolio' | 'integrations' | 'security';

@Component({
  selector: 'app-tenant-settings',
  imports: [CommonModule, ReactiveFormsModule, FormsModule, ApiTokensComponent, PortfolioLayoutSettingsComponent],
  template: `
    <div class="settings-container">
      <div class="settings-header">
        <h1>Account Settings</h1>
        <p class="subtitle">Manage your account and business information</p>
      </div>

      <!-- Tab Navigation -->
      <div class="tabs-container">
        <nav class="tabs-nav">
          <button
            class="tab-button"
            [class.active]="activeTab() === 'account'"
            (click)="setActiveTab('account')">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
              <circle cx="12" cy="7" r="4"></circle>
            </svg>
            <span>Account</span>
          </button>
          <button
            class="tab-button"
            [class.active]="activeTab() === 'domain'"
            (click)="setActiveTab('domain')">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="2" y1="12" x2="22" y2="12"></line>
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
            </svg>
            <span>Domain</span>
          </button>
          <button
            class="tab-button"
            [class.active]="activeTab() === 'categories'"
            (click)="setActiveTab('categories')">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
            </svg>
            <span>Categories</span>
          </button>
          <button
            class="tab-button"
            [class.active]="activeTab() === 'portfolio'"
            (click)="setActiveTab('portfolio')">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="3" width="7" height="7"></rect>
              <rect x="14" y="3" width="7" height="9"></rect>
              <rect x="14" y="14" width="7" height="7"></rect>
              <rect x="3" y="12" width="7" height="9"></rect>
            </svg>
            <span>Portfolio</span>
          </button>
          <button
            class="tab-button"
            [class.active]="activeTab() === 'integrations'"
            (click)="setActiveTab('integrations')">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"></rect>
              <line x1="7" y1="2" x2="7" y2="22"></line>
              <line x1="17" y1="2" x2="17" y2="22"></line>
              <line x1="2" y1="12" x2="22" y2="12"></line>
            </svg>
            <span>Integrations</span>
          </button>
          <button
            class="tab-button"
            [class.active]="activeTab() === 'security'"
            (click)="setActiveTab('security')">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
            </svg>
            <span>Security</span>
          </button>
        </nav>

        <!-- Tab Content -->
        <div class="tab-content">
          <!-- Account Tab -->
          @if (activeTab() === 'account') {
            <div class="tab-panel">
              <div class="panel-header">
                <h2>Account Information</h2>
                <p>Your account and business details</p>
              </div>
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
                    <label>Status</label>
                    <span [class]="'status-badge status-' + tenant.status">
                      {{ tenant.status }}
                    </span>
                  </div>
                }
              </div>

              <!-- Subscription Tier Section -->
              @if (tenantInfo(); as tenant) {
                <div class="tier-section">
                  <h3>Subscription Plan</h3>

                  <!-- Tier Progress -->
                  <div class="tier-progress">
                    <div class="tier-step" [class.active]="true" [class.current]="tenant.subscriptionTier === 'basic'">
                      <div class="tier-step-icon">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <path d="M12 2L2 7l10 5 10-5-10-5z"></path>
                          <path d="M2 17l10 5 10-5"></path>
                          <path d="M2 12l10 5 10-5"></path>
                        </svg>
                      </div>
                      <span class="tier-step-label">Basic</span>
                      @if (tenant.subscriptionTier === 'basic') {
                        <span class="current-badge">Current</span>
                      }
                    </div>
                    <div class="tier-connector" [class.active]="tenant.subscriptionTier === 'premium' || tenant.subscriptionTier === 'enterprise'"></div>
                    <div class="tier-step" [class.active]="tenant.subscriptionTier === 'premium' || tenant.subscriptionTier === 'enterprise'" [class.current]="tenant.subscriptionTier === 'premium'">
                      <div class="tier-step-icon premium">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                        </svg>
                      </div>
                      <span class="tier-step-label">Premium</span>
                      @if (tenant.subscriptionTier === 'premium') {
                        <span class="current-badge">Current</span>
                      }
                    </div>
                    <div class="tier-connector" [class.active]="tenant.subscriptionTier === 'enterprise'"></div>
                    <div class="tier-step" [class.active]="tenant.subscriptionTier === 'enterprise'" [class.current]="tenant.subscriptionTier === 'enterprise'">
                      <div class="tier-step-icon enterprise">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path>
                          <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path>
                          <path d="M4 22h16"></path>
                          <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"></path>
                          <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"></path>
                          <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"></path>
                        </svg>
                      </div>
                      <span class="tier-step-label">Enterprise</span>
                      @if (tenant.subscriptionTier === 'enterprise') {
                        <span class="current-badge">Current</span>
                      }
                    </div>
                  </div>

                  <!-- Current Plan Features -->
                  <div class="tier-features-card" [class]="'tier-' + tenant.subscriptionTier">
                    <div class="tier-card-header">
                      <div class="tier-name-badge" [class]="tenant.subscriptionTier">
                        @if (tenant.subscriptionTier === 'basic') {
                          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M12 2L2 7l10 5 10-5-10-5z"></path>
                            <path d="M2 17l10 5 10-5"></path>
                            <path d="M2 12l10 5 10-5"></path>
                          </svg>
                        } @else if (tenant.subscriptionTier === 'premium') {
                          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                          </svg>
                        } @else {
                          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path>
                            <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path>
                            <path d="M4 22h16"></path>
                            <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"></path>
                            <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"></path>
                            <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"></path>
                          </svg>
                        }
                        <span>{{ tenant.subscriptionTier | titlecase }} Plan</span>
                      </div>
                    </div>
                    <div class="tier-features-grid">
                      <div class="feature-item">
                        <span class="feature-value">{{ getTierFeatures(tenant.subscriptionTier).maxGalleries }}</span>
                        <span class="feature-label">Galleries</span>
                      </div>
                      <div class="feature-item">
                        <span class="feature-value">{{ getTierFeatures(tenant.subscriptionTier).maxStorageGB }} GB</span>
                        <span class="feature-label">Storage</span>
                      </div>
                      <div class="feature-item">
                        <span class="feature-value">{{ getTierFeatures(tenant.subscriptionTier).maxPages }}</span>
                        <span class="feature-label">Pages</span>
                      </div>
                    </div>
                    <div class="tier-feature-list">
                      <div class="feature-check" [class.enabled]="getTierFeatures(tenant.subscriptionTier).customDomain">
                        @if (getTierFeatures(tenant.subscriptionTier).customDomain) {
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="20 6 9 17 4 12"></polyline>
                          </svg>
                        } @else {
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                          </svg>
                        }
                        <span>Custom Domain</span>
                      </div>
                      <div class="feature-check" [class.enabled]="getTierFeatures(tenant.subscriptionTier).analyticsEnabled">
                        @if (getTierFeatures(tenant.subscriptionTier).analyticsEnabled) {
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="20 6 9 17 4 12"></polyline>
                          </svg>
                        } @else {
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                          </svg>
                        }
                        <span>Analytics</span>
                      </div>
                      <div class="feature-check" [class.enabled]="getTierFeatures(tenant.subscriptionTier).lightroomIntegration">
                        @if (getTierFeatures(tenant.subscriptionTier).lightroomIntegration) {
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="20 6 9 17 4 12"></polyline>
                          </svg>
                        } @else {
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                          </svg>
                        }
                        <span>Lightroom Integration</span>
                      </div>
                      <div class="feature-check" [class.enabled]="getTierFeatures(tenant.subscriptionTier).instagramIntegration">
                        @if (getTierFeatures(tenant.subscriptionTier).instagramIntegration) {
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="20 6 9 17 4 12"></polyline>
                          </svg>
                        } @else {
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                          </svg>
                        }
                        <span>Instagram Integration</span>
                      </div>
                    </div>
                    @if (tenant.subscriptionTier !== 'enterprise') {
                      <div class="upgrade-prompt">
                        <a href="/pricing" class="upgrade-link">
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <line x1="12" y1="5" x2="12" y2="19"></line>
                            <polyline points="19 12 12 19 5 12"></polyline>
                          </svg>
                          Upgrade to unlock more features
                        </a>
                      </div>
                    }
                  </div>
                </div>
              }
            </div>
          }

          <!-- Domain Tab -->
          @if (activeTab() === 'domain') {
            <div class="tab-panel">
              <div class="panel-header">
                <h2>Domain Settings</h2>
                <p>Manage your website domain</p>
              </div>

              @if (tenantInfo(); as tenant) {
                <!-- Browser Address Bar Preview -->
                <div class="browser-preview domain-preview">
                  <div class="browser-frame">
                    <div class="browser-header compact">
                      <div class="browser-controls">
                        <span class="control-dot red"></span>
                        <span class="control-dot yellow"></span>
                        <span class="control-dot green"></span>
                      </div>
                      <div class="browser-address-bar-large">
                        <div class="address-bar-content">
                          <svg class="lock-icon" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                          </svg>
                          <span class="address-protocol">https://</span>
                          <span class="address-domain highlight">{{ tenant.domain }}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div class="preview-label">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"></path>
                    </svg>
                    <span>Browser address bar preview</span>
                  </div>
                </div>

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
          }

          <!-- Categories Tab -->
          @if (activeTab() === 'categories') {
            <div class="tab-panel">
              <div class="panel-header">
                <h2>Gallery Categories</h2>
                <p>Manage categories for organizing client galleries</p>
              </div>

              @if (categoryService.error()) {
                <div class="error-message">
                  {{ categoryService.error() }}
                  <button class="btn-dismiss" (click)="categoryService.clearError()">×</button>
                </div>
              }

              @if (categorySuccess()) {
                <div class="success-message">{{ categorySuccess() }}</div>
              }

              <!-- Add Category Form -->
              <form [formGroup]="categoryForm" (ngSubmit)="addCategory()" class="add-category-form">
                <div class="form-row">
                  <div class="form-group flex-grow">
                    <input
                      type="text"
                      formControlName="name"
                      placeholder="New category name (e.g., Wedding, Portrait)"
                      [class.error]="categoryForm.get('name')?.invalid && categoryForm.get('name')?.touched">
                  </div>
                  <button
                    type="submit"
                    class="btn-primary btn-add"
                    [disabled]="categoryForm.invalid || categoryService.loading()">
                    @if (categoryService.loading()) {
                      <div class="spinner small"></div>
                    } @else {
                      <span>Add</span>
                    }
                  </button>
                </div>
                @if (categoryForm.get('name')?.hasError('minlength') && categoryForm.get('name')?.touched) {
                  <span class="error-text">Category name must be at least 2 characters</span>
                }
              </form>

              <!-- Category List -->
              @if (categoryService.loading() && categories().length === 0) {
                <div class="category-loading">
                  <div class="spinner"></div>
                  <span>Loading categories...</span>
                </div>
              } @else {
                <div class="category-list">
                  @for (category of categories(); track category.id) {
                    <div class="category-item" [class.inactive]="!category.isActive">
                      @if (editingCategoryId() === category.id) {
                        <!-- Edit Mode -->
                        <div class="category-edit-form">
                          <input
                            type="text"
                            [(ngModel)]="editingCategoryName"
                            placeholder="Category name"
                            class="edit-input">
                          <div class="edit-actions">
                            <button class="btn-icon save" (click)="saveCategory(category.id)" title="Save">
                              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="20 6 9 17 4 12"></polyline>
                              </svg>
                            </button>
                            <button class="btn-icon cancel" (click)="cancelEdit()" title="Cancel">
                              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <line x1="18" y1="6" x2="6" y2="18"></line>
                                <line x1="6" y1="6" x2="18" y2="18"></line>
                              </svg>
                            </button>
                          </div>
                        </div>
                      } @else {
                        <!-- View Mode -->
                        <div class="category-info">
                          <span class="category-name">{{ category.name }}</span>
                          @if (category.isDefault) {
                            <span class="badge default">Default</span>
                          }
                          @if (!category.isActive) {
                            <span class="badge inactive">Hidden</span>
                          }
                        </div>
                        <div class="category-actions">
                          <button
                            class="btn-icon"
                            (click)="toggleCategoryActive(category)"
                            [title]="category.isActive ? 'Hide category' : 'Show category'">
                            @if (category.isActive) {
                              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                                <circle cx="12" cy="12" r="3"></circle>
                              </svg>
                            } @else {
                              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                                <line x1="1" y1="1" x2="23" y2="23"></line>
                              </svg>
                            }
                          </button>
                          <button
                            class="btn-icon edit"
                            (click)="startEdit(category)"
                            title="Edit category">
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                            </svg>
                          </button>
                          @if (!category.isDefault) {
                            <button
                              class="btn-icon delete"
                              (click)="deleteCategory(category)"
                              title="Delete category">
                              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="3 6 5 6 21 6"></polyline>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                              </svg>
                            </button>
                          }
                        </div>
                      }
                    </div>
                  } @empty {
                    <div class="empty-state">
                      <p>No categories yet. Add your first category above.</p>
                    </div>
                  }
                </div>
              }
            </div>
          }

          <!-- Portfolio Layout Tab -->
          @if (activeTab() === 'portfolio') {
            <div class="tab-panel">
              <div class="panel-header">
                <h2>Portfolio Layout</h2>
                <p>Customize how your portfolio gallery displays to visitors</p>
              </div>

              @if (portfolioLayoutError()) {
                <div class="error-message">
                  {{ portfolioLayoutError() }}
                  <button class="btn-dismiss" (click)="portfolioLayoutError.set('')">×</button>
                </div>
              }

              @if (portfolioLayoutSuccess()) {
                <div class="success-message">{{ portfolioLayoutSuccess() }}</div>
              }

              <app-portfolio-layout-settings
                #portfolioLayoutSettings
                [initialLayout]="currentPortfolioLayout()"
                (layoutSave)="savePortfolioLayout($event)">
              </app-portfolio-layout-settings>
            </div>
          }

          <!-- Integrations Tab -->
          @if (activeTab() === 'integrations') {
            <div class="tab-panel">
              <app-api-tokens></app-api-tokens>
            </div>
          }

          <!-- Security Tab -->
          @if (activeTab() === 'security') {
            <div class="tab-panel">
              <div class="panel-header">
                <h2>Change Password</h2>
                <p>Update your account password</p>
              </div>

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

              <form [formGroup]="passwordForm" (ngSubmit)="changePassword()" class="password-form">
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
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    .settings-container {
      max-width: 1000px;
      margin: 0 auto;
      padding: 6rem 2rem 2rem 2rem;
    }

    .settings-header {
      margin-bottom: 2rem;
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

    /* Tabs */
    .tabs-container {
      background: rgba(30, 20, 40, 0.6);
      border: 1px solid rgba(192, 132, 252, 0.2);
      border-radius: 16px;
      overflow: hidden;
    }

    .tabs-nav {
      display: flex;
      border-bottom: 1px solid rgba(192, 132, 252, 0.2);
      background: rgba(20, 15, 30, 0.4);
      overflow-x: auto;
      scrollbar-width: none;
      -ms-overflow-style: none;

      &::-webkit-scrollbar {
        display: none;
      }
    }

    .tab-button {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 1rem 1.5rem;
      background: transparent;
      border: none;
      color: #8e7fa5;
      font-size: 0.95rem;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s ease;
      white-space: nowrap;
      border-bottom: 2px solid transparent;
      margin-bottom: -1px;

      svg {
        flex-shrink: 0;
        opacity: 0.7;
      }

      &:hover {
        color: #c084fc;
        background: rgba(192, 132, 252, 0.05);

        svg {
          opacity: 1;
        }
      }

      &.active {
        color: #e6d7ff;
        border-bottom-color: #c084fc;
        background: rgba(192, 132, 252, 0.1);

        svg {
          opacity: 1;
          color: #c084fc;
        }
      }
    }

    .tab-content {
      min-height: 400px;
    }

    .tab-panel {
      padding: 2rem;
      animation: fadeIn 0.2s ease;
    }

    @keyframes fadeIn {
      from {
        opacity: 0;
        transform: translateY(5px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    .panel-header {
      margin-bottom: 1.5rem;

      h2 {
        font-size: 1.5rem;
        font-weight: 400;
        color: #e6d7ff;
        margin: 0 0 0.25rem 0;
      }

      p {
        color: #8e7fa5;
        font-size: 0.95rem;
        margin: 0;
      }
    }

    .info-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 1.5rem;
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
      display: flex;
      align-items: center;
      justify-content: space-between;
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

    .password-form {
      max-width: 400px;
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
        border-width: 2px;
      }
    }

    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    /* Domain Styles */
    .browser-preview {
      margin-bottom: 1.5rem;
      background: rgba(15, 10, 25, 0.4);
      border-radius: 12px;
      padding: 1.25rem;
      border: 1px solid rgba(192, 132, 252, 0.15);
    }

    .browser-frame {
      background: rgba(30, 30, 40, 0.9);
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
    }

    .browser-header.compact {
      background: rgba(45, 40, 55, 0.95);
      padding: 0.6rem 0.75rem;
      display: flex;
      align-items: center;
      gap: 0.75rem;
      border-bottom: 1px solid rgba(192, 132, 252, 0.1);
    }

    .browser-controls {
      display: flex;
      gap: 0.4rem;
    }

    .control-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: #6b5b7a;

      &.red { background: #ff5f56; }
      &.yellow { background: #ffbd2e; }
      &.green { background: #27c93f; }
    }

    .browser-address-bar-large {
      flex: 1;

      .address-bar-content {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        background: rgba(45, 40, 55, 0.6);
        border-radius: 6px;
        padding: 0.5rem 1rem;
        font-size: 0.9rem;
      }
    }

    .lock-icon {
      color: #4ade80;
    }

    .address-protocol {
      color: #8e7fa5;
    }

    .address-domain.highlight {
      color: #c084fc;
      font-weight: 500;
    }

    .preview-label {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin-top: 0.75rem;
      color: #8e7fa5;
      font-size: 0.8rem;
    }

    .domain-current {
      margin-bottom: 1.5rem;
    }

    .domain-info label {
      color: #8e7fa5;
      font-size: 0.85rem;
      text-transform: uppercase;
      letter-spacing: 0.5px;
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

      form {
        max-width: 400px;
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

    /* Category Styles */
    .add-category-form {
      margin-bottom: 1.5rem;

      .form-row {
        display: flex;
        gap: 1rem;
        align-items: flex-start;
      }

      .flex-grow {
        flex: 1;
        margin-bottom: 0;
      }

      .btn-add {
        padding: 0.875rem 1.5rem;
        min-width: 80px;
      }
    }

    .category-loading {
      display: flex;
      align-items: center;
      gap: 1rem;
      padding: 2rem;
      justify-content: center;
      color: #b8a9d1;
    }

    .category-list {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .category-item {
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
        background: rgba(30, 20, 40, 0.6);
      }

      &.inactive {
        opacity: 0.6;

        .category-name {
          color: #8e7fa5;
        }
      }
    }

    .category-info {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      flex: 1;
    }

    .category-name {
      font-size: 1rem;
      color: #e6d7ff;
      font-weight: 500;
    }

    .badge {
      display: inline-block;
      padding: 0.2rem 0.6rem;
      border-radius: 4px;
      font-size: 0.7rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;

      &.default {
        background: rgba(59, 130, 246, 0.2);
        color: #60a5fa;
        border: 1px solid rgba(59, 130, 246, 0.3);
      }

      &.inactive {
        background: rgba(156, 163, 175, 0.2);
        color: #9ca3af;
        border: 1px solid rgba(156, 163, 175, 0.3);
      }
    }

    .category-actions {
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

      &:hover {
        background: rgba(192, 132, 252, 0.1);
        border-color: #c084fc;
        color: #c084fc;
      }

      &.edit:hover {
        background: rgba(59, 130, 246, 0.1);
        border-color: #60a5fa;
        color: #60a5fa;
      }

      &.delete:hover {
        background: rgba(239, 68, 68, 0.1);
        border-color: #f87171;
        color: #f87171;
      }

      &.save:hover {
        background: rgba(34, 197, 94, 0.1);
        border-color: #4ade80;
        color: #4ade80;
      }

      &.cancel:hover {
        background: rgba(156, 163, 175, 0.1);
        border-color: #9ca3af;
        color: #9ca3af;
      }
    }

    .category-edit-form {
      display: flex;
      align-items: center;
      gap: 1rem;
      width: 100%;

      .edit-input {
        flex: 1;
        padding: 0.75rem 1rem;
        background: rgba(15, 10, 25, 0.6);
        border: 1px solid rgba(192, 132, 252, 0.4);
        border-radius: 6px;
        color: #e6d7ff;
        font-size: 1rem;

        &:focus {
          outline: none;
          border-color: #c084fc;
        }
      }

      .edit-actions {
        display: flex;
        gap: 0.5rem;
      }
    }

    .empty-state {
      text-align: center;
      padding: 2rem;
      color: #8e7fa5;

      p {
        margin: 0;
      }
    }

    .btn-dismiss {
      background: transparent;
      border: none;
      color: inherit;
      font-size: 1.25rem;
      cursor: pointer;
      padding: 0;
      margin-left: 1rem;
      opacity: 0.7;

      &:hover {
        opacity: 1;
      }
    }

    /* Subscription Tier Section */
    .tier-section {
      margin-top: 2rem;
      padding-top: 2rem;
      border-top: 1px solid rgba(192, 132, 252, 0.15);

      h3 {
        font-size: 1.1rem;
        font-weight: 500;
        color: #e6d7ff;
        margin: 0 0 1.5rem 0;
      }
    }

    .tier-progress {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0;
      margin-bottom: 2rem;
      padding: 1rem 0;
    }

    .tier-step {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.5rem;
      position: relative;
      opacity: 0.4;
      transition: all 0.3s ease;

      &.active {
        opacity: 1;
      }

      &.current {
        .tier-step-icon {
          transform: scale(1.15);
          box-shadow: 0 0 20px rgba(192, 132, 252, 0.4);
        }
      }
    }

    .tier-step-icon {
      width: 48px;
      height: 48px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(156, 163, 175, 0.2);
      border: 2px solid rgba(156, 163, 175, 0.4);
      color: #9ca3af;
      transition: all 0.3s ease;

      .active & {
        background: rgba(192, 132, 252, 0.2);
        border-color: #c084fc;
        color: #c084fc;
      }

      &.premium {
        .active & {
          background: linear-gradient(135deg, rgba(192, 132, 252, 0.3), rgba(139, 92, 246, 0.3));
          border-color: #a78bfa;
          color: #a78bfa;
        }
      }

      &.enterprise {
        .active & {
          background: linear-gradient(135deg, rgba(251, 191, 36, 0.2), rgba(245, 158, 11, 0.2));
          border-color: #fbbf24;
          color: #fbbf24;
        }
      }
    }

    .tier-step-label {
      font-size: 0.8rem;
      font-weight: 500;
      color: #8e7fa5;

      .active & {
        color: #e6d7ff;
      }
    }

    .current-badge {
      position: absolute;
      top: -8px;
      right: -12px;
      font-size: 0.6rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      padding: 0.15rem 0.4rem;
      border-radius: 4px;
      background: linear-gradient(135deg, #c084fc, #9333ea);
      color: white;
    }

    .tier-connector {
      width: 60px;
      height: 2px;
      background: rgba(156, 163, 175, 0.3);
      margin: 0 0.5rem;
      margin-bottom: 1.5rem;
      transition: all 0.3s ease;

      &.active {
        background: linear-gradient(90deg, #c084fc, #9333ea);
      }
    }

    .tier-features-card {
      background: rgba(30, 20, 40, 0.4);
      border: 1px solid rgba(192, 132, 252, 0.2);
      border-radius: 12px;
      padding: 1.5rem;
      transition: all 0.3s ease;

      &.tier-basic {
        border-color: rgba(156, 163, 175, 0.3);
      }

      &.tier-premium {
        border-color: rgba(167, 139, 250, 0.4);
        background: linear-gradient(135deg, rgba(167, 139, 250, 0.05), rgba(139, 92, 246, 0.05));
      }

      &.tier-enterprise {
        border-color: rgba(251, 191, 36, 0.4);
        background: linear-gradient(135deg, rgba(251, 191, 36, 0.05), rgba(245, 158, 11, 0.05));
      }
    }

    .tier-card-header {
      margin-bottom: 1.25rem;
    }

    .tier-name-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.5rem 1rem;
      border-radius: 8px;
      font-size: 1rem;
      font-weight: 600;

      &.basic {
        background: rgba(156, 163, 175, 0.2);
        color: #9ca3af;
        border: 1px solid rgba(156, 163, 175, 0.3);
      }

      &.premium {
        background: linear-gradient(135deg, rgba(167, 139, 250, 0.2), rgba(139, 92, 246, 0.2));
        color: #a78bfa;
        border: 1px solid rgba(167, 139, 250, 0.4);
      }

      &.enterprise {
        background: linear-gradient(135deg, rgba(251, 191, 36, 0.2), rgba(245, 158, 11, 0.2));
        color: #fbbf24;
        border: 1px solid rgba(251, 191, 36, 0.4);
      }
    }

    .tier-features-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 1rem;
      margin-bottom: 1.25rem;
      padding-bottom: 1.25rem;
      border-bottom: 1px solid rgba(192, 132, 252, 0.1);
    }

    .feature-item {
      text-align: center;

      .feature-value {
        display: block;
        font-size: 1.5rem;
        font-weight: 600;
        color: #e6d7ff;
        line-height: 1.2;
      }

      .feature-label {
        display: block;
        font-size: 0.75rem;
        color: #8e7fa5;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        margin-top: 0.25rem;
      }
    }

    .tier-feature-list {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 0.75rem;
    }

    .feature-check {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 0.9rem;
      color: #6b5b7a;

      svg {
        flex-shrink: 0;
      }

      &.enabled {
        color: #4ade80;
      }
    }

    .upgrade-prompt {
      margin-top: 1.25rem;
      padding-top: 1.25rem;
      border-top: 1px solid rgba(192, 132, 252, 0.1);
      text-align: center;
    }

    .upgrade-link {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      color: #c084fc;
      text-decoration: none;
      font-size: 0.9rem;
      font-weight: 500;
      transition: all 0.2s ease;

      svg {
        transform: rotate(180deg);
      }

      &:hover {
        color: #e6d7ff;
        text-decoration: underline;
      }
    }

    /* Responsive */
    @media (max-width: 768px) {
      .settings-container {
        padding: 5rem 1rem 1rem 1rem;
      }

      h1 {
        font-size: 2rem;
      }

      .tabs-nav {
        padding: 0 0.5rem;
      }

      .tab-button {
        padding: 0.875rem 1rem;
        font-size: 0.85rem;

        span {
          display: none;
        }

        svg {
          margin: 0;
        }
      }

      .tab-panel {
        padding: 1.5rem;
      }

      .info-grid {
        grid-template-columns: 1fr;
        gap: 1rem;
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

      .add-category-form .form-row {
        flex-direction: column;
      }

      .add-category-form .btn-add {
        width: 100%;
      }

      .tier-progress {
        flex-wrap: wrap;
        gap: 0.5rem;
      }

      .tier-connector {
        display: none;
      }

      .tier-step {
        flex: 1;
        min-width: 80px;
      }

      .tier-features-grid {
        grid-template-columns: repeat(3, 1fr);
        gap: 0.5rem;
      }

      .feature-item .feature-value {
        font-size: 1.25rem;
      }

      .tier-feature-list {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class TenantSettingsComponent implements OnInit {
  private fb = inject(FormBuilder);
  private auth = inject(Auth);
  private authService = inject(AuthService);
  private tenantService = inject(TenantService);
  private themeService = inject(ThemeService);
  private analytics = inject(AnalyticsService);
  domainService = inject(DomainManagementService);
  categoryService = inject(GalleryCategoryService);

  // Portfolio layout settings component reference
  portfolioLayoutSettings = viewChild<PortfolioLayoutSettingsComponent>('portfolioLayoutSettings');

  // Tab state
  activeTab = signal<SettingsTab>('account');

  changingPassword = signal(false);
  passwordError = signal('');
  passwordSuccess = signal('');
  domainError = signal('');

  // Category management state
  categorySuccess = signal('');
  editingCategoryId = signal<string | null>(null);
  editingCategoryName = '';
  categories = this.categoryService.categories;

  // Portfolio layout state
  portfolioLayoutError = signal('');
  portfolioLayoutSuccess = signal('');

  // Get current portfolio layout from theme
  currentPortfolioLayout = computed(() => {
    return this.themeService.currentTheme()?.portfolioLayout;
  });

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

  // Category form
  categoryForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(50)]]
  });

  ngOnInit() {
    this.analytics.trackPageView('tenant_settings');
    // Load categories
    this.categoryService.loadCategories();
  }

  setActiveTab(tab: SettingsTab) {
    this.activeTab.set(tab);
  }

  getTierFeatures(tier: 'basic' | 'premium' | 'enterprise') {
    return TIER_FEATURES[tier];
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

  // Category Management Methods

  /**
   * Add a new category
   */
  async addCategory(): Promise<void> {
    if (this.categoryForm.invalid) {
      this.categoryForm.markAllAsTouched();
      return;
    }

    this.categorySuccess.set('');
    const { name } = this.categoryForm.getRawValue();

    const result = await this.categoryService.addCategory(name);
    if (result) {
      this.categoryForm.reset();
      this.showCategorySuccess('Category added successfully');
      this.analytics.trackCustomEvent('gallery_category_added', { name });
    }
  }

  /**
   * Start editing a category
   */
  startEdit(category: GalleryCategory): void {
    this.editingCategoryId.set(category.id);
    this.editingCategoryName = category.name;
  }

  /**
   * Cancel editing
   */
  cancelEdit(): void {
    this.editingCategoryId.set(null);
    this.editingCategoryName = '';
  }

  /**
   * Save edited category
   */
  async saveCategory(id: string): Promise<void> {
    const trimmedName = this.editingCategoryName.trim();
    if (!trimmedName || trimmedName.length < 2) {
      return;
    }

    const success = await this.categoryService.updateCategory(id, { name: trimmedName });
    if (success) {
      this.cancelEdit();
      this.showCategorySuccess('Category updated');
      this.analytics.trackCustomEvent('gallery_category_updated', { id, name: trimmedName });
    }
  }

  /**
   * Toggle category active state
   */
  async toggleCategoryActive(category: GalleryCategory): Promise<void> {
    const success = await this.categoryService.toggleCategoryActive(category.id);
    if (success) {
      const action = category.isActive ? 'hidden' : 'shown';
      this.showCategorySuccess(`Category ${action}`);
      this.analytics.trackCustomEvent('gallery_category_toggled', {
        id: category.id,
        isActive: !category.isActive
      });
    }
  }

  /**
   * Delete a category
   */
  async deleteCategory(category: GalleryCategory): Promise<void> {
    if (category.isDefault) {
      return;
    }

    const confirmed = confirm(
      `Are you sure you want to delete the category "${category.name}"?\n\n` +
      `This will not affect existing galleries that use this category.`
    );

    if (confirmed) {
      const success = await this.categoryService.deleteCategory(category.id);
      if (success) {
        this.showCategorySuccess('Category deleted');
        this.analytics.trackCustomEvent('gallery_category_deleted', { id: category.id });
      }
    }
  }

  /**
   * Show category success message with auto-dismiss
   */
  private showCategorySuccess(message: string): void {
    this.categorySuccess.set(message);
    setTimeout(() => this.categorySuccess.set(''), 3000);
  }

  // Portfolio Layout Methods

  /**
   * Save portfolio layout settings
   */
  async savePortfolioLayout(layout: GalleryLayoutConfig): Promise<void> {
    const tenant = this.tenantInfo();
    if (!tenant) {
      this.portfolioLayoutError.set('No tenant found');
      return;
    }

    this.portfolioLayoutError.set('');
    this.portfolioLayoutSuccess.set('');

    try {
      await this.themeService.updateTheme(tenant.id, {
        portfolioLayout: layout
      });

      this.portfolioLayoutSuccess.set('Portfolio layout saved successfully');
      setTimeout(() => this.portfolioLayoutSuccess.set(''), 3000);

      this.analytics.trackCustomEvent('portfolio_layout_saved', {
        layoutType: layout.type,
        columns: layout.columns,
        spacing: layout.spacing,
        borderRadius: layout.borderRadius
      });

      // Notify the component that save is complete
      const settingsComponent = this.portfolioLayoutSettings();
      if (settingsComponent) {
        settingsComponent.onSaveComplete();
      }
    } catch (error: any) {
      console.error('Error saving portfolio layout:', error);
      this.portfolioLayoutError.set(error.message || 'Failed to save portfolio layout');

      // Notify the component that save failed
      const settingsComponent = this.portfolioLayoutSettings();
      if (settingsComponent) {
        settingsComponent.onSaveComplete();
      }
    }
  }
}
