import { Component, OnInit, OnDestroy, signal, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PersonalGalleryService } from '../../services/personal-gallery.service';
import { ImageService } from '../../services/image.service';
import { AnalyticsService } from '../../services/analytics.service';
import { AnalyticsSessionService } from '../../services/analytics-session.service';
import { GalleryDeliveryService } from '../../services/gallery-delivery.service';
import { TenantService } from '../../services/tenant.service';
import { PersonalGallery, GalleryDelivery, DeliveryFile, GalleryTheme, DEFAULT_GALLERY_THEME } from '../../models/gallery.model';
import { getThumbnailUrl } from '../../utils/thumbnail.utils';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';

@Component({
  selector: 'app-shared-gallery',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div
      class="shared-gallery-container"
      [class.layout-masonry]="effectiveTheme().layout.type === 'masonry'"
      [class.layout-grid]="effectiveTheme().layout.type === 'grid'"
      [class.layout-carousel]="effectiveTheme().layout.type === 'carousel'"
      [class.layout-filmstrip]="effectiveTheme().layout.type === 'filmstrip'"
      [class.layout-stacked]="effectiveTheme().layout.type === 'stacked'"
      [class.hover-zoom]="effectiveTheme().effects.hoverEffect === 'zoom'"
      [class.hover-lift]="effectiveTheme().effects.hoverEffect === 'lift'"
      [class.hover-fade]="effectiveTheme().effects.hoverEffect === 'fade'"
      [class.hover-glow]="effectiveTheme().effects.hoverEffect === 'glow'"
      [class.shadows-none]="effectiveTheme().effects.shadows === 'none'"
      [class.shadows-subtle]="effectiveTheme().effects.shadows === 'subtle'"
      [class.shadows-medium]="effectiveTheme().effects.shadows === 'medium'"
      [class.shadows-dramatic]="effectiveTheme().effects.shadows === 'dramatic'"
      [class.hero-fullscreen]="effectiveTheme().hero.style === 'fullscreen'"
      [class.hero-split]="effectiveTheme().hero.style === 'split'"
      [class.hero-minimal]="effectiveTheme().hero.style === 'minimal'"
      [class.hero-none]="effectiveTheme().hero.style === 'none'"
      [class.lightbox-cinema]="effectiveTheme().lightbox.style === 'cinema'"
      [class.lightbox-minimal]="effectiveTheme().lightbox.style === 'minimal'"
      [style.--gallery-bg]="effectiveTheme().colors?.background || '#fafafa'"
      [style.--gallery-text]="effectiveTheme().colors?.text || '#333333'"
      [style.--gallery-accent]="effectiveTheme().colors?.accent || '#333333'"
      [style.--gallery-hero-overlay]="effectiveTheme().colors?.heroOverlay || 'rgba(0, 0, 0, 0.5)'"
      [style.--gallery-hero-opacity]="effectiveTheme().hero.overlayOpacity / 100"
      [style.--gallery-columns]="effectiveTheme().layout.columns"
      [style.--gallery-spacing]="getSpacingValue()"
      [style.--gallery-radius]="getRadiusValue()">
      <!-- Password Prompt -->
      @if (showPasswordPrompt()) {
        <div class="password-prompt">
          <div class="password-card">
            <div class="lock-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
              </svg>
            </div>
            <h2>Protected Gallery</h2>
            <p>This gallery is password protected. Please enter the password to continue.</p>
            <form (submit)="submitPassword($event)">
              <input
                type="password"
                [(ngModel)]="password"
                name="password"
                placeholder="Enter password"
                class="password-input"
                autofocus
                autocomplete="off">
              <div class="button-group">
                <button type="submit" class="btn-primary">Access Gallery</button>
              </div>
            </form>
              <p class="error-message">{{ passwordError() }}</p>
          </div>
        </div>
      }

      <!-- Loading State -->
      @if (loading()) {
        <div class="loading-container">
          <div class="loading-spinner"></div>
          <p>Loading gallery...</p>
        </div>
      }


      <!-- Gallery Content -->
      @if (gallery() && !showPasswordPrompt()) {
        <!-- Hero Section with Cover Image (only for fullscreen/split styles, not minimal) -->
        @if (heroImageUrl() && effectiveTheme().hero.style !== 'minimal') {
          <div class="hero-section">
            <img
              [src]="imageService.getImageUrl(heroImageUrl()!)"
              [alt]="gallery()!.title"
              class="hero-image">
            <div class="hero-info-panel">
              @if (deliveryReady()) {
                <div class="panel-section delivery-section">
                  <div class="delivery-status">
                    <div class="delivery-icon">
                      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                        <polyline points="22 4 12 14.01 9 11.01"></polyline>
                      </svg>
                    </div>
                    <div class="delivery-details">
                      <span class="delivery-title">Photos Ready</span>
                      <span class="delivery-count">{{ delivery()?.files?.length || 0 }} high-res files</span>
                      @if (delivery()?.downloadExpiresAt) {
                        <span class="delivery-expires">Until {{ delivery()!.downloadExpiresAt | date:'MMM d' }}</span>
                      }
                    </div>
                  </div>
                  <button class="btn-download" (click)="downloadAllAsZip()" [disabled]="downloadingZip()">
                    @if (downloadingZip()) {
                      <span>{{ zipDownloadProgress() }}%</span>
                    } @else {
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                        <polyline points="7 10 12 15 17 10"></polyline>
                        <line x1="12" y1="15" x2="12" y2="3"></line>
                      </svg>
                      Download All
                    }
                  </button>
                </div>
              }
              <div class="panel-section gallery-section">
                <h1>{{ gallery()!.title }}</h1>
                @if (gallery()!.description) {
                  <p class="description">{{ gallery()!.description }}</p>
                }
                <p class="client-name">Prepared for {{ gallery()!.clientName }}</p>
              </div>
            </div>
          </div>
        }

        <!-- Minimal Header (Title Only - no cover image) -->
        @if (effectiveTheme().hero.style === 'minimal') {
          <header class="minimal-header">
            <div class="minimal-info-panel">
              @if (deliveryReady()) {
                <div class="panel-section delivery-section">
                  <div class="delivery-status">
                    <div class="delivery-icon">
                      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                        <polyline points="22 4 12 14.01 9 11.01"></polyline>
                      </svg>
                    </div>
                    <div class="delivery-details">
                      <span class="delivery-title">Photos Ready</span>
                      <span class="delivery-count">{{ delivery()?.files?.length || 0 }} high-res files</span>
                      @if (delivery()?.downloadExpiresAt) {
                        <span class="delivery-expires">Until {{ delivery()!.downloadExpiresAt | date:'MMM d' }}</span>
                      }
                    </div>
                  </div>
                  <button class="btn-download" (click)="downloadAllAsZip()" [disabled]="downloadingZip()">
                    @if (downloadingZip()) {
                      <span>{{ zipDownloadProgress() }}%</span>
                    } @else {
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                        <polyline points="7 10 12 15 17 10"></polyline>
                        <line x1="12" y1="15" x2="12" y2="3"></line>
                      </svg>
                      Download All
                    }
                  </button>
                </div>
              }
              <div class="panel-section gallery-section">
                <div class="header-accent"></div>
                <h1>{{ gallery()!.title }}</h1>
                @if (gallery()!.description) {
                  <p class="description">{{ gallery()!.description }}</p>
                }
                <p class="client-greeting">Prepared for <strong>{{ gallery()!.clientName }}</strong></p>
              </div>
            </div>
          </header>
        }

        <!-- Gallery Action Bar -->
        <div class="gallery-action-bar">
          <div class="action-bar-content">
            <div class="action-bar-meta">
              <div class="meta-item">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                  <circle cx="8.5" cy="8.5" r="1.5"></circle>
                  <polyline points="21 15 16 10 5 21"></polyline>
                </svg>
                <span>{{ gallery()!.imageUrls.length }} photos</span>
              </div>
              <div class="meta-item">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="10"></circle>
                  <polyline points="12 6 12 12 16 14"></polyline>
                </svg>
                <span>Available until {{ gallery()!.expiresAt | date:'mediumDate' }}</span>
              </div>
            </div>
            <div class="action-bar-actions">
              @if (favorites().size > 0) {
                <div class="selection-indicator favorites">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2">
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                  </svg>
                  <span>{{ favorites().size }}</span>
                </div>
              }
              @if (cart().size > 0 && !deliveryReady()) {
                <button class="btn-review-submit" (click)="openCartModal()">
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="9 11 12 14 22 4"></polyline>
                    <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path>
                  </svg>
                  <span>Review & Submit</span>
                  <span class="count-badge">{{ cart().size }}</span>
                </button>
              }
            </div>
          </div>
        </div>

        <!-- Delivery Files Section -->
        @if (deliveryReady() && delivery()?.files?.length) {
          <div class="delivery-files-section">
            <div class="delivery-files-header">
              <div class="section-title">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                  <polyline points="22 4 12 14.01 9 11.01"></polyline>
                </svg>
                <h2>Your Photos</h2>
                <span class="file-count">{{ delivery()!.files.length }} files ready</span>
              </div>
            </div>
            <div class="delivery-files-grid">
              @for (file of delivery()!.files; track file.id) {
                <div class="delivery-file-card">
                  <div class="file-preview">
                    <img [src]="getThumbUrl(file.originalImageUrl)" [alt]="file.originalFilename" loading="lazy">
                    <span class="hires-label">Hi-Res</span>
                  </div>
                  <div class="file-info">
                    <span class="file-name">{{ file.originalFilename }}</span>
                    <span class="file-size">{{ formatFileSize(file.fileSize) }}</span>
                  </div>
                  <button
                    class="btn-download-file"
                    (click)="downloadFile(file)"
                    [disabled]="downloadingFile() === file.id">
                    @if (downloadingFile() === file.id) {
                      <div class="btn-spinner-small"></div>
                    } @else {
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                        <polyline points="7 10 12 15 17 10"></polyline>
                        <line x1="12" y1="15" x2="12" y2="3"></line>
                      </svg>
                    }
                  </button>
                </div>
              }
            </div>
          </div>
        }

        <!-- Delivery Expired Notice -->
        @if (deliveryExpired()) {
          <div class="delivery-expired-notice">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
            <span>Download period has expired. Please contact the photographer for access.</span>
          </div>
        }

        <div class="gallery-content" id="masonry-gallery">

          <!-- Thumbnail Loading State -->
          @if (generatingThumbnails()) {
            <div class="thumbnail-loading">
              <div class="loading-spinner"></div>
              <p>Preparing gallery...</p>
            </div>
          }

          <!-- Masonry Grid -->
          @if (galleryImagesForMasonry().length > 0 && !generatingThumbnails()) {
            <div class="masonry-grid">
              @for (imageUrl of getVisibleImages(); track imageUrl; let i = $index) {
                <div
                  class="masonry-item"
                  [class.loaded]="isImageLoaded(i)"
                  [class.is-favorite]="isFavorite(imageUrl)"
                  [class.in-cart]="isInCart(imageUrl)"
                  (click)="openLightbox(i, $event)">
                  <img
                    [src]="getImageSrc(i, imageUrl)"
                    [alt]="gallery()!.title + ' - Image ' + (i + 1)"
                    loading="lazy"
                    decoding="async"
                    (load)="onImageLoad(i)"
                    (error)="onImageError($event, imageUrl)">
                  <div class="image-actions">
                    <button
                      class="action-btn favorite-btn"
                      [class.active]="isFavorite(imageUrl)"
                      (click)="toggleFavorite(imageUrl, $event)"
                      title="Add to favorites">
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" [attr.fill]="isFavorite(imageUrl) ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2">
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                      </svg>
                    </button>
                    <button
                      class="action-btn cart-btn"
                      [class.active]="isInCart(imageUrl)"
                      (click)="toggleCart(imageUrl, $event)"
                      [title]="isInCart(imageUrl) ? 'Remove from cart' : 'Add to cart'">
                      @if (isInCart(imageUrl)) {
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <polyline points="20 6 9 17 4 12"></polyline>
                        </svg>
                      } @else {
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <line x1="12" y1="5" x2="12" y2="19"></line>
                          <line x1="5" y1="12" x2="19" y2="12"></line>
                        </svg>
                      }
                    </button>
                  </div>
                  <div class="image-overlay">
                    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2">
                      <circle cx="11" cy="11" r="8"></circle>
                      <path d="m21 21-4.35-4.35"></path>
                      <line x1="11" y1="8" x2="11" y2="14"></line>
                      <line x1="8" y1="11" x2="14" y2="11"></line>
                    </svg>
                  </div>
                </div>
              }
            </div>

            <!-- Load More Button -->
            @if (hasMoreImages()) {
              <div class="load-more-container">
                <button class="btn-load-more" (click)="loadMoreImages()">
                  Load More Images
                  <span class="image-count">({{ displayedImageCount() }} of {{ galleryImagesForMasonry().length }})</span>
                </button>
              </div>
            }
          }

          <!-- Lightbox -->
          @if (showLightbox()) {
            <div class="lightbox" (click)="closeLightbox()">
              <button class="lightbox-close" (click)="closeLightbox()">
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>

              <div class="lightbox-content" (click)="$event.stopPropagation()">
                <!-- Image Section -->
                <div class="lightbox-image-section">
                  @if (currentImageIndex() > 0) {
                    <button class="lightbox-prev" (click)="previousImage($event)">
                      <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2">
                        <polyline points="15 18 9 12 15 6"></polyline>
                      </svg>
                    </button>
                  }
                  @if (currentImageIndex() < gallery()!.imageUrls.length - 1) {
                    <button class="lightbox-next" (click)="nextImage($event)">
                      <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2">
                        <polyline points="9 18 15 12 9 6"></polyline>
                      </svg>
                    </button>
                  }
                  <img
                    [src]="imageService.getImageUrl(gallery()!.imageUrls[currentImageIndex()])"
                    [alt]="gallery()!.title"
                    class="lightbox-image">
                </div>

                <!-- Side Panel -->
                <div class="lightbox-sidebar">
                  <!-- Gallery Info -->
                  <div class="sidebar-header">
                    <div class="gallery-info">
                      <h3>{{ gallery()!.title }}</h3>
                      <p class="client-name">{{ gallery()!.clientName }}</p>
                    </div>
                  </div>

                  <!-- Image Counter -->
                  <div class="sidebar-counter">
                    <span class="counter-text">{{ currentImageIndex() + 1 }} / {{ gallery()!.imageUrls.length }}</span>
                  </div>

                  <!-- Actions -->
                  <div class="sidebar-actions">
                    <button
                      class="action-btn-large favorite-btn"
                      [class.active]="isFavorite(gallery()!.imageUrls[currentImageIndex()])"
                      (click)="toggleFavorite(gallery()!.imageUrls[currentImageIndex()])">
                      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" [attr.fill]="isFavorite(gallery()!.imageUrls[currentImageIndex()]) ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2">
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                      </svg>
                      <span>{{ isFavorite(gallery()!.imageUrls[currentImageIndex()]) ? 'Favorited' : 'Add to Favorites' }}</span>
                    </button>
                    <button
                      class="action-btn-large cart-btn"
                      [class.active]="isInCart(gallery()!.imageUrls[currentImageIndex()])"
                      (click)="toggleCart(gallery()!.imageUrls[currentImageIndex()])">
                      @if (isInCart(gallery()!.imageUrls[currentImageIndex()])) {
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <polyline points="20 6 9 17 4 12"></polyline>
                        </svg>
                        <span>Selected for Delivery</span>
                      } @else {
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <circle cx="9" cy="21" r="1"></circle>
                          <circle cx="20" cy="21" r="1"></circle>
                          <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                        </svg>
                        <span>Add to Cart</span>
                      }
                    </button>
                  </div>

                  <!-- Info Section -->
                  <div class="sidebar-info">
                    <p class="info-text">Use the arrows to navigate through images</p>
                    @if (cart().size > 0 || favorites().size > 0) {
                      <div class="selection-summary">
                        @if (cart().size > 0) {
                          <div class="summary-section">
                            <div class="summary-header">
                              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="20 6 9 17 4 12"></polyline>
                              </svg>
                              <span>{{ cart().size }} selected for delivery</span>
                            </div>
                            <div class="selection-thumbnails">
                              @for (imageUrl of Array.from(cart()); track imageUrl) {
                                <div class="thumbnail-item">
                                  <img [src]="getThumbUrl(imageUrl)" [alt]="'Selected image'" loading="lazy">
                                </div>
                              }
                            </div>
                          </div>
                        }
                        @if (favorites().size > 0) {
                          <div class="summary-section">
                            <div class="summary-header">
                              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2">
                                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                              </svg>
                              <span>{{ favorites().size }} favorites</span>
                            </div>
                            <div class="selection-thumbnails">
                              @for (imageUrl of Array.from(favorites()); track imageUrl) {
                                <div class="thumbnail-item">
                                  <img [src]="getThumbUrl(imageUrl)" [alt]="'Favorite image'" loading="lazy">
                                </div>
                              }
                            </div>
                          </div>
                        }
                      </div>
                    }
                  </div>

                  <!-- Review & Submit Section (only show when not delivered) -->
                  @if (!deliveryReady() && cart().size > 0) {
                    <div class="sidebar-submit">
                      <button class="btn-review-submit" (click)="openCartModal(); closeLightbox()">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <polyline points="9 11 12 14 22 4"></polyline>
                          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path>
                        </svg>
                        <span>Review & Submit Selections</span>
                        <span class="submit-count">({{ cart().size }})</span>
                      </button>
                    </div>
                  }
                </div>
              </div>
            </div>
          }

          <!-- Floating Cart Button (hide when delivered) -->
          @if ((cart().size > 0 || favorites().size > 0) && !deliveryReady()) {
            <button class="floating-cart-btn" (click)="openCartModal()">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="9" cy="21" r="1"></circle>
                <circle cx="20" cy="21" r="1"></circle>
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
              </svg>
              <span class="cart-badge">{{ cart().size }}</span>
              <span class="cart-label">Review & Submit</span>
            </button>
          }

          @if (subscriptionTier() === 'basic') {
            <footer class="gallery-footer">
              <a href="https://photodeck.us" target="_blank" rel="noopener" class="photodeck-branding">
                Powered by <strong>PhotoDeck</strong>
              </a>
            </footer>
          }
        </div>
      }

      <!-- Cart Modal -->
      @if (showCartModal()) {
        <div class="cart-modal-overlay" (click)="closeCartModal()">
          <div class="cart-modal" (click)="$event.stopPropagation()">
            <div class="cart-modal-header">
              <h2>Your Selections</h2>
              <button class="close-btn" (click)="closeCartModal()">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>

            <div class="cart-modal-body">
              <!-- Summary Stats -->
              <div class="selection-stats">
                <div class="stat-item">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2">
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                  </svg>
                  <span>{{ favorites().size }} favorites</span>
                </div>
                <div class="stat-item">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                  <span>{{ cart().size }} selected for delivery</span>
                </div>
              </div>

              <!-- Cart Images Grid -->
              <div class="cart-section">
                <h3>Selected for Delivery ({{ cart().size }})</h3>
                @if (cart().size > 0) {
                  <div class="cart-images-grid">
                    @for (imageUrl of Array.from(cart()); track imageUrl) {
                      <div class="cart-image-item">
                        <img [src]="getThumbUrl(imageUrl)" [alt]="'Selected image'" loading="lazy">
                        <button class="remove-from-cart-btn" (click)="toggleCart(imageUrl)" title="Remove from cart">
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                          </svg>
                        </button>
                      </div>
                    }
                  </div>
                } @else {
                  <p class="empty-message">No images selected yet. Click the + button on images to add them to your cart.</p>
                }
              </div>

              <!-- Favorites Images Grid -->
              @if (favorites().size > 0) {
                <div class="cart-section">
                  <h3>Favorites ({{ favorites().size }})</h3>
                  <div class="cart-images-grid">
                    @for (imageUrl of Array.from(favorites()); track imageUrl) {
                      <div class="cart-image-item">
                        <img [src]="getThumbUrl(imageUrl)" [alt]="'Favorite image'" loading="lazy">
                        <button class="remove-from-cart-btn" (click)="toggleFavorite(imageUrl)" title="Remove from favorites">
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                          </svg>
                        </button>
                      </div>
                    }
                  </div>
                </div>
              }

              <!-- Notes -->
              <div class="cart-section">
                <label for="clientNotes">Optional Notes for Laura</label>
                <textarea
                  id="clientNotes"
                  [(ngModel)]="clientNotes"
                  placeholder="Any special requests or notes about your selections..."
                  rows="3"></textarea>
              </div>

              @if (gallery()?.clientSelections?.isSubmitted) {
                <div class="submitted-notice">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                    <polyline points="22 4 12 14.01 9 11.01"></polyline>
                  </svg>
                  <div>
                    <strong>Selections submitted!</strong>
                    <p>You can still make changes. Just click "Submit Selections" again when you're ready.</p>
                  </div>
                </div>
              }
            </div>

            <div class="cart-modal-footer">
              <button class="btn-secondary" (click)="closeCartModal()">Continue Browsing</button>
              <button
                class="btn-primary"
                (click)="submitSelections()"
                [disabled]="submitting() || cart().size === 0">
                @if (submitting()) {
                  <span>Submitting...</span>
                } @else {
                  <span>{{ gallery()?.clientSelections?.isSubmitted ? 'Update' : 'Submit' }} Selections</span>
                }
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Downloads Modal -->
      @if (showDownloadsModal()) {
        <div class="downloads-modal-overlay" (click)="closeDownloadsModal()">
          <div class="downloads-modal" (click)="$event.stopPropagation()">
            <div class="downloads-modal-header">
              <div class="header-info">
                <h2>Your Photos</h2>
                <p>{{ delivery()?.files?.length || 0 }} high-resolution files ready to download</p>
              </div>
              <button class="close-btn" (click)="closeDownloadsModal()">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>

            <div class="downloads-modal-body">
              <!-- Download All Button -->
              <div class="download-all-section">
                <button class="btn-download-zip" (click)="downloadAllAsZip()" [disabled]="downloadingZip()">
                  @if (downloadingZip()) {
                    <div class="btn-spinner"></div>
                    <span>Preparing ZIP... {{ zipDownloadProgress() }}%</span>
                  } @else {
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                      <polyline points="7 10 12 15 17 10"></polyline>
                      <line x1="12" y1="15" x2="12" y2="3"></line>
                    </svg>
                    <span>Download All as ZIP</span>
                  }
                </button>
              </div>

              <!-- Individual Files Grid -->
              <div class="files-grid">
                @for (file of delivery()?.files || []; track file.id) {
                  <div class="file-card">
                    <div class="file-thumbnail">
                      <img [src]="getThumbUrl(file.originalImageUrl)" [alt]="file.originalFilename" loading="lazy">
                    </div>
                    <div class="file-info">
                      <span class="file-name" [title]="file.originalFilename">{{ file.originalFilename }}</span>
                      <span class="file-size">{{ formatFileSize(file.fileSize) }}</span>
                    </div>
                    <button
                      class="btn-download-file"
                      (click)="downloadFile(file)"
                      [disabled]="downloadingFile() === file.id">
                      @if (downloadingFile() === file.id) {
                        <div class="btn-spinner-small"></div>
                      } @else {
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                          <polyline points="7 10 12 15 17 10"></polyline>
                          <line x1="12" y1="15" x2="12" y2="3"></line>
                        </svg>
                      }
                    </button>
                  </div>
                }
              </div>
            </div>

            <div class="downloads-modal-footer">
              @if (delivery()?.downloadExpiresAt) {
                <p class="expiry-notice">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"></circle>
                    <polyline points="12 6 12 12 16 14"></polyline>
                  </svg>
                  Downloads available until {{ delivery()!.downloadExpiresAt | date:'fullDate' }}
                </p>
              }
            </div>
          </div>
        </div>
      }

      <!-- Error State -->
      @if (!gallery() && !loading() && !showPasswordPrompt()) {
        <div class="error-container">
          <div class="error-card">
            <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
            <h2>Gallery Not Found</h2>
            <p>This gallery may have expired or the link is invalid.</p>
            <p class="error-help">Please contact Laura Hoffman if you believe this is an error.</p>
          </div>
        </div>
      }

      <!-- Toast Notification -->
      @if (showToast()) {
        <div class="toast-notification" [class.toast-success]="toastType() === 'success'" [class.toast-error]="toastType() === 'error'" [class.toast-info]="toastType() === 'info'">
          <div class="toast-content">
            @if (toastType() === 'success') {
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                <polyline points="22 4 12 14.01 9 11.01"></polyline>
              </svg>
            }
            @if (toastType() === 'error') {
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
              </svg>
            }
            @if (toastType() === 'info') {
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="12" x2="12" y2="16"></line>
                <line x1="12" y1="8" x2="12.01" y2="8"></line>
              </svg>
            }
            <span>{{ toastMessage() }}</span>
          </div>
        </div>
      }
    </div>
  `,
  styleUrls: ['./shared-gallery.component.scss']
})
export class SharedGalleryComponent implements OnInit, OnDestroy {
  private tenantService = inject(TenantService);

  gallery = signal<PersonalGallery | null>(null);
  loading = signal(true);
  showPasswordPrompt = signal(false);
  showLightbox = signal(false);
  currentImageIndex = signal(0);
  password = '';
  passwordError = signal('');
  subscriptionTier = signal<'basic' | 'premium' | 'enterprise' | null>(null);

  // Computed theme (merges gallery theme with defaults)
  effectiveTheme = computed<GalleryTheme>(() => {
    const galleryTheme = this.gallery()?.theme;
    if (!galleryTheme) {
      return DEFAULT_GALLERY_THEME;
    }
    // Deep merge with defaults
    return {
      presetId: galleryTheme.presetId,
      layout: { ...DEFAULT_GALLERY_THEME.layout, ...galleryTheme.layout },
      hero: { ...DEFAULT_GALLERY_THEME.hero, ...galleryTheme.hero },
      colors: galleryTheme.colors,
      effects: { ...DEFAULT_GALLERY_THEME.effects, ...galleryTheme.effects },
      lightbox: { ...DEFAULT_GALLERY_THEME.lightbox, ...galleryTheme.lightbox },
    };
  });

  // Client selections state
  favorites = signal<Set<string>>(new Set());
  cart = signal<Set<string>>(new Set());
  showCartModal = signal(false);
  submitting = signal(false);
  clientNotes = '';

  // Toast notification state
  showToast = signal(false);
  toastMessage = signal('');
  toastType = signal<'success' | 'error' | 'info'>('success');

  // Delivery download state
  delivery = signal<GalleryDelivery | null>(null);
  showDownloadsModal = signal(false);
  downloadingFile = signal<string | null>(null);
  downloadingZip = signal(false);
  zipDownloadProgress = signal(0);
  deliveryReady = signal(false);
  deliveryExpired = signal(false);

  private deliveryService = inject(GalleryDeliveryService);

  // Thumbnail state
  thumbnails = signal<string[]>([]);
  generatingThumbnails = signal(false);

  // Track loaded images to prevent layout shift
  loadedImages = signal<Set<number>>(new Set());

  // Computed thumbnail size based on image count and viewport
  // For masonry layout, we want smaller thumbnails for better performance
  thumbnailSize = () => {
    const count = this.gallery()?.imageUrls.length || 0;
    // Masonry columns are ~400px wide on desktop, so 400px thumbnails are perfect
    if (count <= 14) return 400;
    if (count <= 21) return 350;
    if (count <= 35) return 300;
    return 250;
  };

  // Hero image (first landscape image)
  heroImageUrl = signal<string | null>(null);

  // Gallery images (all images for masonry grid)
  galleryImagesForMasonry = signal<string[]>([]);

  // Pagination state
  imagesPerPage = 20; // Load 20 images at a time
  displayedImageCount = signal(20); // Start with first 20 images

  // Expose Array for template use
  Array = Array;

  // Analytics Pro tracking
  private analyticsSession = inject(AnalyticsSessionService);
  private scrollTrackingEnabled = false;
  private galleryStartTime = 0;
  private lastScrollDepth = 0;
  private shareToken: string | null = null;

  constructor(
    private route: ActivatedRoute,
    private galleryService: PersonalGalleryService,
    public imageService: ImageService,
    private analytics: AnalyticsService
  ) { }

  ngOnInit() {
    this.shareToken = this.route.snapshot.paramMap.get('token');
    if (this.shareToken) {
      this.loadGallery(this.shareToken);
    } else {
      this.loading.set(false);
    }
  }

  ngOnDestroy() {
    // Clean up thumbnail object URLs
    this.thumbnails().forEach(url => URL.revokeObjectURL(url));

    // Clear loaded images set
    this.loadedImages.set(new Set());

    // Stop scroll tracking and send final engagement data
    this.stopScrollTracking();
  }

  /**
   * Start scroll tracking for gallery engagement metrics
   */
  private startScrollTracking(gallery: PersonalGallery): void {
    if (typeof window === 'undefined') return;

    this.galleryStartTime = Date.now();
    this.scrollTrackingEnabled = true;
    this.lastScrollDepth = 0;

    // Track scroll depth on scroll events (debounced)
    let scrollTimeout: any;
    const scrollHandler = () => {
      if (!this.scrollTrackingEnabled) return;

      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        const scrollDepth = this.calculateScrollDepth();
        if (scrollDepth > this.lastScrollDepth) {
          this.lastScrollDepth = scrollDepth;
        }
      }, 250);
    };

    // Handler for when user leaves the page
    const beforeUnloadHandler = () => {
      this.sendEngagementData();
    };

    // Handler for when page visibility changes (tab switch, minimize)
    const visibilityChangeHandler = () => {
      if (document.visibilityState === 'hidden') {
        this.sendEngagementData();
      }
    };

    window.addEventListener('scroll', scrollHandler);
    window.addEventListener('beforeunload', beforeUnloadHandler);
    document.addEventListener('visibilitychange', visibilityChangeHandler);

    // Store handlers for cleanup
    (this as any)._scrollHandler = scrollHandler;
    (this as any)._beforeUnloadHandler = beforeUnloadHandler;
    (this as any)._visibilityChangeHandler = visibilityChangeHandler;
  }

  /**
   * Stop scroll tracking and send final engagement data
   */
  private stopScrollTracking(): void {
    this.sendEngagementData();
    this.scrollTrackingEnabled = false;

    // Remove all listeners
    if ((this as any)._scrollHandler) {
      window.removeEventListener('scroll', (this as any)._scrollHandler);
    }
    if ((this as any)._beforeUnloadHandler) {
      window.removeEventListener('beforeunload', (this as any)._beforeUnloadHandler);
    }
    if ((this as any)._visibilityChangeHandler) {
      document.removeEventListener('visibilitychange', (this as any)._visibilityChangeHandler);
    }
  }

  /**
   * Send engagement data to analytics (called on page leave/hide)
   */
  private engagementDataSent = false;
  private sendEngagementData(): void {
    // Prevent sending multiple times
    if (this.engagementDataSent) return;

    const gallery = this.gallery();
    if (gallery && this.galleryStartTime > 0) {
      const timeOnGallery = Math.round((Date.now() - this.galleryStartTime) / 1000);

      // Only track if user spent more than 3 seconds
      if (timeOnGallery > 3) {
        this.engagementDataSent = true;
        this.analytics.trackGalleryScrollDepth(
          gallery.id || this.shareToken || '',
          this.lastScrollDepth,
          timeOnGallery,
          gallery.tenantId
        );
      }
    }
  }

  /**
   * Calculate current scroll depth as a percentage
   */
  private calculateScrollDepth(): number {
    if (typeof window === 'undefined' || typeof document === 'undefined') return 0;

    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;

    if (docHeight <= 0) return 100;

    return Math.min(100, Math.round((scrollTop / docHeight) * 100));
  }

  loadGallery(shareToken: string, password?: string) {
    this.loading.set(true);
    this.passwordError.set('');

    this.galleryService.getGalleryByShareToken(shareToken, password).subscribe({
      next: (gallery) => {
        this.loading.set(false);
        if (gallery) {
          this.gallery.set(gallery);
          this.showPasswordPrompt.set(false);

          // Track successful password if one was provided
          if (password !== undefined) {
            this.analytics.trackGalleryPasswordAttempt(shareToken, true);
          }

          // Track gallery view
          this.analytics.trackGalleryView(
            gallery.id || shareToken,
            gallery.title,
            gallery.imageUrls.length,
            gallery.tenantId
          );

          // Track gallery access for Analytics Pro (funnel tracking)
          this.analytics.trackGalleryAccess(
            gallery.id || shareToken,
            gallery.title,
            gallery.tenantId
          );

          // Start scroll tracking for engagement metrics
          this.startScrollTracking(gallery);

          // Load existing selections if any
          if (gallery.clientSelections) {
            this.favorites.set(new Set(gallery.clientSelections.favorites));
            this.cart.set(new Set(gallery.clientSelections.cart));
          }

          // Find first landscape image for hero and set up gallery images
          this.setupGalleryImages();

          // Load delivery status for download banner
          this.loadDeliveryStatus();

          // Load tenant subscription tier for branding
          this.loadSubscriptionTier(gallery.tenantId);
        } else {
          this.gallery.set(null);
        }
      },
      error: (error) => {
        this.loading.set(false);
        if (error.message === 'Invalid password') {
          this.showPasswordPrompt.set(true);
          if (password !== undefined) {
            this.passwordError.set('Incorrect password. Please try again.');
            // Track failed password attempt
            this.analytics.trackGalleryPasswordAttempt(shareToken, false);
          }
        } else {
          console.error('Error loading gallery:', error);
          this.analytics.trackError(error.message, 'gallery_load');
          this.gallery.set(null);
        }
      }
    });
  }

  private async loadSubscriptionTier(tenantId: string) {
    try {
      const tier = await this.tenantService.getSubscriptionTier(tenantId);
      this.subscriptionTier.set(tier);
    } catch (error) {
      console.error('Error loading subscription tier:', error);
      // Default to basic if error (show branding)
      this.subscriptionTier.set('basic');
    }
  }

  private async setupGalleryImages() {
    const gallery = this.gallery();
    if (!gallery || gallery.imageUrls.length === 0) return;

    // Reset loaded images state
    this.loadedImages.set(new Set());

    // Use custom hero image if available, otherwise find first landscape image
    if (gallery.heroImageUrl) {
      this.heroImageUrl.set(gallery.heroImageUrl);
    } else {
      // Find first landscape image for hero
      let heroIndex = 0;
      for (let i = 0; i < gallery.imageUrls.length; i++) {
        const imageUrl = this.imageService.getImageUrl(gallery.imageUrls[i]);
        const isLandscape = await this.isImageLandscape(imageUrl);
        if (isLandscape) {
          heroIndex = i;
          break;
        }
      }
      this.heroImageUrl.set(gallery.imageUrls[heroIndex]);
    }

    // Set remaining images for masonry grid (all images, hero will be in the grid too for simplicity)
    this.galleryImagesForMasonry.set(gallery.imageUrls);

    // Skip thumbnail generation - use webp images directly for faster loading
    // this.generateThumbnails();
  }

  private isImageLandscape(imageUrl: string): Promise<boolean> {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        resolve(img.width > img.height);
      };
      img.onerror = () => {
        resolve(true); // Default to landscape if error
      };
      img.src = imageUrl;
    });
  }

  submitPassword(event: Event) {
    event.preventDefault();
    const shareToken = this.route.snapshot.paramMap.get('token');
    if (shareToken && this.password) {
      this.loadGallery(shareToken, this.password);
    }
  }

  private generateThumbnails() {
    const gallery = this.gallery();
    if (!gallery) return;

    this.generatingThumbnails.set(true);
    const startTime = performance.now();

    const thumbnailPromises = gallery.imageUrls.map(imageUrl =>
      this.createThumbnail(this.imageService.getImageUrl(imageUrl))
    );

    Promise.all(thumbnailPromises).then(thumbs => {
      const duration = performance.now() - startTime;
      this.thumbnails.set(thumbs);
      this.generatingThumbnails.set(false);

      // Track thumbnail generation performance
      this.analytics.trackThumbnailGeneration(gallery.imageUrls.length, duration);
    }).catch(error => {
      console.error('Error generating thumbnails:', error);
      this.analytics.trackError(error.message, 'thumbnail_generation');
      this.generatingThumbnails.set(false);
    });
  }

  private async createThumbnail(imageUrl: string): Promise<string> {
    return new Promise((resolve) => {
      const img = new Image();

      // Enable CORS to avoid tainted canvas errors
      img.crossOrigin = 'anonymous';

      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');

          if (!ctx) {
            console.warn('Could not get canvas context, using original image');
            resolve(imageUrl);
            return;
          }

          // Dynamic thumbnail size based on image count
          const maxSize = this.thumbnailSize();
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > maxSize) {
              height = (height * maxSize) / width;
              width = maxSize;
            }
          } else {
            if (height > maxSize) {
              width = (width * maxSize) / height;
              height = maxSize;
            }
          }

          canvas.width = width;
          canvas.height = height;

          // Draw scaled image
          ctx.drawImage(img, 0, 0, width, height);

          // Convert to blob URL with quality based on count
          const count = this.gallery()?.imageUrls.length || 0;
          const quality = count > 35 ? 0.75 : 0.85;

          canvas.toBlob((blob) => {
            if (blob) {
              const blobUrl = URL.createObjectURL(blob);
              resolve(blobUrl);
            } else {
              // Fallback to original URL if blob creation fails
              console.warn('Blob creation failed, using original image:', imageUrl);
              resolve(imageUrl);
            }
          }, 'image/jpeg', quality);
        } catch (error) {
          // If canvas operations fail (e.g., due to CORS), use original image
          console.warn('Canvas operation failed, using original image:', error);
          resolve(imageUrl);
        }
      };

      img.onerror = (error) => {
        // Fallback to original on error
        console.error('Image load failed:', imageUrl, error);
        resolve(imageUrl);
      };

      img.src = imageUrl;
    });
  }

  openLightbox(index: number, event?: Event) {
    this.currentImageIndex.set(index);
    this.showLightbox.set(true);
    document.body.style.overflow = 'hidden';

    // Track lightbox open
    const gallery = this.gallery();
    if (gallery) {
      this.analytics.trackImageLightboxOpen(index, gallery.imageUrls.length);

      // Track lightbox open for Analytics Pro
      this.analytics.trackLightboxOpenPro(
        gallery.id || this.shareToken || '',
        index,
        gallery.imageUrls.length,
        gallery.tenantId
      );

      // Track image view for Analytics Pro
      const imageUrl = gallery.imageUrls[index];
      if (imageUrl) {
        this.analytics.trackImageViewPro(
          gallery.id || this.shareToken || '',
          index,
          imageUrl,
          gallery.tenantId
        );
      }
    }
  }

  closeLightbox() {
    this.showLightbox.set(false);
    document.body.style.overflow = '';
  }

  nextImage(event: Event) {
    event.stopPropagation();
    const gallery = this.gallery();
    if (gallery && this.currentImageIndex() < gallery.imageUrls.length - 1) {
      const newIndex = this.currentImageIndex() + 1;
      this.currentImageIndex.set(newIndex);
      this.analytics.trackImageNavigation('next', newIndex);

      // Track image view for Analytics Pro
      const imageUrl = gallery.imageUrls[newIndex];
      if (imageUrl) {
        this.analytics.trackImageViewPro(
          gallery.id || this.shareToken || '',
          newIndex,
          imageUrl,
          gallery.tenantId
        );
      }
    }
  }

  previousImage(event: Event) {
    event.stopPropagation();
    const gallery = this.gallery();
    if (gallery && this.currentImageIndex() > 0) {
      const newIndex = this.currentImageIndex() - 1;
      this.currentImageIndex.set(newIndex);
      this.analytics.trackImageNavigation('previous', newIndex);

      // Track image view for Analytics Pro
      const imageUrl = gallery.imageUrls[newIndex];
      if (imageUrl) {
        this.analytics.trackImageViewPro(
          gallery.id || this.shareToken || '',
          newIndex,
          imageUrl,
          gallery.tenantId
        );
      }
    }
  }

  scrollToGallery() {
    const galleryElement = document.getElementById('masonry-gallery');
    if (galleryElement) {
      galleryElement.scrollIntoView({ behavior: 'smooth', block: 'start' });

      // Track scroll to gallery
      const gallery = this.gallery();
      if (gallery) {
        this.analytics.trackGalleryScrollToImages(gallery.id || 'unknown');
      }
    }
  }

  getImageSrc(index: number, relativeUrl: string): string {
    // Use server-side generated thumbnail for grid display
    const fullUrl = this.imageService.getImageUrl(relativeUrl);
    return getThumbnailUrl(fullUrl);
  }

  /** Get thumbnail URL for a relative image path */
  getThumbUrl(relativeUrl: string): string {
    const fullUrl = this.imageService.getImageUrl(relativeUrl);
    return getThumbnailUrl(fullUrl);
  }

  onImageLoad(index: number): void {
    // Mark image as loaded to trigger fade-in animation
    const loaded = new Set(this.loadedImages());
    loaded.add(index);
    this.loadedImages.set(loaded);
  }

  isImageLoaded(index: number): boolean {
    return this.loadedImages().has(index);
  }

  onImageError(event: Event, relativeUrl: string): void {
    // If thumbnail fails, try loading the original image
    const img = event.target as HTMLImageElement;
    const originalUrl = this.imageService.getImageUrl(relativeUrl);

    if (img.src !== originalUrl) {
      console.warn('Thumbnail failed to load, falling back to original:', img.src);
      this.analytics.trackImageError(relativeUrl, 'thumbnail_load_failed');
      img.src = originalUrl;
    } else {
      console.error('Original image also failed to load:', originalUrl);
      this.analytics.trackImageError(relativeUrl, 'image_load_failed');
    }
  }

  // Pagination methods
  getVisibleImages(): string[] {
    return this.galleryImagesForMasonry().slice(0, this.displayedImageCount());
  }

  hasMoreImages(): boolean {
    return this.displayedImageCount() < this.galleryImagesForMasonry().length;
  }

  loadMoreImages(): void {
    const currentCount = this.displayedImageCount();
    const totalImages = this.galleryImagesForMasonry().length;
    const newCount = Math.min(currentCount + this.imagesPerPage, totalImages);
    this.displayedImageCount.set(newCount);

    // Track pagination
    this.analytics.trackCustomEvent('gallery_load_more', {
      previousCount: currentCount,
      newCount: newCount,
      totalImages: totalImages
    });
  }

  // Client selection methods
  toggleFavorite(imageUrl: string, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }

    const currentFavorites = new Set(this.favorites());
    if (currentFavorites.has(imageUrl)) {
      currentFavorites.delete(imageUrl);
    } else {
      currentFavorites.add(imageUrl);
    }
    this.favorites.set(currentFavorites);

    // Auto-save selections
    this.saveSelections();
  }

  toggleCart(imageUrl: string, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }

    const currentCart = new Set(this.cart());
    if (currentCart.has(imageUrl)) {
      currentCart.delete(imageUrl);
    } else {
      currentCart.add(imageUrl);
    }
    this.cart.set(currentCart);

    // Auto-save selections
    this.saveSelections();
  }

  isFavorite(imageUrl: string): boolean {
    return this.favorites().has(imageUrl);
  }

  isInCart(imageUrl: string): boolean {
    return this.cart().has(imageUrl);
  }

  private saveSelections(): void {
    const gallery = this.gallery();
    if (!gallery || !gallery.id) return;

    this.galleryService.updateClientSelections(
      gallery.id,
      Array.from(this.favorites()),
      Array.from(this.cart()),
      false
    ).subscribe({
      next: () => {
        console.log('Selections saved');
      },
      error: (error) => {
        console.error('Error saving selections:', error);
      }
    });
  }

  openCartModal(): void {
    this.showCartModal.set(true);
    document.body.style.overflow = 'hidden';
  }

  closeCartModal(): void {
    this.showCartModal.set(false);
    document.body.style.overflow = '';
  }

  submitSelections(): void {
    const gallery = this.gallery();
    if (!gallery || !gallery.id) return;

    if (this.cart().size === 0) {
      this.showToastMessage('Please add at least one image to your cart before submitting.', 'error');
      return;
    }

    this.submitting.set(true);

    this.galleryService.updateClientSelections(
      gallery.id,
      Array.from(this.favorites()),
      Array.from(this.cart()),
      true,
      this.clientNotes
    ).subscribe({
      next: () => {
        this.submitting.set(false);
        this.showToastMessage('Your selections have been submitted successfully!', 'success');
        this.analytics.trackCustomEvent('gallery_selections_submitted', {
          galleryId: gallery.id,
          favoritesCount: this.favorites().size,
          cartCount: this.cart().size
        });

        // Update local gallery data
        const updatedGallery = { ...gallery };
        if (!updatedGallery.clientSelections) {
          updatedGallery.clientSelections = {
            favorites: [],
            cart: [],
            isSubmitted: false
          };
        }
        updatedGallery.clientSelections.isSubmitted = true;
        updatedGallery.clientSelections.submittedAt = new Date();
        this.gallery.set(updatedGallery);

        this.closeCartModal();
      },
      error: (error) => {
        console.error('Error submitting selections:', error);
        this.submitting.set(false);
        this.showToastMessage('Failed to submit selections. Please try again.', 'error');
      }
    });
  }

  showToastMessage(message: string, type: 'success' | 'error' | 'info' = 'success'): void {
    this.toastMessage.set(message);
    this.toastType.set(type);
    this.showToast.set(true);

    // Auto-hide after 4 seconds
    setTimeout(() => {
      this.showToast.set(false);
    }, 4000);
  }

  // ============================================================================
  // Delivery Download Methods
  // ============================================================================

  private loadDeliveryStatus(): void {
    const gallery = this.gallery();
    if (!gallery?.id) return;

    // Check if delivery exists in clientSelections
    const deliveryData = gallery.clientSelections?.delivery;
    if (deliveryData) {
      this.delivery.set(deliveryData);

      // Check delivery status
      if (deliveryData.status === 'ready') {
        // Check if expired
        const now = new Date();
        const expiresAt = deliveryData.downloadExpiresAt instanceof Date
          ? deliveryData.downloadExpiresAt
          : new Date(deliveryData.downloadExpiresAt);

        if (now > expiresAt) {
          this.deliveryExpired.set(true);
          this.deliveryReady.set(false);
        } else {
          this.deliveryReady.set(true);
          this.deliveryExpired.set(false);
        }
      } else if (deliveryData.status === 'expired') {
        this.deliveryExpired.set(true);
        this.deliveryReady.set(false);
      } else {
        this.deliveryReady.set(false);
        this.deliveryExpired.set(false);
      }
    }
  }

  openDownloadsModal(): void {
    this.showDownloadsModal.set(true);
    document.body.style.overflow = 'hidden';

    // Track modal open
    this.analytics.trackCustomEvent('downloads_modal_opened', {
      galleryId: this.gallery()?.id,
      fileCount: this.delivery()?.files?.length || 0
    });
  }

  closeDownloadsModal(): void {
    this.showDownloadsModal.set(false);
    document.body.style.overflow = '';
  }

  async downloadFile(file: DeliveryFile): Promise<void> {
    const gallery = this.gallery();
    if (!gallery?.id) return;

    this.downloadingFile.set(file.id);

    try {
      // Fetch the file
      const response = await fetch(file.downloadUrl);
      if (!response.ok) {
        throw new Error('Failed to download file');
      }

      const blob = await response.blob();

      // Trigger browser download
      saveAs(blob, file.originalFilename);

      // Record download for analytics
      this.deliveryService.recordDownload(gallery.id, file.id).subscribe({
        error: (err) => console.error('Failed to record download:', err)
      });

      // Track download
      this.analytics.trackCustomEvent('delivery_file_downloaded', {
        galleryId: gallery.id,
        fileId: file.id,
        fileName: file.originalFilename,
        fileSize: file.fileSize
      });

      this.showToastMessage('Download started!', 'success');
    } catch (error) {
      console.error('Download error:', error);
      this.showToastMessage('Failed to download file. Please try again.', 'error');
    } finally {
      this.downloadingFile.set(null);
    }
  }

  async downloadAllAsZip(): Promise<void> {
    const gallery = this.gallery();
    const deliveryData = this.delivery();

    if (!gallery?.id || !deliveryData?.files?.length) {
      this.showToastMessage('No files available for download.', 'error');
      return;
    }

    this.downloadingZip.set(true);
    this.zipDownloadProgress.set(0);

    try {
      const zip = new JSZip();
      const files = deliveryData.files;
      let completed = 0;

      // Download all files and add to ZIP
      for (const file of files) {
        try {
          const response = await fetch(file.downloadUrl);
          if (!response.ok) {
            console.warn(`Failed to fetch ${file.originalFilename}`);
            continue;
          }

          const blob = await response.blob();
          zip.file(file.originalFilename, blob);

          completed++;
          const progress = Math.round((completed / files.length) * 90); // Reserve 10% for ZIP generation
          this.zipDownloadProgress.set(progress);
        } catch (err) {
          console.warn(`Error downloading ${file.originalFilename}:`, err);
        }
      }

      // Generate ZIP file
      this.zipDownloadProgress.set(95);

      const zipBlob = await zip.generateAsync({
        type: 'blob',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 }
      }, (metadata) => {
        const progress = 90 + Math.round(metadata.percent * 0.1);
        this.zipDownloadProgress.set(progress);
      });

      this.zipDownloadProgress.set(100);

      // Generate filename
      const galleryTitle = gallery.title.replace(/[^a-z0-9]/gi, '_').toLowerCase();
      const zipFilename = `${galleryTitle}_photos.zip`;

      // Trigger download
      saveAs(zipBlob, zipFilename);

      // Record downloads for all files
      for (const file of files) {
        this.deliveryService.recordDownload(gallery.id, file.id).subscribe({
          error: (err) => console.error('Failed to record download:', err)
        });
      }

      // Track ZIP download
      this.analytics.trackCustomEvent('delivery_zip_downloaded', {
        galleryId: gallery.id,
        fileCount: files.length,
        totalSize: files.reduce((sum, f) => sum + f.fileSize, 0)
      });

      this.showToastMessage('Your photos are downloading!', 'success');
    } catch (error) {
      console.error('ZIP generation error:', error);
      this.showToastMessage('Failed to create ZIP file. Please try downloading individual files.', 'error');
    } finally {
      this.downloadingZip.set(false);
      this.zipDownloadProgress.set(0);
    }
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  // ============================================================================
  // Theme Helper Methods
  // ============================================================================

  getSpacingValue(): string {
    const spacing = this.effectiveTheme().layout.spacing;
    switch (spacing) {
      case 'none': return '0';
      case 'compact': return '2px';
      case 'small': return '4px';
      case 'medium': return '8px';
      case 'large': return '12px';
      default: return '4px';
    }
  }

  getRadiusValue(): string {
    const radius = this.effectiveTheme().layout.borderRadius;
    switch (radius) {
      case 'none': return '0';
      case 'small': return '0';
      case 'medium': return '4px';
      case 'large': return '8px';
      case 'full': return '9999px';
      default: return '0';
    }
  }
}
