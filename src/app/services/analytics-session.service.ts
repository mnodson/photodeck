import { Injectable, inject } from '@angular/core';
import { Firestore, collection, addDoc, Timestamp } from '@angular/fire/firestore';
import { TenantService } from './tenant.service';
import { getDemographics, getDayOfWeek, getHourOfDay } from '../utils/analytics-demographics';
import { AnalyticsEventType, AnalyticsEventMetadata, FUNNEL_STAGES } from '../models/analytics-pro.model';

/**
 * Session storage key for session ID
 */
const SESSION_ID_KEY = 'analytics_session_id';
const SESSION_EXPIRY_KEY = 'analytics_session_expiry';
const SESSION_FUNNEL_KEY = 'analytics_session_funnel';

/**
 * Session duration in milliseconds (30 minutes)
 */
const SESSION_DURATION_MS = 30 * 60 * 1000;

/**
 * Analytics Session Service
 * Tracks user sessions and funnel progression for conversion analytics
 */
@Injectable({
  providedIn: 'root'
})
export class AnalyticsSessionService {
  private firestore: Firestore = inject(Firestore);
  private tenantService = inject(TenantService);

  private sessionId: string | null = null;
  private funnelProgress: Set<string> = new Set();
  private sessionStartTime: number = 0;

  constructor() {
    this.initializeSession();
  }

  /**
   * Initialize or restore session from storage
   */
  private initializeSession(): void {
    if (typeof window === 'undefined' || typeof sessionStorage === 'undefined') {
      return;
    }

    const storedSessionId = sessionStorage.getItem(SESSION_ID_KEY);
    const storedExpiry = sessionStorage.getItem(SESSION_EXPIRY_KEY);
    const storedFunnel = sessionStorage.getItem(SESSION_FUNNEL_KEY);

    const now = Date.now();

    // Check if session is still valid
    if (storedSessionId && storedExpiry) {
      const expiry = parseInt(storedExpiry, 10);
      if (now < expiry) {
        // Restore existing session
        this.sessionId = storedSessionId;
        this.funnelProgress = new Set(storedFunnel ? JSON.parse(storedFunnel) : []);
        this.extendSession();
        return;
      }
    }

    // Create new session
    this.createNewSession();
  }

  /**
   * Create a new analytics session
   */
  private createNewSession(): void {
    this.sessionId = this.generateSessionId();
    this.funnelProgress = new Set();
    this.sessionStartTime = Date.now();

    this.saveSession();

    // Track site entry for new sessions
    this.trackFunnelEvent('site_entry');
  }

