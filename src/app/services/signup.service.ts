import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, catchError, of } from 'rxjs';
import { environment } from '../../environments/environment';
import { SubscriptionTier, PRICING } from '../models/payment.model';
import { BillingInterval } from '../models/tenant.model';

/**
 * Signup form data
 */
export interface SignupFormData {
  businessName: string;
  slug: string;
  ownerName: string;
  ownerEmail: string;
  tier: SubscriptionTier;
  interval: BillingInterval;
  customDomain?: string;
}

/**
 * Slug availability response
 */
export interface SlugAvailabilityResponse {
  available: boolean;
  reason?: string;
  suggestions?: string[];
}

/**
 * Checkout session response
 */
export interface CheckoutSessionResponse {
  url: string;
}

/**
 * Error response from the API
 */
export interface ApiErrorResponse {
  error: string;
  code?: string;
}

/**
 * SignupService - Handles self-service tenant signup
 * Uses HTTP endpoints (not httpsCallable) since user isn't authenticated
 */
@Injectable({ providedIn: 'root' })
export class SignupService {
  private http = inject(HttpClient);

  // Cloud Functions base URL
  private readonly functionsUrl = environment.production
    ? 'https://us-central1-photodeck-881c2.cloudfunctions.net'
    : 'http://127.0.0.1:5001/photodeck-881c2/us-central1';

  // Loading and error state
  loading = signal(false);
  error = signal<string | null>(null);

  /**
   * Check if a slug is available
   */
  checkSlugAvailability(slug: string): Observable<SlugAvailabilityResponse> {
    const url = `${this.functionsUrl}/checkSlugAvailability`;

    return this.http.post<SlugAvailabilityResponse>(url, { slug }).pipe(
      catchError((err) => {
        console.error('Error checking slug availability:', err);
        // Return as unavailable on error to be safe
        return of({
          available: false,
          reason: 'Unable to verify availability. Please try again.',
        });
      })
    );
  }

  /**
   * Create a Stripe Checkout session for signup
   * Returns the checkout URL to redirect to
   */
  createCheckoutSession(data: SignupFormData): Observable<string> {
    this.loading.set(true);
    this.error.set(null);

    const url = `${this.functionsUrl}/createSignupCheckoutSession`;

    return this.http.post<CheckoutSessionResponse | ApiErrorResponse>(url, data).pipe(
      map((response) => {
        this.loading.set(false);

        // Check if it's an error response
        if ('error' in response) {
          throw new Error(response.error);
        }

        return response.url;
      }),
      catchError((err) => {
        this.loading.set(false);
        const errorMessage = err.error?.error || err.message || 'Failed to create checkout session';
        this.error.set(errorMessage);
        throw new Error(errorMessage);
      })
    );
  }

  /**
   * Redirect to Stripe Checkout for signup
   */
  redirectToCheckout(data: SignupFormData): void {
    this.createCheckoutSession(data).subscribe({
      next: (url) => {
        window.location.href = url;
      },
      error: (err) => {
        console.error('Checkout error:', err);
      },
    });
  }

  /**
   * Generate a URL-friendly slug from a business name
   */
  generateSlug(businessName: string): string {
    return businessName
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '') // Remove special characters
      .replace(/\s+/g, '-') // Replace spaces with hyphens
      .replace(/-+/g, '-') // Replace multiple hyphens with single
      .replace(/^-|-$/g, ''); // Remove leading/trailing hyphens
  }

  /**
   * Get pricing for a tier and interval
   */
  getPrice(tier: SubscriptionTier, interval: BillingInterval): number {
    return interval === 'month' ? PRICING[tier].monthly : PRICING[tier].yearly;
  }

  /**
   * Get display price string
   */
  getDisplayPrice(tier: SubscriptionTier, interval: BillingInterval): string {
    return interval === 'month'
      ? PRICING[tier].monthlyDisplay
      : PRICING[tier].yearlyDisplay;
  }

  /**
   * Get monthly equivalent price (for yearly, show monthly breakdown)
   */
  getMonthlyEquivalent(tier: SubscriptionTier, interval: BillingInterval): string {
    if (interval === 'month') {
      return PRICING[tier].monthlyDisplay;
    }
    // Calculate monthly equivalent of yearly price
    const yearlyPrice = PRICING[tier].yearly;
    const monthlyEquivalent = yearlyPrice / 12;
    return `$${monthlyEquivalent.toFixed(0)}`;
  }

  /**
   * Calculate yearly savings compared to monthly
   */
  getYearlySavings(tier: SubscriptionTier): string {
    const monthlyYearly = PRICING[tier].monthly * 12;
    const yearly = PRICING[tier].yearly;
    const savings = monthlyYearly - yearly;
    return `$${savings}`;
  }
}
