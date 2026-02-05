import { Injectable, inject } from '@angular/core';
import { Analytics, logEvent } from '@angular/fire/analytics';
import { Firestore, collection, addDoc, Timestamp } from '@angular/fire/firestore';
import {
  AnalyticsEventType,
  AnalyticsEventMetadata,
  InquirySourceType
} from '../models/analytics-pro.model';
import { getDemographics, getDayOfWeek, getHourOfDay } from '../utils/analytics-demographics';

// Re-export types for backwards compatibility
export type { AnalyticsEventType, AnalyticsEventMetadata };

export interface AnalyticsEvent {
  type: AnalyticsEventType;
  tenantId: string;
  timestamp: Timestamp;
  metadata?: AnalyticsEventMetadata;
  dayOfWeek?: number;
  hourOfDay?: number;
}

const SESSION_ID_KEY = 'analytics_session_id';
const SESSION_EXPIRY_KEY = 'analytics_session_expiry';
const SESSION_DURATION_MS = 30 * 60 * 1000; // 30 minutes

@Injectable({
  providedIn: 'root'
})
export class AnalyticsService {
  private analytics: Analytics = inject(Analytics);
  private firestore: Firestore = inject(Firestore);

  /**
   * Get or create a session ID for analytics tracking
   */
  private getSessionId(): string {
    if (typeof sessionStorage === 'undefined') {
      return this.generateSessionId();
    }

    const storedSessionId = sessionStorage.getItem(SESSION_ID_KEY);
    const storedExpiry = sessionStorage.getItem(SESSION_EXPIRY_KEY);
    const now = Date.now();

    // Check if session is still valid
    if (storedSessionId && storedExpiry) {
      const expiry = parseInt(storedExpiry, 10);
      if (now < expiry) {
        // Extend session
        sessionStorage.setItem(SESSION_EXPIRY_KEY, (now + SESSION_DURATION_MS).toString());
        return storedSessionId;
      }
    }

    // Create new session
    const newSessionId = this.generateSessionId();
    sessionStorage.setItem(SESSION_ID_KEY, newSessionId);
    sessionStorage.setItem(SESSION_EXPIRY_KEY, (now + SESSION_DURATION_MS).toString());
    return newSessionId;
  }

