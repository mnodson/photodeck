import { Injectable, inject, signal } from '@angular/core';
import {
  Firestore,
  collection,
  addDoc,
  serverTimestamp
} from '@angular/fire/firestore';
import { CreateInquiryRequest, PlatformInquiry } from '../models/platform-inquiry.model';

/**
 * Service for managing platform inquiries from potential customers
 */
@Injectable({
  providedIn: 'root'
})
export class PlatformInquiryService {
  private firestore = inject(Firestore);

  /** Loading state */
  loading = signal(false);

  /** Error state */
  error = signal<string | null>(null);

  /** Success state */
  submitted = signal(false);

  /**
   * Submit a new platform inquiry
   */
  async submitInquiry(request: CreateInquiryRequest): Promise<boolean> {
    this.loading.set(true);
    this.error.set(null);
    this.submitted.set(false);

    try {
      const inquiry: Omit<PlatformInquiry, 'id'> = {
        name: request.name.trim(),
        email: request.email.trim().toLowerCase(),
        company: request.company?.trim() || undefined,
        phone: request.phone?.trim() || undefined,
        message: request.message.trim(),
        interest: request.interest,
        status: 'new',
        source: request.source || 'landing-page',
        createdAt: serverTimestamp() as any
      };

      await addDoc(collection(this.firestore, 'platform-inquiries'), inquiry);

      this.submitted.set(true);
      this.loading.set(false);
      return true;
    } catch (err) {
      console.error('Error submitting inquiry:', err);
      this.error.set('Failed to submit inquiry. Please try again.');
      this.loading.set(false);
      return false;
    }
  }

  /**
   * Reset the form state
   */
  reset(): void {
    this.loading.set(false);
    this.error.set(null);
    this.submitted.set(false);
  }
}
