import { Injectable, inject, signal } from '@angular/core';
import { Functions, httpsCallable } from '@angular/fire/functions';
import { Observable, from, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { DateRangeOption, RevenueAnalyticsResponse } from '../models/revenue-analytics.model';

@Injectable({
  providedIn: 'root'
})
export class RevenueAnalyticsService {
  private functions = inject(Functions);

  loading = signal(false);
  error = signal<string | null>(null);

  /**
   * Get revenue analytics data from Cloud Function
   */
  getRevenueAnalytics(dateRange: DateRangeOption): Observable<RevenueAnalyticsResponse | null> {
    this.loading.set(true);
    this.error.set(null);

    const getAnalytics = httpsCallable<
      { dateRange: DateRangeOption },
      RevenueAnalyticsResponse
    >(this.functions, 'getRevenueAnalytics');

    return from(getAnalytics({ dateRange })).pipe(
      map((result) => {
        this.loading.set(false);
        return result.data;
      }),
      catchError((err) => {
        this.loading.set(false);
        this.error.set(err.message || 'Failed to load revenue analytics');
        console.error('Revenue analytics error:', err);
        return of(null);
      })
    );
  }

  /**
   * Format currency amount (cents to dollars)
   */
  formatCurrency(cents: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(cents / 100);
  }

  /**
   * Format month label from ISO string
   */
  formatMonthLabel(monthStr: string): string {
    const [year, month] = monthStr.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1, 1);
    return date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
  }
}