  private generateSessionId(): string {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 10);
    return `${timestamp}-${random}`;
  }

  // Page Views
  trackPageView(pageName: string, additionalParams?: Record<string, any>) {
    logEvent(this.analytics, 'page_view', {
      page_name: pageName,
      ...additionalParams
    });
  }

  // Gallery Events
  trackGalleryView(galleryId: string, galleryTitle: string, imageCount: number, tenantId?: string) {
    // Log to Firebase Analytics
    logEvent(this.analytics, 'gallery_view', {
      gallery_id: galleryId,
      gallery_title: galleryTitle,
      image_count: imageCount
    });

    // Also store in Firestore for dashboard analytics with demographics
    if (tenantId) {
      this.storeAnalyticsEventPro('gallery_view', tenantId, {
        galleryId,
        galleryTitle,
        imageCount
      });
    }
  }

  /**
   * Store analytics event with full Pro metadata including demographics and session
   */
  async storeAnalyticsEventPro(
    type: AnalyticsEventType,
    tenantId: string,
    metadata?: Partial<AnalyticsEventMetadata>
  ): Promise<void> {
    try {
      const now = new Date();
      const demographics = getDemographics();
      const sessionId = this.getSessionId();
      const eventsRef = collection(this.firestore, 'analytics-events');

      await addDoc(eventsRef, {
        type,
        tenantId,
        timestamp: Timestamp.now(),
        metadata: {
          ...demographics,
          sessionId,
          ...metadata,
        },
        dayOfWeek: getDayOfWeek(now),
        hourOfDay: getHourOfDay(now),
      });
    } catch (error) {
      console.warn('Failed to store analytics event:', error);
    }
  }

  trackGalleryPasswordAttempt(galleryId: string, success: boolean) {
    logEvent(this.analytics, 'gallery_password_attempt', {
      gallery_id: galleryId,
      success: success
    });
  }

  trackGalleryScrollToImages(galleryId: string) {
    logEvent(this.analytics, 'gallery_scroll_to_images', {
      gallery_id: galleryId
    });
  }

  // Image Events
  trackImageView(imageUrl: string, galleryId: string, imageIndex: number) {
    logEvent(this.analytics, 'image_view', {
      image_url: imageUrl,
      gallery_id: galleryId,
      image_index: imageIndex
    });
  }

  trackImageLightboxOpen(imageIndex: number, totalImages: number) {
    logEvent(this.analytics, 'lightbox_open', {
      image_index: imageIndex,
      total_images: totalImages
    });
  }

  trackImageNavigation(direction: 'next' | 'previous', imageIndex: number) {
    logEvent(this.analytics, 'lightbox_navigate', {
      direction: direction,
      image_index: imageIndex
    });
  }

  trackImageError(imageUrl: string, errorType: string) {
    logEvent(this.analytics, 'image_error', {
      image_url: imageUrl,
      error_type: errorType
    });
  }

  // Navigation Events
  trackNavigation(destination: string) {
    logEvent(this.analytics, 'navigation', {
      destination: destination
    });
  }

  trackExternalLink(linkUrl: string, linkText: string) {
    logEvent(this.analytics, 'external_link_click', {
      link_url: linkUrl,
      link_text: linkText
    });
  }

  // Contact & Engagement Events
  trackContactClick(contactType: 'email' | 'phone' | 'instagram' | 'form') {
    logEvent(this.analytics, 'contact_click', {
      contact_type: contactType
    });
  }

  trackPackageView(packageName: string) {
    logEvent(this.analytics, 'package_view', {
      package_name: packageName
    });
  }

  // Admin Events (be careful with PII - don't log user emails)
  trackAdminLogin(success: boolean) {
    logEvent(this.analytics, 'admin_login', {
      success: success
    });
  }

  trackAdminGalleryCreate(imageCount: number) {
    logEvent(this.analytics, 'admin_gallery_create', {
      image_count: imageCount
    });
  }

  trackAdminGalleryEdit(galleryId: string, action: string) {
    logEvent(this.analytics, 'admin_gallery_edit', {
      gallery_id: galleryId,
      action: action
    });
  }

  trackAdminImageUpload(imageCount: number, uploadMethod: string) {
    logEvent(this.analytics, 'admin_image_upload', {
      image_count: imageCount,
      upload_method: uploadMethod
    });
  }

  // Performance Events
  trackThumbnailGeneration(imageCount: number, duration: number) {
    logEvent(this.analytics, 'thumbnail_generation', {
      image_count: imageCount,
      duration_ms: duration
    });
  }

  // Error Events
  trackError(errorMessage: string, errorContext: string) {
    logEvent(this.analytics, 'error', {
      error_message: errorMessage,
      error_context: errorContext
    });
  }

  // Custom Events
  trackCustomEvent(eventName: string, params?: Record<string, any>) {
    logEvent(this.analytics, eventName, params);
  }

  // ============================================================================
  // Analytics Pro Tracking Methods
  // ============================================================================

  /**
   * Track gallery access event (after password validation for protected galleries)
   * This is distinct from gallery_view - it tracks successful access
   */
  trackGalleryAccess(galleryId: string, galleryTitle: string, tenantId: string): void {
    logEvent(this.analytics, 'gallery_access', {
      gallery_id: galleryId,
      gallery_title: galleryTitle,
    });

    this.storeAnalyticsEventPro('gallery_access', tenantId, {
      galleryId,
      galleryTitle,
    });
  }

  /**
   * Track detailed image view in gallery
   */
  trackImageViewPro(
    galleryId: string,
    imageIndex: number,
    imageUrl: string,
    tenantId: string
  ): void {
    logEvent(this.analytics, 'image_view_pro', {
      gallery_id: galleryId,
      image_index: imageIndex,
    });

    this.storeAnalyticsEventPro('image_view', tenantId, {
      galleryId,
      imageIndex,
      imageUrl,
    });
  }

  /**
   * Track lightbox open with full context
   */
  trackLightboxOpenPro(
    galleryId: string,
    imageIndex: number,
    totalImages: number,
    tenantId: string
  ): void {
    logEvent(this.analytics, 'lightbox_open_pro', {
      gallery_id: galleryId,
      image_index: imageIndex,
      total_images: totalImages,
    });

    this.storeAnalyticsEventPro('lightbox_open', tenantId, {
      galleryId,
      imageIndex,
      imageCount: totalImages,
    });
  }

  /**
   * Track gallery scroll depth for engagement metrics
   */
  trackGalleryScrollDepth(
    galleryId: string,
    scrollDepth: number,
    timeOnGallery: number,
    tenantId: string
  ): void {
    // Only store in Firestore for Pro analytics, not Firebase Analytics
    this.storeAnalyticsEventPro('gallery_scroll', tenantId, {
      galleryId,
      scrollDepth,
      timeOnGallery,
    });
  }

  /**
   * Track inquiry submission with source tracking
   */
  trackInquirySubmit(
    inquiryType: string,
    source: InquirySourceType,
    tenantId: string,
    packageInterest?: string
  ): void {
    logEvent(this.analytics, 'inquiry_submit', {
      inquiry_type: inquiryType,
      source: source,
      package_interest: packageInterest,
    });

    this.storeAnalyticsEventPro('inquiry_submit', tenantId, {
      inquiryType,
      inquirySource: source,
      packageInterest,
    });
  }

  /**
   * Track promotion view with demographics
   */
  trackPromotionViewPro(
    promotionId: string,
    promotionName: string,
    scope: 'site_wide' | 'per_product',
    tenantId: string
  ): void {
    logEvent(this.analytics, 'promotion_view', {
      promotion_id: promotionId,
      promotion_name: promotionName,
      scope: scope,
    });

    this.storeAnalyticsEventPro('promotion_view', tenantId, {
      promotionId,
      promotionName,
      promotionScope: scope,
      isPromoPeriod: true,
    });
  }

  /**
   * Track promotion click with demographics
   */
  trackPromotionClickPro(
    promotionId: string,
    promotionName: string,
    scope: 'site_wide' | 'per_product',
    tenantId: string
  ): void {
    logEvent(this.analytics, 'promotion_click', {
      promotion_id: promotionId,
      promotion_name: promotionName,
      scope: scope,
    });

    this.storeAnalyticsEventPro('promotion_click', tenantId, {
      promotionId,
      promotionName,
      promotionScope: scope,
      isPromoPeriod: true,
    });
  }
}
