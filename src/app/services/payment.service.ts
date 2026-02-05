import { Injectable, inject, signal, computed } from '@angular/core';
import { Functions, httpsCallable } from '@angular/fire/functions';
import { Observable, from, map, catchError, of } from 'rxjs';
import { TenantService } from './tenant.service';
import {
  SubscriptionTier,
  Invoice,
  SubscriptionDetails,
  CheckoutResponse,
  BillingPortalResponse,
  InvoicesResponse,
  PRICING,
} from '../models/payment.model';
import { BillingInterval } from '../models/tenant.model';

@Injectable({ providedIn: 'root' })
export class PaymentService {
  private functions = inject(Functions);
  private tenantService = inject(TenantService);

  // Loading and error state
  loading = signal(false);
  error = signal<string | null>(null);

  // Derived subscription state from current tenant
  subscription = computed(() => {
    const tenant = this.tenantService.currentTenant();
    return tenant?.stripe ?? null;
  });

  subscriptionTier = computed(() => {
    const tenant = this.tenantService.currentTenant();
    return tenant?.subscriptionTier ?? 'basic';
  });

  paymentStatus = computed(() => {
    const tenant = this.tenantService.currentTenant();
    return tenant?.paymentStatus ?? 'current';
  });

  isSubscriptionActive = computed(() => {
    const sub = this.subscription();
    return sub?.subscriptionStatus === 'active' || sub?.subscriptionStatus === 'trialing';
  });

  isTrialing = computed(() => {
    const sub = this.subscription();
    return sub?.subscriptionStatus === 'trialing';
  });

  isCanceledAtPeriodEnd = computed(() => {
    const sub = this.subscription();
    return sub?.cancelAtPeriodEnd === true;
  });

  hasPaymentIssue = computed(() => {
    const status = this.paymentStatus();
    return status === 'past_due' || status === 'grace_period' || status === 'unpaid';
  });

  currentPeriodEnd = computed(() => {
    const sub = this.subscription();
    if (!sub?.currentPeriodEnd) return null;
    // Convert Firestore Timestamp to Date if needed
    if (typeof (sub.currentPeriodEnd as any).toDate === 'function') {
      return (sub.currentPeriodEnd as any).toDate();
    }
    return sub.currentPeriodEnd as Date;
  });

  /**
   * Create a checkout session and get the URL
   */
  createCheckout(
    tenantId: string,
    tier: SubscriptionTier,
    interval: BillingInterval
  ): Observable<string> {
    this.loading.set(true);
    this.error.set(null);

    const createCheckoutSession = httpsCallable<
      { tenantId: string; tier: SubscriptionTier; interval: BillingInterval },
      CheckoutResponse
    >(this.functions, 'createCheckoutSession');

    return from(createCheckoutSession({ tenantId, tier, interval })).pipe(
      map((result) => {
        this.loading.set(false);
        return result.data.url;
      }),
      catchError((err) => {
        this.loading.set(false);
        this.error.set(err.message || 'Failed to create checkout session');
        throw err;
      })
    );
  }

  /**
   * Redirect to Stripe Checkout
   */
  redirectToCheckout(
    tenantId: string,
    tier: SubscriptionTier,
    interval: BillingInterval
  ): void {
    this.createCheckout(tenantId, tier, interval).subscribe({
      next: (url) => {
        window.location.href = url;
      },
      error: (err) => {
        console.error('Checkout error:', err);
      },
    });
  }

  /**
   * Open Stripe Billing Portal
   */
  openBillingPortal(tenantId: string): Observable<string> {
    this.loading.set(true);
    this.error.set(null);

    const createBillingPortalSession = httpsCallable<
      { tenantId: string },
      BillingPortalResponse
    >(this.functions, 'createBillingPortalSession');

    return from(createBillingPortalSession({ tenantId })).pipe(
      map((result) => {
        this.loading.set(false);
        return result.data.url;
      }),
      catchError((err) => {
        this.loading.set(false);
        this.error.set(err.message || 'Failed to open billing portal');
        throw err;
      })
    );
  }

