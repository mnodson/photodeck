import { Timestamp } from '@angular/fire/firestore';

/**
 * Interest level for platform inquiries
 */
export type InquiryInterest = 'exploring' | 'ready' | 'questions';

/**
 * Status of a platform inquiry
 */
export type InquiryStatus = 'new' | 'contacted' | 'converted' | 'closed';

/**
 * Platform inquiry from potential customers
 */
export interface PlatformInquiry {
  /** Firestore document ID */
  id?: string;

  /** Contact name */
  name: string;

  /** Contact email */
  email: string;

  /** Company/Business name */
  company?: string;

  /** Phone number */
  phone?: string;

  /** Message from the contact */
  message: string;

  /** Interest level */
  interest: InquiryInterest;

  /** Current status */
  status: InquiryStatus;

  /** Internal notes */
  notes?: string;

  /** Source page (where they submitted from) */
  source?: string;

  /** Creation timestamp */
  createdAt: Date | Timestamp;

  /** Last update timestamp */
  updatedAt?: Date | Timestamp;
}

/**
 * DTO for creating a new inquiry
 */
export interface CreateInquiryRequest {
  name: string;
  email: string;
  company?: string;
  phone?: string;
  message: string;
  interest: InquiryInterest;
  source?: string;
}