  /**
   * Generate a unique session ID
   */
  private generateSessionId(): string {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 10);
    return `${timestamp}-${random}`;
  }

  /**
   * Save session to storage
   */
  private saveSession(): void {
    if (typeof sessionStorage === 'undefined') return;

    const expiry = Date.now() + SESSION_DURATION_MS;

    sessionStorage.setItem(SESSION_ID_KEY, this.sessionId || '');
    sessionStorage.setItem(SESSION_EXPIRY_KEY, expiry.toString());
    sessionStorage.setItem(SESSION_FUNNEL_KEY, JSON.stringify(Array.from(this.funnelProgress)));
  }

  /**
   * Extend session expiry on activity
   */
  private extendSession(): void {
    if (typeof sessionStorage === 'undefined') return;

    const expiry = Date.now() + SESSION_DURATION_MS;
    sessionStorage.setItem(SESSION_EXPIRY_KEY, expiry.toString());
  }

  /**
   * Get current session ID
   */
  getSessionId(): string {
    if (!this.sessionId) {
      this.initializeSession();
    }
    return this.sessionId || this.generateSessionId();
  }

  /**
   * Get funnel position for an event type
   */
  getFunnelPosition(eventType: AnalyticsEventType): number {
    const stage = FUNNEL_STAGES.find(s => s.name === eventType);
    return stage?.position || 0;
  }

  /**
   * Check if a funnel stage has been reached
   */
  hasFunnelStage(stageName: string): boolean {
    return this.funnelProgress.has(stageName);
  }

  /**
   * Track a funnel event
   */
  async trackFunnelEvent(
    eventType: AnalyticsEventType,
    additionalMetadata?: Partial<AnalyticsEventMetadata>
  ): Promise<void> {
    // Get tenant context
    const tenant = this.tenantService.currentTenant();
    if (!tenant) {
      console.warn('No tenant context for funnel tracking');
      return;
    }

    // Update funnel progress
    this.funnelProgress.add(eventType);
    this.saveSession();
    this.extendSession();

    // Build event metadata
    const demographics = getDemographics();
    const now = new Date();

    const metadata: AnalyticsEventMetadata = {
      ...demographics,
      sessionId: this.getSessionId(),
      funnelPosition: this.getFunnelPosition(eventType),
      ...additionalMetadata,
    };

    // Store event in Firestore
    try {
      const eventsRef = collection(this.firestore, 'analytics-events');
      await addDoc(eventsRef, {
        type: eventType,
        tenantId: tenant.id,
        timestamp: Timestamp.now(),
        metadata,
        dayOfWeek: getDayOfWeek(now),
        hourOfDay: getHourOfDay(now),
      });
    } catch (error) {
      console.warn('Failed to store funnel event:', error);
    }
  }

  /**
   * Track site entry event
   */
  trackSiteEntry(): void {
    // Only track if this is a new session (site_entry not already tracked)
    if (!this.hasFunnelStage('site_entry')) {
      this.trackFunnelEvent('site_entry');
    }
  }

  /**
   * Track page view event
   */
  trackPageView(pageName: string): void {
    this.trackFunnelEvent('page_view', {
      // Additional metadata could include page name
    });
  }

  /**
   * Track gallery access event (after password if protected)
   */
  trackGalleryAccess(galleryId: string, galleryTitle: string): void {
    this.trackFunnelEvent('gallery_access', {
      galleryId,
      galleryTitle,
    });
  }

  /**
   * Track inquiry submission event
   */
  trackInquirySubmit(
    inquiryId: string,
    inquiryType: string,
    source: AnalyticsEventMetadata['inquirySource'],
    packageInterest?: string
  ): void {
    this.trackFunnelEvent('inquiry_submit', {
      inquiryId,
      inquiryType,
      inquirySource: source,
      packageInterest,
    });
  }

  /**
   * Track image view event
   */
  trackImageView(
    galleryId: string,
    imageIndex: number,
    imageUrl: string
  ): void {
    this.trackFunnelEvent('image_view', {
      galleryId,
      imageIndex,
      imageUrl,
    });
  }

  /**
   * Track lightbox open event
   */
  trackLightboxOpen(
    galleryId: string,
    imageIndex: number,
    totalImages: number
  ): void {
    this.trackFunnelEvent('lightbox_open', {
      galleryId,
      imageIndex,
      imageCount: totalImages,
    });
  }

  /**
   * Track gallery scroll depth
   */
  trackGalleryScroll(
    galleryId: string,
    scrollDepth: number,
    timeOnGallery: number
  ): void {
    this.trackFunnelEvent('gallery_scroll', {
      galleryId,
      scrollDepth,
      timeOnGallery,
    });
  }

  /**
   * Get session duration in seconds
   */
  getSessionDuration(): number {
    if (!this.sessionStartTime) return 0;
    return Math.floor((Date.now() - this.sessionStartTime) / 1000);
  }

  /**
   * Get current funnel progress as array
   */
  getFunnelProgress(): string[] {
    return Array.from(this.funnelProgress);
  }

  /**
   * Reset session (for testing or logout)
   */
  resetSession(): void {
    this.sessionId = null;
    this.funnelProgress = new Set();
    this.sessionStartTime = 0;

    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(SESSION_ID_KEY);
      sessionStorage.removeItem(SESSION_EXPIRY_KEY);
      sessionStorage.removeItem(SESSION_FUNNEL_KEY);
    }
  }
}