  /**
   * Redirect to Stripe Billing Portal
   */
  redirectToBillingPortal(tenantId: string): void {
    this.openBillingPortal(tenantId).subscribe({
      next: (url) => {
        window.location.href = url;
      },
      error: (err) => {
        console.error('Billing portal error:', err);
      },
    });
  }

  /**
   * Get subscription details
   */
  getSubscriptionDetails(tenantId: string): Observable<SubscriptionDetails> {
    this.loading.set(true);
    this.error.set(null);

    const getDetails = httpsCallable<{ tenantId: string }, SubscriptionDetails>(
      this.functions,
      'getSubscriptionDetails'
    );

    return from(getDetails({ tenantId })).pipe(
      map((result) => {
        this.loading.set(false);
        return result.data;
      }),
      catchError((err) => {
        this.loading.set(false);
        this.error.set(err.message || 'Failed to get subscription details');
        throw err;
      })
    );
  }

  /**
   * Get invoices for a tenant
   */
  getInvoices(tenantId: string, limit: number = 10): Observable<Invoice[]> {
    this.loading.set(true);
    this.error.set(null);

    const getInvoicesCall = httpsCallable<
      { tenantId: string; limit: number },
      InvoicesResponse
    >(this.functions, 'getInvoices');

    return from(getInvoicesCall({ tenantId, limit })).pipe(
      map((result) => {
        this.loading.set(false);
        return result.data.invoices;
      }),
      catchError((err) => {
        this.loading.set(false);
        this.error.set(err.message || 'Failed to get invoices');
        return of([]);
      })
    );
  }

  /**
   * Sync invoices from Stripe
   */
  syncInvoicesFromStripe(tenantId: string): Observable<{ success: boolean; invoiceCount: number }> {
    this.loading.set(true);
    this.error.set(null);

    const syncInvoices = httpsCallable<
      { tenantId: string },
      { success: boolean; invoiceCount: number; message: string }
    >(this.functions, 'syncInvoicesFromStripe');

    return from(syncInvoices({ tenantId })).pipe(
      map((result) => {
        this.loading.set(false);
        return { success: result.data.success, invoiceCount: result.data.invoiceCount };
      }),
      catchError((err) => {
        this.loading.set(false);
        this.error.set(err.message || 'Failed to sync invoices');
        return of({ success: false, invoiceCount: 0 });
      })
    );
  }

  /**
   * Cancel subscription at period end
   */
  cancelSubscription(tenantId: string, immediate: boolean = false): Observable<{ success: boolean }> {
    this.loading.set(true);
    this.error.set(null);

    const cancel = httpsCallable<
      { tenantId: string; immediate: boolean },
      { success: boolean }
    >(this.functions, 'cancelSubscription');

    return from(cancel({ tenantId, immediate })).pipe(
      map((result) => {
        this.loading.set(false);
        return result.data;
      }),
      catchError((err) => {
        this.loading.set(false);
        this.error.set(err.message || 'Failed to cancel subscription');
        throw err;
      })
    );
  }

  /**
   * Reactivate a subscription set to cancel
   */
  reactivateSubscription(tenantId: string): Observable<{ success: boolean }> {
    this.loading.set(true);
    this.error.set(null);

    const reactivate = httpsCallable<
      { tenantId: string },
      { success: boolean }
    >(this.functions, 'reactivateSubscription');

    return from(reactivate({ tenantId })).pipe(
      map((result) => {
        this.loading.set(false);
        return result.data;
      }),
      catchError((err) => {
        this.loading.set(false);
        this.error.set(err.message || 'Failed to reactivate subscription');
        throw err;
      })
    );
  }

  /**
   * Get pricing for a tier and interval
   */
  getPrice(tier: SubscriptionTier, interval: BillingInterval): number {
    return interval === 'month' ? PRICING[tier].monthly : PRICING[tier].yearly;
  }

  /**
   * Get display price for a tier and interval
   */
  getDisplayPrice(tier: SubscriptionTier, interval: BillingInterval): string {
    return interval === 'month'
      ? PRICING[tier].monthlyDisplay
      : PRICING[tier].yearlyDisplay;
  }

  /**
   * Format amount from cents to dollars
   */
  formatAmount(amountInCents: number, currency: string = 'usd'): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(amountInCents / 100);
  }
}
