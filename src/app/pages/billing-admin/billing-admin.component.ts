import { Component, OnInit, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PaymentService } from '../../services/payment.service';
import { TenantService } from '../../services/tenant.service';
import { Invoice, PRICING, TIER_INFO } from '../../models/payment.model';

@Component({
  selector: 'app-billing-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="settings-container">
      <div class="settings-header">
        <a routerLink="/gallery-admin" class="back-link">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M19 12H5"></path>
            <polyline points="12 19 5 12 12 5"></polyline>
          </svg>
          Back to Dashboard
        </a>
        <h1>Billing & Invoices</h1>
        <p class="subtitle">Manage your subscription and view payment history</p>
      </div>

      <div class="billing-sections">
        <!-- Payment Alert Banner -->
        @if (paymentService.hasPaymentIssue()) {
          <div class="alert alert-warning">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
              <line x1="12" y1="9" x2="12" y2="13"></line>
              <line x1="12" y1="17" x2="12.01" y2="17"></line>
            </svg>
            <div class="alert-content">
              <strong>Payment Issue</strong>
              <p>There's a problem with your payment. Please update your payment method to continue using all features.</p>
            </div>
            <button class="btn btn-warning" (click)="openBillingPortal()">Update Payment</button>
          </div>
        }

        <!-- Subscription Overview -->
        <section class="settings-section">
          <div class="section-header">
            <h2>Current Subscription</h2>
            @if (paymentService.isSubscriptionActive()) {
              <span class="status-badge active">
                @if (paymentService.isTrialing()) {
                  Trial
                } @else {
                  Active
                }
              </span>
            } @else {
              <span class="status-badge inactive">Inactive</span>
            }
          </div>

          <div class="subscription-card">
            <div class="plan-info">
              <div class="plan-header">
                <span class="plan-tier" [class]="'tier-' + paymentService.subscriptionTier()">
                  {{ tierInfo[paymentService.subscriptionTier()].name }}
                </span>
                <span class="plan-price">
                  @if (hasDiscount()) {
                    <span class="original-price">{{ pricing[paymentService.subscriptionTier()].monthlyDisplay }}</span>
                    <span class="discounted-price">{{ discountedPrice() }}/mo</span>
                  } @else {
                    {{ pricing[paymentService.subscriptionTier()].monthlyDisplay }}/mo
                  }
                </span>
              </div>
              <p class="plan-description">{{ tierInfo[paymentService.subscriptionTier()].description }}</p>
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

            <div class="plan-details">
              @if (paymentService.isTrialing()) {
                <div class="detail-row trial">
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"></circle>
                    <polyline points="12 6 12 12 16 14"></polyline>
                  </svg>
                  <div>
                    <span class="label">Trial ends</span>
                    <span class="value">{{ formatDate(paymentService.currentPeriodEnd()) }}</span>
                  </div>
                </div>
              } @else if (paymentService.isCanceledAtPeriodEnd()) {
                <div class="detail-row canceled">
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="15" y1="9" x2="9" y2="15"></line>
                    <line x1="9" y1="9" x2="15" y2="15"></line>
                  </svg>
                  <div>
                    <span class="label">Cancels on</span>
                    <span class="value">{{ formatDate(paymentService.currentPeriodEnd()) }}</span>
                  </div>
                </div>
              } @else if (paymentService.currentPeriodEnd()) {
                <div class="detail-row">
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                    <line x1="16" y1="2" x2="16" y2="6"></line>
                    <line x1="8" y1="2" x2="8" y2="6"></line>
                    <line x1="3" y1="10" x2="21" y2="10"></line>
                  </svg>
                  <div>
                    <span class="label">Next billing date</span>
                    <span class="value">{{ formatDate(paymentService.currentPeriodEnd()) }}</span>
                  </div>
                </div>
              }

              @if (paymentService.subscription()?.paymentMethodLast4) {
                <div class="detail-row">
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect>
                    <line x1="1" y1="10" x2="23" y2="10"></line>
                  </svg>
                  <div>
                    <span class="label">Payment method</span>
                    <span class="value">
                      {{ paymentService.subscription()?.paymentMethodBrand | titlecase }} ending in {{ paymentService.subscription()?.paymentMethodLast4 }}
                    </span>
                  </div>
                </div>
              }
            </div>

            <div class="plan-actions">
              @if (paymentService.isCanceledAtPeriodEnd()) {
                <button class="btn btn-primary" (click)="reactivateSubscription()" [disabled]="paymentService.loading()">
                  @if (paymentService.loading()) {
                    <span class="spinner"></span>
                  }
                  Reactivate Subscription
                </button>
              } @else {
                <button class="btn btn-secondary" (click)="openBillingPortal()" [disabled]="paymentService.loading()">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="3"></circle>
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
                  </svg>
                  Manage Billing
                </button>
              }
            </div>
          </div>
        </section>

        <!-- Upgrade Section -->
        @if (canUpgrade()) {
          <section class="settings-section">
            <h2>Upgrade Your Plan</h2>
            <p class="section-description">Unlock more features for your photography business</p>

            <div class="upgrade-options">
              @for (tier of availableUpgrades(); track tier) {
                <div class="upgrade-card" [class]="'tier-card-' + tier">
                  <div class="upgrade-header">
                    <span class="upgrade-tier">{{ tierInfo[tier].name }}</span>
                    <span class="upgrade-price">{{ pricing[tier].monthlyDisplay }}/mo</span>
                  </div>
                  <p class="upgrade-description">{{ tierInfo[tier].description }}</p>
                  <ul class="upgrade-features">
                    @for (feature of tierInfo[tier].features; track feature) {
                      <li>
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <polyline points="20 6 9 17 4 12"></polyline>
                        </svg>
                        {{ feature }}
                      </li>
                    }
                  </ul>
                  <button class="btn btn-upgrade" (click)="upgradeTo(tier)">
                    Upgrade to {{ tierInfo[tier].name }}
                  </button>
                </div>
              }
            </div>
          </section>
        }

        <!-- Invoice History -->
        <section class="settings-section">
          <h2>Invoice History</h2>
          <p class="section-description">
            View and download your past invoices
            @if (loadingInvoices()) {
              <span class="loading-text"> - Loading...</span>
            }
          </p>

          @if (invoices().length > 0) {
            <div class="invoices-table">
              <div class="table-header">
                <span>Date</span>
                <span>Description</span>
                <span>Amount</span>
                <span>Status</span>
                <span>Actions</span>
              </div>
              @for (invoice of invoices(); track invoice.id) {
                <div class="table-row">
                  <span class="date">{{ formatDate(invoice.createdAt) }}</span>
                  <span class="description">
                    {{ invoice.invoiceNumber || 'Invoice' }}
                  </span>
                  <span class="amount">{{ paymentService.formatAmount(invoice.amountPaid || invoice.amountDue, invoice.currency) }}</span>
                  <span class="status">
                    <span class="status-pill" [class]="'status-' + invoice.status">
                      {{ invoice.status | titlecase }}
                    </span>
                  </span>
                  <span class="actions">
                    @if (invoice.hostedInvoiceUrl) {
                      <a [href]="invoice.hostedInvoiceUrl" target="_blank" class="action-link" title="View Invoice">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                          <polyline points="15 3 21 3 21 9"></polyline>
                          <line x1="10" y1="14" x2="21" y2="3"></line>
                        </svg>
                      </a>
                    }
                    @if (invoice.invoicePdf) {
                      <a [href]="invoice.invoicePdf" target="_blank" class="action-link" title="Download PDF">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                          <polyline points="7 10 12 15 17 10"></polyline>
                          <line x1="12" y1="15" x2="12" y2="3"></line>
                        </svg>
                      </a>
                    }
                  </span>
                </div>
              }
            </div>
          } @else if (!loadingInvoices()) {
            <div class="empty-state">
              <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                <polyline points="14 2 14 8 20 8"></polyline>
                <line x1="16" y1="13" x2="8" y2="13"></line>
                <line x1="16" y1="17" x2="8" y2="17"></line>
              </svg>
              <p>No invoices yet</p>
              <span>Your payment history will appear here</span>
            </div>
          }
        </section>

        <!-- Cancel Subscription -->
        @if (paymentService.isSubscriptionActive() && !paymentService.isCanceledAtPeriodEnd()) {
          <section class="settings-section danger-zone">
            <h2>Cancel Subscription</h2>
            <p class="section-description">We're sorry to see you go</p>
            <div class="cancel-info">
              <p>If you cancel, your subscription will remain active until the end of your current billing period. You won't be charged again.</p>
              <button class="btn btn-danger" (click)="showCancelModal.set(true)">
                Cancel Subscription
              </button>
            </div>
          </section>
        }
      </div><!-- end billing-sections -->

      <!-- Cancel Modal -->
      @if (showCancelModal()) {
        <div class="modal-overlay" (click)="showCancelModal.set(false)">
          <div class="modal" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h3>Cancel Subscription?</h3>
              <button class="modal-close" (click)="showCancelModal.set(false)">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
            <div class="modal-body">
              <p>Your subscription will remain active until <strong>{{ formatDate(paymentService.currentPeriodEnd()) }}</strong>.</p>
              <p>After that, you'll lose access to admin features and your site will be limited.</p>
            </div>
            <div class="modal-actions">
              <button class="btn btn-secondary" (click)="showCancelModal.set(false)">Keep Subscription</button>
              <button class="btn btn-danger" (click)="cancelSubscription()" [disabled]="paymentService.loading()">
                @if (paymentService.loading()) {
                  <span class="spinner"></span>
                }
                Yes, Cancel
              </button>
            </div>
          </div>
        </div>
      }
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

    .back-link {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      color: #b8a9d1;
      text-decoration: none;
      font-size: 0.9rem;
      margin-bottom: 1rem;
      transition: color 0.2s ease;
    }

    .back-link:hover {
      color: #c084fc;
    }

    .back-link svg {
      transition: transform 0.2s ease;
    }

    .back-link:hover svg {
      transform: translateX(-3px);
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

    .billing-sections {
      display: flex;
      flex-direction: column;
      gap: 2rem;
    }

    .settings-section {
      background: rgba(30, 20, 40, 0.6);
      border: 1px solid rgba(192, 132, 252, 0.2);
      border-radius: 12px;
      padding: 2rem;
    }

    .settings-section h2 {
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

    /* Alert Banner */
    .alert {
      display: flex;
      align-items: center;
      gap: 1rem;
      padding: 1.25rem 1.5rem;
      border-radius: 12px;
      background: rgba(234, 179, 8, 0.1);
      border: 1px solid rgba(234, 179, 8, 0.3);
    }

    .alert svg {
      color: #facc15;
      flex-shrink: 0;
    }

    .alert-content {
      flex: 1;
    }

    .alert-content strong {
      display: block;
      color: #facc15;
      margin-bottom: 0.25rem;
    }

    .alert-content p {
      margin: 0;
      color: #b8a9d1;
      font-size: 0.9rem;
    }

    .btn-warning {
      background: #facc15;
      color: #000;
      white-space: nowrap;
    }

    .section-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 1.5rem;
    }

    .loading-text {
      color: #8e7fa5;
      font-size: 0.875rem;
    }

    .status-badge {
      padding: 0.4rem 0.8rem;
      border-radius: 6px;
      font-size: 0.9rem;
      font-weight: 500;
    }

    .status-badge.active {
      background: rgba(34, 197, 94, 0.2);
      color: #4ade80;
      border: 1px solid rgba(34, 197, 94, 0.4);
    }

    .status-badge.inactive {
      background: rgba(239, 68, 68, 0.2);
      color: #f87171;
      border: 1px solid rgba(239, 68, 68, 0.4);
    }

    /* Subscription Card */
    .subscription-card {
      display: grid;
      gap: 1.5rem;
      margin-top: 1.5rem;
    }

    .plan-info {
      padding-bottom: 1.5rem;
      border-bottom: 1px solid rgba(192, 132, 252, 0.15);
    }

    .plan-header {
      display: flex;
      align-items: center;
      gap: 1rem;
      margin-bottom: 0.5rem;
    }

    .plan-tier {
      font-size: 1.25rem;
      font-weight: 700;
      padding: 0.35rem 0.85rem;
      border-radius: 6px;
    }

    .plan-tier.tier-basic {
      background: rgba(59, 130, 246, 0.2);
      color: #60a5fa;
      border: 1px solid rgba(59, 130, 246, 0.4);
    }

    .plan-tier.tier-premium {
      background: rgba(192, 132, 252, 0.2);
      color: #c084fc;
      border: 1px solid rgba(192, 132, 252, 0.4);
    }

    .plan-tier.tier-enterprise {
      background: rgba(234, 179, 8, 0.2);
      color: #facc15;
      border: 1px solid rgba(234, 179, 8, 0.4);
    }

    .plan-price {
      color: #e6d7ff;
      font-size: 1.25rem;
      font-weight: 600;
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .original-price {
      color: #8e7fa5;
      text-decoration: line-through;
      font-size: 1rem;
      font-weight: 400;
    }

    .discounted-price {
      color: #4ade80;
      font-weight: 700;
    }

    .plan-description {
      color: #b8a9d1;
      margin: 0;
    }

    /* Discount Banner */
    .discount-banner {
      display: flex;
      align-items: flex-start;
      gap: 1rem;
      padding: 1rem 1.25rem;
      background: linear-gradient(135deg, rgba(34, 197, 94, 0.1), rgba(16, 185, 129, 0.1));
      border: 1px solid rgba(34, 197, 94, 0.3);
      border-radius: 10px;
      margin: 1rem 0;
    }

    .discount-banner-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 40px;
      height: 40px;
      background: rgba(34, 197, 94, 0.2);
      border-radius: 8px;
      flex-shrink: 0;
    }

    .discount-banner-icon svg {
      color: #4ade80;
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
      margin-bottom: 0.5rem;
    }

    .discount-name {
      font-weight: 600;
      color: #4ade80;
      font-size: 1rem;
    }

    .discount-amount-badge {
      display: inline-block;
      padding: 0.25rem 0.6rem;
      background: rgba(34, 197, 94, 0.2);
      border: 1px solid rgba(34, 197, 94, 0.4);
      border-radius: 4px;
      font-size: 0.8rem;
      font-weight: 600;
      color: #4ade80;
    }

    .discount-banner-details {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      flex-wrap: wrap;
    }

    .promo-code-badge {
      display: inline-block;
      padding: 0.2rem 0.5rem;
      background: rgba(192, 132, 252, 0.15);
      border: 1px solid rgba(192, 132, 252, 0.3);
      border-radius: 4px;
      font-size: 0.75rem;
      font-weight: 500;
      color: #c084fc;
      font-family: monospace;
    }

    .discount-duration {
      font-size: 0.85rem;
      color: #b8a9d1;
    }

    .plan-details {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    .detail-row {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      color: #b8a9d1;
    }

    .detail-row svg {
      flex-shrink: 0;
      color: #8e7fa5;
    }

    .detail-row .label {
      font-size: 0.875rem;
    }

    .detail-row .value {
      color: #e6d7ff;
      font-weight: 500;
      margin-left: 0.5rem;
    }

    .detail-row.trial svg,
    .detail-row.trial .label {
      color: #4ade80;
    }

    .detail-row.canceled svg,
    .detail-row.canceled .label {
      color: #f87171;
    }

    .plan-actions {
      display: flex;
      gap: 1rem;
      padding-top: 1rem;
      border-top: 1px solid rgba(192, 132, 252, 0.15);
    }

    /* Upgrade Cards */
    .upgrade-options {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 1.5rem;
    }

    .upgrade-card {
      background: rgba(15, 10, 25, 0.6);
      border-radius: 12px;
      padding: 1.5rem;
      border: 1px solid rgba(192, 132, 252, 0.15);
      transition: all 0.3s ease;
    }

    .upgrade-card:hover {
      border-color: rgba(192, 132, 252, 0.4);
      transform: translateY(-2px);
    }

    .upgrade-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.75rem;
    }

    .upgrade-tier {
      font-weight: 700;
      font-size: 1.1rem;
      color: #e6d7ff;
    }

    .upgrade-price {
      color: #c084fc;
      font-weight: 600;
    }

    .upgrade-description {
      color: #b8a9d1;
      font-size: 0.9rem;
      margin: 0 0 1rem;
    }

    .upgrade-features {
      list-style: none;
      padding: 0;
      margin: 0 0 1.5rem;
    }

    .upgrade-features li {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.375rem 0;
      font-size: 0.875rem;
      color: #b8a9d1;
    }

    .upgrade-features svg {
      color: #4ade80;
      flex-shrink: 0;
    }

    .btn-upgrade {
      width: 100%;
      background: linear-gradient(135deg, #c084fc, #9333ea);
      color: white;
    }

    .btn-upgrade:hover {
      box-shadow: 0 8px 25px rgba(192, 132, 252, 0.4);
    }

    /* Invoices Table */
    .invoices-table {
      border: 1px solid rgba(192, 132, 252, 0.15);
      border-radius: 8px;
      overflow: hidden;
    }

    .table-header,
    .table-row {
      display: grid;
      grid-template-columns: 120px 1fr 100px 100px 80px;
      gap: 1rem;
      padding: 0.875rem 1rem;
      align-items: center;
    }

    .table-header {
      background: rgba(15, 10, 25, 0.6);
      color: #8e7fa5;
      font-size: 0.75rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .table-row {
      border-top: 1px solid rgba(192, 132, 252, 0.1);
      font-size: 0.9rem;
    }

    .table-row .date {
      color: #b8a9d1;
    }

    .table-row .description {
      color: #e6d7ff;
    }

    .table-row .amount {
      color: #e6d7ff;
      font-weight: 500;
    }

    .status-pill {
      display: inline-block;
      padding: 0.25rem 0.5rem;
      border-radius: 4px;
      font-size: 0.75rem;
      font-weight: 600;
    }

    .status-pill.status-paid {
      background: rgba(34, 197, 94, 0.2);
      color: #4ade80;
    }

    .status-pill.status-open {
      background: rgba(59, 130, 246, 0.2);
      color: #60a5fa;
    }

    .status-pill.status-draft {
      background: rgba(156, 163, 175, 0.2);
      color: #9ca3af;
    }

    .status-pill.status-void,
    .status-pill.status-uncollectible {
      background: rgba(239, 68, 68, 0.2);
      color: #f87171;
    }

    .table-row .actions {
      display: flex;
      gap: 0.5rem;
    }

    .action-link {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      border-radius: 6px;
      color: #8e7fa5;
      background: rgba(192, 132, 252, 0.1);
      transition: all 0.2s;
      text-decoration: none;
    }

    .action-link:hover {
      color: #c084fc;
      background: rgba(192, 132, 252, 0.2);
    }

    /* Empty State */
    .empty-state {
      text-align: center;
      padding: 3rem 2rem;
      color: #8e7fa5;
    }

    .empty-state svg {
      opacity: 0.5;
      margin-bottom: 1rem;
      color: #8e7fa5;
    }

    .empty-state p {
      margin: 0;
      color: #e6d7ff;
      font-weight: 500;
    }

    .empty-state span {
      font-size: 0.875rem;
      color: #b8a9d1;
    }

    /* Danger Zone */
    .danger-zone {
      border-color: rgba(239, 68, 68, 0.3);
    }

    .danger-zone h2 {
      color: #f87171 !important;
    }

    .cancel-info {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1.5rem;
    }

    .cancel-info p {
      color: #b8a9d1;
      margin: 0;
      font-size: 0.9rem;
    }

    /* Buttons */
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      padding: 0.875rem 1.5rem;
      border-radius: 8px;
      font-weight: 500;
      font-size: 0.95rem;
      cursor: pointer;
      border: none;
      transition: all 0.3s ease;
    }

    .btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .btn-primary {
      background: linear-gradient(135deg, #c084fc, #9333ea);
      color: white;
    }

    .btn-primary:hover:not(:disabled) {
      transform: translateY(-2px);
      box-shadow: 0 8px 25px rgba(192, 132, 252, 0.4);
    }

    .btn-secondary {
      background: transparent;
      color: #c084fc;
      border: 1px solid rgba(192, 132, 252, 0.5);
    }

    .btn-secondary:hover:not(:disabled) {
      background: rgba(192, 132, 252, 0.1);
      border-color: #c084fc;
    }

    .btn-danger {
      background: rgba(239, 68, 68, 0.1);
      border: 1px solid rgba(239, 68, 68, 0.5);
      color: #f87171;
    }

    .btn-danger:hover:not(:disabled) {
      background: rgba(239, 68, 68, 0.2);
      border-color: #f87171;
    }

    .spinner {
      width: 18px;
      height: 18px;
      border: 2px solid rgba(255, 255, 255, 0.3);
      border-top-color: white;
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }

    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    /* Modal */
    .modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.8);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      padding: 1rem;
    }

    .modal {
      background: rgba(30, 20, 40, 0.95);
      border-radius: 12px;
      max-width: 420px;
      width: 100%;
      border: 1px solid rgba(192, 132, 252, 0.3);
    }

    .modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 1.25rem 1.5rem;
      border-bottom: 1px solid rgba(192, 132, 252, 0.15);
    }

    .modal-header h3 {
      margin: 0;
      font-size: 1.25rem;
      color: #e6d7ff;
    }

    .modal-close {
      background: none;
      border: none;
      color: #8e7fa5;
      cursor: pointer;
      padding: 0.25rem;
      transition: color 0.2s;
    }

    .modal-close:hover {
      color: #c084fc;
    }

    .modal-body {
      padding: 1.5rem;
    }

    .modal-body p {
      margin: 0 0 1rem;
      color: #b8a9d1;
    }

    .modal-body p strong {
      color: #e6d7ff;
    }

    .modal-body p:last-child {
      margin-bottom: 0;
    }

    .modal-actions {
      display: flex;
      gap: 0.75rem;
      justify-content: flex-end;
      padding: 1.25rem 1.5rem;
      border-top: 1px solid rgba(192, 132, 252, 0.15);
    }

    /* Responsive */
    @media (max-width: 768px) {
      .settings-container {
        padding: 5rem 1rem 1rem 1rem;
      }

      h1 {
        font-size: 2rem;
      }

      .settings-section {
        padding: 1.5rem;
      }

      .alert {
        flex-direction: column;
        text-align: center;
      }

      .table-header,
      .table-row {
        grid-template-columns: 1fr 1fr;
        gap: 0.5rem;
      }

      .table-header span:nth-child(2),
      .table-row .description {
        display: none;
      }

      .cancel-info {
        flex-direction: column;
        text-align: center;
      }

      .plan-actions {
        flex-direction: column;
      }

      .upgrade-options {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class BillingAdminComponent implements OnInit {
  paymentService = inject(PaymentService);
  private tenantService = inject(TenantService);

  invoices = signal<Invoice[]>([]);
  loadingInvoices = signal(false);
  showCancelModal = signal(false);
  private syncedOnce = false;

  tierInfo = TIER_INFO;
  pricing = PRICING;

  canUpgrade = computed(() => {
    const currentTier = this.paymentService.subscriptionTier();
    return currentTier !== 'enterprise';
  });

  availableUpgrades = computed(() => {
    const currentTier = this.paymentService.subscriptionTier();
    const tiers: ('basic' | 'premium' | 'enterprise')[] = ['basic', 'premium', 'enterprise'];
    const currentIndex = tiers.indexOf(currentTier);
    return tiers.slice(currentIndex + 1);
  });

  hasDiscount = computed(() => {
    const discount = this.paymentService.subscription()?.discount;
    return !!discount;
  });

  discountedPrice = computed(() => {
    const discount = this.paymentService.subscription()?.discount;
    const tier = this.paymentService.subscriptionTier();
    const basePrice = this.pricing[tier].monthly; // price in cents

    if (!discount) {
      return this.formatPrice(basePrice);
    }

    let discountedAmount = basePrice;

    if (discount.percentOff) {
      discountedAmount = basePrice * (1 - discount.percentOff / 100);
    } else if (discount.amountOff) {
      discountedAmount = Math.max(0, basePrice - discount.amountOff);
    }

    return this.formatPrice(Math.round(discountedAmount));
  });

  private formatPrice(cents: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(cents / 100);
  }

  async ngOnInit() {
    // Refresh tenant data to ensure we have the latest subscription info (including discounts)
    await this.tenantService.refreshTenant();
    this.loadInvoices();
  }

  loadInvoices() {
    const tenant = this.tenantService.currentTenant();
    if (!tenant?.id) return;

    this.loadingInvoices.set(true);
    this.paymentService.getInvoices(tenant.id, 20).subscribe({
      next: (invoices) => {
        if (invoices.length === 0 && !this.syncedOnce && tenant.stripe?.customerId) {
          // Auto-sync from Stripe if no invoices found
          this.syncedOnce = true;
          this.paymentService.syncInvoicesFromStripe(tenant.id).subscribe({
            next: (result) => {
              if (result.invoiceCount > 0) {
                // Reload after sync
                this.paymentService.getInvoices(tenant.id, 20).subscribe({
                  next: (syncedInvoices) => {
                    this.invoices.set(syncedInvoices);
                    this.loadingInvoices.set(false);
                  },
                  error: () => this.loadingInvoices.set(false)
                });
              } else {
                this.loadingInvoices.set(false);
              }
            },
            error: () => this.loadingInvoices.set(false)
          });
        } else {
          this.invoices.set(invoices);
          this.loadingInvoices.set(false);
        }
      },
      error: () => {
        this.loadingInvoices.set(false);
      }
    });
  }

  openBillingPortal() {
    const tenant = this.tenantService.currentTenant();
    if (!tenant?.id) return;
    this.paymentService.redirectToBillingPortal(tenant.id);
  }

  upgradeTo(tier: 'basic' | 'premium' | 'enterprise') {
    const tenant = this.tenantService.currentTenant();
    if (!tenant?.id) return;
    this.paymentService.redirectToCheckout(tenant.id, tier, 'month');
  }

  async cancelSubscription() {
    const tenant = this.tenantService.currentTenant();
    if (!tenant?.id) return;

    this.paymentService.cancelSubscription(tenant.id).subscribe({
      next: () => {
        this.showCancelModal.set(false);
        // Refresh tenant data
        this.tenantService.refreshTenant();
      },
      error: (err) => {
        console.error('Cancel error:', err);
      }
    });
  }

  async reactivateSubscription() {
    const tenant = this.tenantService.currentTenant();
    if (!tenant?.id) return;

    this.paymentService.reactivateSubscription(tenant.id).subscribe({
      next: () => {
        this.tenantService.refreshTenant();
      },
      error: (err) => {
        console.error('Reactivate error:', err);
      }
    });
  }

  formatDate(date: Date | { toDate: () => Date } | { _seconds: number } | null | undefined): string {
    if (!date) return 'N/A';

    let dateObj: Date;

    // Handle Firestore Timestamp with toDate() method
    if (typeof (date as any).toDate === 'function') {
      dateObj = (date as any).toDate();
    }
    // Handle serialized Firestore Timestamp from Cloud Functions ({_seconds, _nanoseconds})
    else if (typeof (date as any)._seconds === 'number') {
      dateObj = new Date((date as any)._seconds * 1000);
    }
    // Handle seconds-based timestamp (number)
    else if (typeof date === 'number') {
      dateObj = new Date(date * 1000);
    }
    // Handle Date object or ISO string
    else {
      dateObj = new Date(date as any);
    }

    // Validate the date
    if (isNaN(dateObj.getTime())) {
      return 'N/A';
    }

    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    }).format(dateObj);
  }
}
