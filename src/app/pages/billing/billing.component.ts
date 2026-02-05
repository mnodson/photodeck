import { Component, inject, signal, computed, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { PaymentService } from '../../services/payment.service';
import { TenantService } from '../../services/tenant.service';
import { AuthService } from '../../services/auth.service';
import { Invoice, PRICING, TIER_INFO, SubscriptionTier } from '../../models/payment.model';
import { BillingInterval, TIER_FEATURES } from '../../models/tenant.model';

@Component({
  selector: 'app-billing',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="billing-page">
      <!-- Floating Navigation -->
      <nav class="floating-nav">
        <div class="nav-brand">
          <span class="brand-icon">P</span>
          <span class="brand-text">PhotoDeck</span>
        </div>
        <div class="nav-actions">
          @if (authService.isSuperAdmin()) {
            <a routerLink="/super-admin" class="nav-btn" title="Super Admin">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 2L2 7l10 5 10-5-10-5z"></path>
                <path d="M2 17l10 5 10-5"></path>
                <path d="M2 12l10 5 10-5"></path>
              </svg>
            </a>
          }
          <div class="user-menu" (click)="toggleUserMenu()" [class.active]="userMenuOpen()">
            <div class="user-avatar">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
            </div>
            @if (userMenuOpen()) {
              <div class="user-dropdown" (click)="$event.stopPropagation()">
                <div class="dropdown-header">
                  <div class="user-email">{{ authService.currentUser()?.email }}</div>
                </div>
                <div class="dropdown-divider"></div>
                <button class="dropdown-item" (click)="signOut()">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                    <polyline points="16 17 21 12 16 7"></polyline>
                    <line x1="21" y1="12" x2="9" y2="12"></line>
                  </svg>
                  <span>Sign Out</span>
                </button>
              </div>
            }
          </div>
        </div>
      </nav>

      <div class="billing-content">
        <!-- New User: Set Up Payment -->
        @if (!paymentService.isSubscriptionActive() && !paymentService.hasPaymentIssue()) {
          <section class="setup-section">
            <div class="setup-card">
              <div class="setup-header">
                <div class="setup-icon">
                  <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect>
                    <line x1="1" y1="10" x2="23" y2="10"></line>
                  </svg>
                </div>
                <h2>Set Up Your Subscription</h2>
                <p>Enter your payment details to activate your photography website</p>
              </div>

              <div class="selected-plan">
                <div class="plan-label">Your Selected Plan</div>
                <div class="plan-name">
                  <span class="tier-badge" [class]="'tier-' + paymentService.subscriptionTier()">
                    {{ tierInfo[paymentService.subscriptionTier()].name }}
                  </span>
                </div>
                <div class="plan-price">
                  {{ pricing[paymentService.subscriptionTier()].monthlyDisplay }}
                  <span class="period">/month</span>
                </div>
                <p class="plan-description">{{ tierInfo[paymentService.subscriptionTier()].description }}</p>
              </div>

              <div class="plan-features">
                <h4>What's included:</h4>
                <div class="features-grid-compact">
                  @for (feature of currentFeatures(); track feature.name) {
                    @if (feature.enabled) {
                      <div class="feature-item">
                        <div class="feature-icon-wrapper" [class]="'icon-' + feature.icon">
                          @switch (feature.icon) {
                            @case ('galleries') {
                              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                                <circle cx="8.5" cy="8.5" r="1.5"></circle>
                                <polyline points="21 15 16 10 5 21"></polyline>
                              </svg>
                            }
                            @case ('storage') {
                              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <ellipse cx="12" cy="5" rx="9" ry="3"></ellipse>
                                <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"></path>
                                <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path>
                              </svg>
                            }
                            @case ('pages') {
                              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                                <polyline points="14 2 14 8 20 8"></polyline>
                                <line x1="16" y1="13" x2="8" y2="13"></line>
                                <line x1="16" y1="17" x2="8" y2="17"></line>
                              </svg>
                            }
                            @case ('domain') {
                              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <circle cx="12" cy="12" r="10"></circle>
                                <line x1="2" y1="12" x2="22" y2="12"></line>
                                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
                              </svg>
                            }
                            @case ('analytics') {
                              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <line x1="18" y1="20" x2="18" y2="10"></line>
                                <line x1="12" y1="20" x2="12" y2="4"></line>
                                <line x1="6" y1="20" x2="6" y2="14"></line>
                              </svg>
                            }
                            @case ('promotions') {
                              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                              </svg>
                            }
                          }
                        </div>
                        <div class="feature-text">
                          <span class="feature-name">{{ feature.name }}</span>
                          <span class="feature-value">{{ feature.value }}</span>
                        </div>
                      </div>
                    }
                  }
                </div>
              </div>

              <div class="trial-info">
                <div class="trial-badge">14-Day Free Trial</div>
                <p>Start your free trial today. You won't be charged until the trial ends.</p>
              </div>

              <button
                class="btn btn-primary btn-lg"
                (click)="startSubscription()"
                [disabled]="paymentService.loading()">
                @if (paymentService.loading()) {
                  <span class="spinner"></span>
                  Processing...
                } @else {
                  Enter Payment Details
                }
              </button>

              <p class="secure-note">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                </svg>
                Secure payment powered by Stripe
              </p>
            </div>
          </section>
        }

        <!-- Payment Issue Banner -->
        @if (paymentService.hasPaymentIssue()) {
          <section class="alert-section">
            <div class="alert alert-warning">
              <div class="alert-icon">!</div>
              <div class="alert-content">
                <strong>Payment Issue</strong>
                <p>
                  @switch (paymentService.paymentStatus()) {
                    @case ('past_due') {
                      Your payment is past due. Please update your payment method to avoid service interruption.
                    }
                    @case ('grace_period') {
                      Your account is in a grace period. Please update your payment method to continue service.
                    }
                    @case ('unpaid') {
                      Your subscription is unpaid. Please update your payment method to restore access.
                    }
                  }
                </p>
                <button class="btn btn-warning" (click)="openBillingPortal()">
                  Update Payment Method
                </button>
              </div>
            </div>
          </section>
        }

        <!-- Active Subscription -->
        @if (paymentService.isSubscriptionActive()) {
          <section class="subscription-section">
            <h2>Current Subscription</h2>
            <div class="subscription-card">
              <div class="subscription-header">
                <div class="subscription-tier">
                  <span class="tier-badge" [class]="'tier-' + paymentService.subscriptionTier()">
                    {{ tierInfo[paymentService.subscriptionTier()].name }}
                  </span>
                  @if (paymentService.isTrialing()) {
                    <span class="trial-badge-sm">Trial</span>
                  }
                  @if (paymentService.isCanceledAtPeriodEnd()) {
                    <span class="cancel-badge">Cancels Soon</span>
                  }
                </div>
                <div class="subscription-price">
                  {{ pricing[paymentService.subscriptionTier()].monthlyDisplay }}
                  <span class="period">/month</span>
                </div>
              </div>

              <!-- Active Discount Banner -->
              @if (hasDiscount()) {
                <div class="discount-banner">
                  <div class="discount-banner-icon">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path>
                      <line x1="7" y1="7" x2="7.01" y2="7"></line>
                    </svg>
                  </div>
                  <div class="discount-banner-content">
                    <div class="discount-banner-title">
                      <span class="discount-name">{{ paymentService.subscription()?.discount?.couponName }}</span>
                      <span class="discount-amount-badge">
                        @if (paymentService.subscription()?.discount?.percentOff) {
                          {{ paymentService.subscription()?.discount?.percentOff }}% off
                        } @else if (paymentService.subscription()?.discount?.amountOff) {
                          {{ paymentService.formatAmount(paymentService.subscription()?.discount?.amountOff || 0, paymentService.subscription()?.discount?.currency || 'usd') }} off
                        }
                      </span>
                    </div>
                    <div class="discount-banner-details">
                      @if (paymentService.subscription()?.discount?.promotionCode) {
                        <span class="promo-code-badge">{{ paymentService.subscription()?.discount?.promotionCode }}</span>
                      }
                      <span class="discount-duration">
                        @switch (paymentService.subscription()?.discount?.duration) {
                          @case ('forever') { Applied forever }
                          @case ('once') { One-time discount }
                          @case ('repeating') { {{ paymentService.subscription()?.discount?.durationInMonths }} months remaining }
                        }
                      </span>
                    </div>
                  </div>
                </div>
              }

              <div class="subscription-details">
                <div class="detail-item">
                  <span class="detail-label">Status</span>
                  <span class="detail-value status-badge" [class]="'status-' + (paymentService.subscription()?.subscriptionStatus || 'none')">
                    {{ formatStatus(paymentService.subscription()?.subscriptionStatus) }}
                  </span>
                </div>

                @if (paymentService.currentPeriodEnd()) {
                  <div class="detail-item">
                    <span class="detail-label">
                      {{ paymentService.isCanceledAtPeriodEnd() ? 'Access Until' : 'Next Billing Date' }}
                    </span>
                    <span class="detail-value">
                      {{ paymentService.currentPeriodEnd() | date:'mediumDate' }}
                    </span>
                  </div>
                }

                @if (paymentService.subscription()?.paymentMethodLast4) {
                  <div class="detail-item">
                    <span class="detail-label">Payment Method</span>
                    <span class="detail-value">
                      {{ paymentService.subscription()?.paymentMethodBrand | titlecase }}
                      •••• {{ paymentService.subscription()?.paymentMethodLast4 }}
                    </span>
                  </div>
                }
              </div>

              <div class="subscription-actions">
                @if (paymentService.isCanceledAtPeriodEnd()) {
                  <button class="btn btn-primary" (click)="reactivateSubscription()" [disabled]="paymentService.loading()">
                    Reactivate Subscription
                  </button>
                } @else {
                  <button class="btn btn-secondary" (click)="openBillingPortal()">
                    Manage Billing
                  </button>
                  <button class="btn btn-outline-danger" (click)="showCancelModal.set(true)">
                    Cancel Subscription
                  </button>
                }
              </div>
            </div>
          </section>

          <!-- Plan Features -->
          <section class="features-section">
            <h2>Your Plan Features</h2>
            <div class="features-grid">
              @for (feature of currentFeatures(); track feature.name) {
                <div class="feature-card" [class.enabled]="feature.enabled">
                  <span class="feature-icon">{{ feature.enabled ? '✓' : '✗' }}</span>
                  <div class="feature-info">
                    <span class="feature-name">{{ feature.name }}</span>
                    <span class="feature-value">{{ feature.value }}</span>
                  </div>
                </div>
              }
            </div>
          </section>

          <!-- Invoice History -->
          <section class="invoices-section">
            <h2>Invoice History</h2>
            @if (loadingInvoices()) {
              <div class="loading-state">Loading invoices...</div>
            } @else if (invoices().length === 0) {
              <div class="empty-state">
                <p>No invoices yet. Your first invoice will appear here after your trial ends.</p>
              </div>
            } @else {
              <div class="invoices-list">
                @for (invoice of invoices(); track invoice.id) {
                  <div class="invoice-row">
                    <div class="invoice-info">
                      <span class="invoice-number">{{ invoice.invoiceNumber || 'Invoice' }}</span>
                      <span class="invoice-date">{{ formatDate(invoice.createdAt) | date:'mediumDate' }}</span>
                    </div>
                    <div class="invoice-amount">
                      {{ paymentService.formatAmount(invoice.amountDue, invoice.currency) }}
                    </div>
                    <div class="invoice-status">
                      <span class="status-pill" [class]="'status-' + invoice.status">
                        {{ invoice.status | titlecase }}
                      </span>
                    </div>
                    <div class="invoice-actions">
                      @if (invoice.hostedInvoiceUrl) {
                        <a [href]="invoice.hostedInvoiceUrl" target="_blank" class="btn btn-sm">View</a>
                      }
                      @if (invoice.invoicePdf) {
                        <a [href]="invoice.invoicePdf" target="_blank" class="btn btn-sm">PDF</a>
                      }
                    </div>
                  </div>
                }
              </div>
            }
          </section>
        }
      </div>

      <!-- Cancel Modal -->
      @if (showCancelModal()) {
        <div class="modal-overlay" (click)="showCancelModal.set(false)">
          <div class="modal" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h3>Cancel Subscription</h3>
              <button class="close-btn" (click)="showCancelModal.set(false)">&times;</button>
            </div>
            <div class="modal-body">
              <p>Are you sure you want to cancel your subscription?</p>
              <p class="text-muted">
                You'll continue to have access until {{ paymentService.currentPeriodEnd() | date:'mediumDate' }}.
                You can reactivate anytime before then.
              </p>
            </div>
            <div class="modal-footer">
              <button class="btn btn-secondary" (click)="showCancelModal.set(false)">
                Keep Subscription
              </button>
              <button
                class="btn btn-danger"
                (click)="cancelSubscription()"
                [disabled]="paymentService.loading()">
                Cancel Subscription
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .billing-page {
      max-width: 800px;
      margin: 0 auto;
      padding: 2rem;
      min-height: 100vh;
    }

    /* Floating Navigation */
    .floating-nav {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1rem 2rem;
      background: rgba(17, 17, 17, 0.95);
      backdrop-filter: blur(10px);
      z-index: 100;
    }

    .nav-brand {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }

    .brand-icon {
      width: 32px;
      height: 32px;
      background: linear-gradient(135deg, #7c3aed, #6d28d9);
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 1.1rem;
      color: white;
    }

    .brand-text {
      font-weight: 600;
      font-size: 1.1rem;
      color: var(--text-light);
    }

    .nav-actions {
      display: flex;
      align-items: center;
      gap: 1rem;
    }

    .nav-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 40px;
      height: 40px;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.05);
      color: var(--text-muted);
      transition: all 0.2s;
      text-decoration: none;
    }

    .nav-btn:hover {
      background: rgba(255, 255, 255, 0.1);
      color: var(--text-light);
    }

    .user-menu {
      position: relative;
      cursor: pointer;
    }

    .user-avatar {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.05);
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--text-muted);
      transition: all 0.2s;
    }

    .user-menu:hover .user-avatar,
    .user-menu.active .user-avatar {
      background: rgba(255, 255, 255, 0.1);
      color: var(--text-light);
    }

    .user-dropdown {
      position: absolute;
      top: calc(100% + 8px);
      right: 0;
      background: var(--dark-surface);
      border-radius: 12px;
      min-width: 220px;
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.4);
      overflow: hidden;
    }

    .dropdown-header {
      padding: 1rem 1.25rem;
    }

    .user-email {
      font-size: 0.875rem;
      color: var(--text-light);
      word-break: break-all;
    }

    .dropdown-divider {
      height: 1px;
      background: var(--dark-surface-alt);
    }

    .dropdown-item {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      width: 100%;
      padding: 0.875rem 1.25rem;
      background: none;
      border: none;
      color: var(--text-muted);
      font-size: 0.9rem;
      cursor: pointer;
      transition: all 0.15s;
      text-align: left;
    }

    .dropdown-item:hover {
      background: rgba(255, 255, 255, 0.05);
      color: var(--text-light);
    }

    .billing-content {
      display: flex;
      flex-direction: column;
      gap: 3rem;
      padding-top: 80px;
    }

    /* Setup Section (New Users) */
    .setup-section {
      display: flex;
      justify-content: center;
    }

    .setup-card {
      background: var(--dark-surface);
      border-radius: 16px;
      padding: 3rem;
      max-width: 480px;
      width: 100%;
      text-align: center;
    }

    .setup-header {
      margin-bottom: 2rem;
    }

    .setup-icon {
      color: var(--primary-purple);
      margin-bottom: 1.5rem;
    }

    .setup-header h2 {
      font-size: 1.5rem;
      margin-bottom: 0.5rem;
    }

    .setup-header p {
      color: var(--text-muted);
    }

    .selected-plan {
      background: var(--dark-bg);
      border-radius: 12px;
      padding: 1.5rem;
      margin-bottom: 2rem;
    }

    .plan-label {
      font-size: 0.75rem;
      text-transform: uppercase;
      color: var(--text-muted);
      margin-bottom: 0.75rem;
    }

    .plan-name {
      margin-bottom: 0.5rem;
    }

    .tier-badge {
      display: inline-block;
      padding: 0.375rem 1rem;
      border-radius: 6px;
      font-weight: 600;
      font-size: 1rem;
      text-transform: capitalize;
    }

    .tier-basic { background: #4b5563; color: white; }
    .tier-premium { background: #7c3aed; color: white; }
    .tier-enterprise { background: #059669; color: white; }

    .plan-price {
      font-size: 2rem;
      font-weight: 700;
      margin-bottom: 0.5rem;
    }

    .plan-price .period {
      font-size: 1rem;
      font-weight: 400;
      color: var(--text-muted);
    }

    .plan-description {
      color: var(--text-muted);
      font-size: 0.9rem;
      margin: 0;
    }

    .plan-features {
      text-align: left;
      margin-bottom: 2rem;
    }

    .plan-features h4 {
      font-size: 0.875rem;
      font-weight: 600;
      margin-bottom: 1.25rem;
      color: var(--text-muted);
    }

    .features-grid-compact {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 1rem;
    }

    .feature-item {
      display: flex;
      align-items: center;
      gap: 0.875rem;
      padding: 0.875rem;
      background: var(--dark-bg);
      border-radius: 10px;
      transition: all 0.2s;
    }

    .feature-item:hover {
      background: rgba(255, 255, 255, 0.03);
    }

    .feature-icon-wrapper {
      width: 40px;
      height: 40px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .feature-icon-wrapper.icon-galleries {
      background: rgba(59, 130, 246, 0.15);
      color: #3b82f6;
    }

    .feature-icon-wrapper.icon-storage {
      background: rgba(16, 185, 129, 0.15);
      color: #10b981;
    }

    .feature-icon-wrapper.icon-pages {
      background: rgba(249, 115, 22, 0.15);
      color: #f97316;
    }

    .feature-icon-wrapper.icon-domain {
      background: rgba(139, 92, 246, 0.15);
      color: #8b5cf6;
    }

    .feature-icon-wrapper.icon-analytics {
      background: rgba(236, 72, 153, 0.15);
      color: #ec4899;
    }

    .feature-icon-wrapper.icon-promotions {
      background: rgba(245, 158, 11, 0.15);
      color: #f59e0b;
    }

    .feature-text {
      display: flex;
      flex-direction: column;
      gap: 0.125rem;
      min-width: 0;
    }

    .feature-name {
      font-size: 0.75rem;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 0.025em;
    }

    .feature-value {
      font-size: 0.95rem;
      font-weight: 600;
      color: var(--text-light);
    }

    .trial-info {
      background: rgba(34, 197, 94, 0.1);
      border: 1px solid rgba(34, 197, 94, 0.2);
      border-radius: 8px;
      padding: 1rem;
      margin-bottom: 2rem;
    }

    .trial-badge {
      display: inline-block;
      background: #22c55e;
      color: white;
      padding: 0.25rem 0.75rem;
      border-radius: 4px;
      font-size: 0.75rem;
      font-weight: 600;
      margin-bottom: 0.5rem;
    }

    .trial-info p {
      color: var(--text-muted);
      font-size: 0.875rem;
      margin: 0;
    }

    .btn-lg {
      width: 100%;
      padding: 1rem 2rem;
      font-size: 1.1rem;
    }

    .secure-note {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      margin-top: 1.5rem;
      color: var(--text-muted);
      font-size: 0.8rem;
    }

    /* Alert Section */
    .alert-section {
      margin-bottom: 1rem;
    }

    .alert {
      display: flex;
      gap: 1rem;
      padding: 1.5rem;
      border-radius: 12px;
    }

    .alert-warning {
      background: rgba(255, 193, 7, 0.1);
      border: 1px solid rgba(255, 193, 7, 0.3);
    }

    .alert-icon {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: #ffc107;
      color: #000;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: bold;
      font-size: 1.25rem;
      flex-shrink: 0;
    }

    .alert-content strong {
      display: block;
      margin-bottom: 0.5rem;
    }

    .alert-content p {
      margin-bottom: 1rem;
      color: var(--text-muted);
    }

    /* Subscription Section */
    .subscription-section h2,
    .features-section h2,
    .invoices-section h2 {
      font-size: 1.25rem;
      font-weight: 600;
      margin-bottom: 1.5rem;
    }

    .subscription-card {
      background: var(--dark-surface);
      border-radius: 12px;
      padding: 2rem;
    }

    .subscription-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 1.5rem;
      padding-bottom: 1.5rem;
      border-bottom: 1px solid var(--dark-surface-alt);
    }

    /* Discount Banner */
    .discount-banner {
      display: flex;
      align-items: flex-start;
      gap: 1rem;
      background: linear-gradient(135deg, rgba(34, 197, 94, 0.1), rgba(34, 197, 94, 0.05));
      border: 1px solid rgba(34, 197, 94, 0.3);
      border-radius: 10px;
      padding: 1rem 1.25rem;
      margin-bottom: 1.5rem;
    }

    .discount-banner-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 40px;
      height: 40px;
      background: rgba(34, 197, 94, 0.2);
      border-radius: 10px;
      color: #22c55e;
      flex-shrink: 0;
    }

    .discount-banner-content {
      flex: 1;
      min-width: 0;
    }

    .discount-banner-title {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      flex-wrap: wrap;
      margin-bottom: 0.375rem;
    }

    .discount-name {
      font-weight: 600;
      color: var(--text-light);
      font-size: 1rem;
    }

    .discount-amount-badge {
      display: inline-block;
      background: #22c55e;
      color: white;
      padding: 0.25rem 0.625rem;
      border-radius: 4px;
      font-size: 0.75rem;
      font-weight: 600;
    }

    .discount-banner-details {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      flex-wrap: wrap;
    }

    .promo-code-badge {
      font-family: monospace;
      background: rgba(124, 58, 237, 0.2);
      color: #a78bfa;
      padding: 0.25rem 0.5rem;
      border-radius: 4px;
      font-size: 0.75rem;
      font-weight: 500;
    }

    .discount-duration {
      font-size: 0.8rem;
      color: var(--text-muted);
    }

    .subscription-tier {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }

    .trial-badge-sm {
      background: rgba(255, 193, 7, 0.2);
      color: #ffc107;
      padding: 0.25rem 0.5rem;
      border-radius: 4px;
      font-size: 0.75rem;
      font-weight: 600;
    }

    .cancel-badge {
      background: rgba(239, 68, 68, 0.2);
      color: #ef4444;
      padding: 0.25rem 0.5rem;
      border-radius: 4px;
      font-size: 0.75rem;
      font-weight: 600;
    }

    .subscription-price {
      font-size: 1.5rem;
      font-weight: 700;
    }

    .subscription-price .period {
      font-size: 0.875rem;
      font-weight: 400;
      color: var(--text-muted);
    }

    .subscription-details {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 1.5rem;
      margin-bottom: 2rem;
    }

    .detail-item {
      display: flex;
      flex-direction: column;
      gap: 0.375rem;
    }

    .detail-label {
      font-size: 0.75rem;
      text-transform: uppercase;
      color: var(--text-muted);
    }

    .detail-value {
      font-weight: 500;
    }

    .status-badge {
      display: inline-block;
      padding: 0.25rem 0.5rem;
      border-radius: 4px;
      font-size: 0.8rem;
    }

    .status-active { background: rgba(34, 197, 94, 0.2); color: #22c55e; }
    .status-trialing { background: rgba(255, 193, 7, 0.2); color: #ffc107; }
    .status-past_due { background: rgba(249, 115, 22, 0.2); color: #f97316; }
    .status-canceled { background: rgba(239, 68, 68, 0.2); color: #ef4444; }

    .subscription-actions {
      display: flex;
      gap: 1rem;
      flex-wrap: wrap;
    }

    /* Features Section */
    .features-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 1rem;
    }

    .feature-card {
      display: flex;
      align-items: center;
      gap: 1rem;
      background: var(--dark-surface);
      padding: 1rem 1.25rem;
      border-radius: 8px;
    }

    .feature-card.enabled .feature-icon {
      color: #22c55e;
    }

    .feature-card:not(.enabled) {
      opacity: 0.5;
    }

    .feature-card:not(.enabled) .feature-icon {
      color: #ef4444;
    }

    .feature-icon {
      font-size: 1.25rem;
    }

    .feature-info {
      display: flex;
      flex-direction: column;
    }

    .feature-name {
      font-size: 0.875rem;
      color: var(--text-muted);
    }

    .feature-value {
      font-weight: 600;
    }

    /* Invoices Section */
    .invoices-list {
      background: var(--dark-surface);
      border-radius: 12px;
      overflow: hidden;
    }

    .invoice-row {
      display: grid;
      grid-template-columns: 2fr 1fr 1fr auto;
      gap: 1rem;
      align-items: center;
      padding: 1.25rem 1.5rem;
      border-bottom: 1px solid var(--dark-surface-alt);
    }

    .invoice-row:last-child {
      border-bottom: none;
    }

    .invoice-info {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }

    .invoice-number {
      font-weight: 500;
    }

    .invoice-date {
      font-size: 0.8rem;
      color: var(--text-muted);
    }

    .invoice-amount {
      font-weight: 600;
    }

    .status-pill {
      display: inline-block;
      padding: 0.25rem 0.75rem;
      border-radius: 9999px;
      font-size: 0.75rem;
      font-weight: 500;
    }

    .status-pill.status-paid { background: rgba(34, 197, 94, 0.2); color: #22c55e; }
    .status-pill.status-open { background: rgba(59, 130, 246, 0.2); color: #3b82f6; }
    .status-pill.status-void { background: rgba(107, 114, 128, 0.2); color: #6b7280; }

    .invoice-actions {
      display: flex;
      gap: 0.5rem;
    }

    .loading-state,
    .empty-state {
      background: var(--dark-surface);
      border-radius: 12px;
      padding: 3rem;
      text-align: center;
      color: var(--text-muted);
    }

    /* Modal */
    .modal-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.75);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      padding: 1rem;
    }

    .modal {
      background: var(--dark-surface);
      border-radius: 12px;
      max-width: 420px;
      width: 100%;
    }

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1.5rem;
      border-bottom: 1px solid var(--dark-surface-alt);
    }

    .modal-header h3 {
      margin: 0;
      font-size: 1.125rem;
    }

    .close-btn {
      background: none;
      border: none;
      font-size: 1.5rem;
      color: var(--text-muted);
      cursor: pointer;
      line-height: 1;
    }

    .modal-body {
      padding: 1.5rem;
    }

    .modal-body p {
      margin: 0 0 1rem;
    }

    .modal-body p:last-child {
      margin-bottom: 0;
    }

    .modal-footer {
      display: flex;
      justify-content: flex-end;
      gap: 0.75rem;
      padding: 1.5rem;
      border-top: 1px solid var(--dark-surface-alt);
    }

    /* Buttons */
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      padding: 0.625rem 1.25rem;
      border-radius: 8px;
      border: none;
      cursor: pointer;
      font-weight: 500;
      font-size: 0.9rem;
      transition: all 0.2s;
      text-decoration: none;
    }

    .btn-sm {
      padding: 0.375rem 0.75rem;
      font-size: 0.8rem;
      border-radius: 6px;
      background: var(--dark-surface-alt);
      color: var(--text-light);
    }

    .btn-sm:hover {
      background: var(--dark-bg);
    }

    .btn-primary {
      background: linear-gradient(135deg, #7c3aed, #6d28d9);
      color: white;
    }

    .btn-primary:hover:not(:disabled) {
      transform: translateY(-1px);
      box-shadow: 0 4px 12px rgba(124, 58, 237, 0.4);
    }

    .btn-secondary {
      background: var(--dark-surface-alt);
      color: var(--text-light);
    }

    .btn-secondary:hover:not(:disabled) {
      background: var(--dark-bg);
    }

    .btn-outline-danger {
      background: transparent;
      border: 1px solid rgba(239, 68, 68, 0.5);
      color: #ef4444;
    }

    .btn-outline-danger:hover:not(:disabled) {
      background: rgba(239, 68, 68, 0.1);
    }

    .btn-warning {
      background: #ffc107;
      color: #000;
    }

    .btn-danger {
      background: #ef4444;
      color: white;
    }

    .btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .spinner {
      width: 18px;
      height: 18px;
      border: 2px solid rgba(255, 255, 255, 0.3);
      border-top-color: white;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    .text-muted {
      color: var(--text-muted);
    }

    @media (max-width: 640px) {
      .billing-page {
        padding: 1rem;
      }

      .floating-nav {
        padding: 0.875rem 1rem;
      }

      .brand-text {
        display: none;
      }

      .setup-card {
        padding: 1.5rem;
      }

      .features-grid-compact {
        grid-template-columns: 1fr;
      }

      .subscription-header {
        flex-direction: column;
        gap: 1rem;
      }

      .invoice-row {
        grid-template-columns: 1fr 1fr;
        gap: 0.75rem;
      }

      .invoice-info {
        grid-column: span 2;
      }
    }
  `]
})
export class BillingComponent implements OnInit {
  paymentService = inject(PaymentService);
  authService = inject(AuthService);
  private tenantService = inject(TenantService);
  private router = inject(Router);

  invoices = signal<Invoice[]>([]);
  loadingInvoices = signal(false);
  showCancelModal = signal(false);
  userMenuOpen = signal(false);

  tierInfo = TIER_INFO;
  pricing = PRICING;
  tierFeatures = TIER_FEATURES;

  // Debug: Check if discount data is available
  hasDiscount = computed(() => {
    const subscription = this.paymentService.subscription();
    const discount = subscription?.discount;
    console.log('Billing discount check:', {
      hasSubscription: !!subscription,
      subscriptionStatus: subscription?.subscriptionStatus,
      discount,
    });
    return !!discount;
  });

  currentFeatures = computed(() => {
    const tier = this.paymentService.subscriptionTier();
    const features = TIER_FEATURES[tier];
    return [
      { name: 'Galleries', value: features.maxGalleries.toString(), enabled: true, icon: 'galleries' },
      { name: 'Storage', value: `${features.maxStorageGB}GB`, enabled: true, icon: 'storage' },
      { name: 'Pages', value: features.maxPages.toString(), enabled: true, icon: 'pages' },
      { name: 'Custom Domain', value: features.customDomain ? 'Included' : 'Not included', enabled: features.customDomain, icon: 'domain' },
      { name: 'Analytics', value: features.analyticsEnabled ? 'Included' : 'Not included', enabled: features.analyticsEnabled, icon: 'analytics' },
      { name: 'Promotions', value: features.promotionsEnabled ? 'Included' : 'Not included', enabled: features.promotionsEnabled, icon: 'promotions' },
    ];
  });

  toggleUserMenu() {
    this.userMenuOpen.update(open => !open);
  }

  async signOut() {
    await this.authService.signOut();
    this.userMenuOpen.set(false);
    this.router.navigate(['/login']);
  }

  async ngOnInit() {
    // Refresh tenant data to ensure we have the latest subscription info (including discounts)
    const refreshedTenant = await this.tenantService.refreshTenant();

    console.log('Billing ngOnInit - Tenant refreshed:', {
      tenantId: refreshedTenant?.id,
      stripeData: refreshedTenant?.stripe,
      hasDiscount: !!refreshedTenant?.stripe?.discount,
      discount: refreshedTenant?.stripe?.discount,
    });

    if (this.paymentService.isSubscriptionActive()) {
      this.loadInvoices();
    }
  }

  loadInvoices() {
    const tenant = this.tenantService.currentTenant();
    if (!tenant?.id) return;

    this.loadingInvoices.set(true);
    this.paymentService.getInvoices(tenant.id).subscribe({
      next: (invoices) => {
        this.invoices.set(invoices);
        this.loadingInvoices.set(false);
      },
      error: () => {
        this.loadingInvoices.set(false);
      },
    });
  }

  formatStatus(status?: string): string {
    if (!status) return 'No subscription';
    return status.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
  }

  formatDate(date: any): Date {
    if (!date) return new Date();
    if (typeof date.toDate === 'function') {
      return date.toDate();
    }
    return new Date(date);
  }

  startSubscription() {
    const tenant = this.tenantService.currentTenant();
    if (!tenant?.id) return;

    // Use the tenant's pre-selected tier
    const tier = tenant.subscriptionTier || 'basic';
    this.paymentService.redirectToCheckout(tenant.id, tier, 'month');
  }

  openBillingPortal() {
    const tenant = this.tenantService.currentTenant();
    if (!tenant?.id) return;
    this.paymentService.redirectToBillingPortal(tenant.id);
  }

  cancelSubscription() {
    const tenant = this.tenantService.currentTenant();
    if (!tenant?.id) return;

    this.paymentService.cancelSubscription(tenant.id).subscribe({
      next: () => {
        this.showCancelModal.set(false);
        window.location.reload();
      },
      error: (err) => {
        console.error('Cancel error:', err);
      },
    });
  }

  reactivateSubscription() {
    const tenant = this.tenantService.currentTenant();
    if (!tenant?.id) return;

    this.paymentService.reactivateSubscription(tenant.id).subscribe({
      next: () => {
        window.location.reload();
      },
      error: (err) => {
        console.error('Reactivate error:', err);
      },
    });
  }
}
