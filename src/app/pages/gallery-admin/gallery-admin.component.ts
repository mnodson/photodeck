import { Component, OnInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { PersonalGalleryService } from '../../services/personal-gallery.service';
import { ImageService } from '../../services/image.service';
import { FirebaseStorageService } from '../../services/firebase-storage.service';
import { GalleryDeliveryService } from '../../services/gallery-delivery.service';
import { AuthService } from '../../services/auth.service';
import { AnalyticsService } from '../../services/analytics.service';
import { ContactMessageService } from '../../services/contact-message.service';
import { AdminSubnavComponent } from '../../components/admin-subnav.component';
import { GalleryThemeSettingsComponent } from '../../components/gallery-theme-settings';
import { GalleryCreationWizardComponent, GalleryCreationData } from '../../components/gallery-creation-wizard/gallery-creation-wizard.component';
import { getThumbnailUrl } from '../../utils/thumbnail.utils';
import { getGalleryPresetTheme } from '../../config/gallery-preset-themes';
import {
  PersonalGallery,
  GalleryStats,
  CreateGalleryRequest,
  DeliveryFile,
  GalleryDelivery,
  GalleryTheme,
  DEFAULT_DELIVERY_EXPIRATION_DAYS
} from '../../models/gallery.model';

@Component({
  selector: 'app-gallery-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, AdminSubnavComponent, GalleryThemeSettingsComponent, GalleryCreationWizardComponent],
  template: `
    <app-admin-subnav></app-admin-subnav>
    <div class="admin-container">
      <header class="admin-header">
        <div class="header-left">
          <h1>Gallery Management</h1>
          @if (authService.currentUser()) {
            <div class="user-info">
              <span class="user-email">{{ authService.currentUser()!.email }}</span>
            </div>
          }
        </div>
        <div class="header-actions">
          <button class="btn-primary" (click)="showWizard.set(true)">
            Create New Gallery
          </button>
        </div>
      </header>

      <!-- Gallery Creation Wizard -->
      @if (showWizard()) {
        <app-gallery-creation-wizard
          (close)="showWizard.set(false)"
          (create)="onWizardCreate($event)">
        </app-gallery-creation-wizard>
      }

      <!-- Create Gallery Form (Legacy - Hidden) -->
      @if (showCreateForm()) {
        <section class="create-form">
        <h2>Create New Gallery</h2>
        <form (submit)="createGallery($event)" class="gallery-form">
          <div class="form-row">
            <div class="form-group">
              <label for="title">Gallery Title *</label>
              <input
                type="text"
                id="title"
                [(ngModel)]="newGallery.title"
                name="title"
                required>
            </div>
            <div class="form-group">
              <label for="clientName">Client Name *</label>
              <input
                type="text"
                id="clientName"
                [(ngModel)]="newGallery.clientName"
                name="clientName"
                required>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="clientEmail">Client Email</label>
              <input
                type="email"
                id="clientEmail"
                [(ngModel)]="newGallery.clientEmail"
                name="clientEmail">
            </div>
            <div class="form-group">
              <label for="expirationDays">Expiration (days) *</label>
              <input
                type="number"
                id="expirationDays"
                [(ngModel)]="newGallery.expirationDays"
                name="expirationDays"
                min="1"
                required>
            </div>
          </div>

          <div class="form-group">
            <label for="description">Description</label>
            <textarea
              id="description"
              [(ngModel)]="newGallery.description"
              name="description"
              rows="3"></textarea>
          </div>

          <div class="form-group">
            <label for="password">Password Protection (optional)</label>
            <input
              type="text"
              id="password"
              [(ngModel)]="newGallery.password"
              name="password"
              autocomplete="off"
              placeholder="Leave blank for no password">
          </div>

          <div class="form-group">
            <label for="imageFiles">Upload Images *</label>
            <input
              type="file"
              id="imageFiles"
              accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
              multiple
              (change)="onFilesSelected($event)"
              #fileInput
              class="file-input">
            <small>Select JPEG, PNG, GIF, or WebP images (max 25MB each). Images will be automatically converted to WebP format for optimal performance.</small>
          </div>

          @if (convertingToWebP()) {
            <div class="form-group">
              <div class="conversion-progress">
                <div class="progress-spinner"></div>
                <span>{{ conversionProgress() }}</span>
              </div>
            </div>
          }

          @if (generatingThumbnails()) {
            <div class="form-group">
              <div class="thumbnail-loading">
                <div class="progress-spinner"></div>
                <span>Generating thumbnails for {{ selectedFiles().length }} images...</span>
              </div>
            </div>
          }

          @if (imagePreviews().length > 0 && !generatingThumbnails() && !convertingToWebP()) {
            <div class="form-group">
              <label>Selected Images ({{ selectedFiles().length }}) - Click an image to set as hero</label>
              <div class="image-previews" [style.--thumbnail-size.px]="thumbnailSize()">
                @for (preview of imagePreviews(); track preview; let i = $index) {
                  <div
                    class="preview-item"
                    [class.hero-selected]="selectedHeroIndex() === i"
                    (click)="selectHeroImage(i)">
                    <img
                      [src]="preview"
                      [alt]="selectedFiles()[i].name"
                      loading="lazy"
                      decoding="async">
                    @if (selectedHeroIndex() === i) {
                      <div class="hero-badge">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                        </svg>
                        <span>Hero</span>
                      </div>
                    }
                    <div class="preview-overlay">
                      <span class="preview-filename">{{ selectedFiles()[i].name }}</span>
                      <button type="button" class="btn-remove" (click)="removeFile(i); $event.stopPropagation()">×</button>
                    </div>
                  </div>
                }
              </div>
            </div>
          }

          @if (uploadProgress()) {
            <div class="upload-progress">
              <div class="progress-spinner"></div>
              <span>{{ uploadProgress() }}</span>
            </div>
          }

          <!-- Gallery Theme Selection -->
          @if (selectedFiles().length > 0 && !generatingThumbnails() && !convertingToWebP()) {
            <div class="form-group theme-selector-section">
              <app-gallery-theme-settings
                [initialTheme]="selectedTheme()"
                (themeChange)="onThemeChange($event)">
              </app-gallery-theme-settings>
            </div>
          }

          <div class="form-actions">
            <button type="submit" class="btn-primary" [disabled]="creating() || uploading() || convertingToWebP()">
              {{ uploading() ? uploadProgress() : (creating() ? 'Creating...' : 'Create Gallery') }}
            </button>
            <button type="button" class="btn-secondary" (click)="toggleCreateForm()" [disabled]="convertingToWebP()">
              Cancel
            </button>
          </div>

        </form>
        </section>
      }

      <!-- Success Banner (shown after form is hidden) -->
      @if (createdShareUrl() && !showCreateForm()) {
        <section class="success-banner">
          <div class="success-content">
            <div class="success-header">
              <h3>Gallery Created Successfully!</h3>
              <button type="button" class="btn-close" (click)="dismissSuccess()">×</button>
            </div>
            <p>Share this link with your client:</p>
            <div class="share-url-box">
              <input
                type="text"
                [value]="createdShareUrl()"
                readonly
                #shareUrlInput>
              <div class="button-group">
                <button type="button" class="btn-copy" (click)="copyToClipboard(shareUrlInput)">
                  Copy Link
                </button>
                <button type="button" class="btn-view" (click)="openGallery(createdShareUrl())">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                    <polyline points="15 3 21 3 21 9"></polyline>
                    <line x1="10" y1="14" x2="21" y2="3"></line>
                  </svg>
                  View
                </button>
              </div>
            </div>

            <!-- Gallery Ready Status -->
            <div class="deployment-status status-ready">
              <div class="status-icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                  <polyline points="22 4 12 14.01 9 11.01"></polyline>
                </svg>
              </div>
              <div class="status-content">
                <strong>Gallery Ready!</strong>
                <p>Your images are live and the gallery is ready to view.</p>
              </div>
            </div>
          </div>
        </section>
      }

      <!-- Password Regeneration Modal -->
      @if (regeneratedPassword()) {
        <section class="password-modal-overlay" (click)="dismissPasswordModal()">
          <div class="password-modal" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h3>New Password Generated</h3>
              <button type="button" class="btn-close" (click)="dismissPasswordModal()">×</button>
            </div>
            <div class="modal-body">
              <p>A new password has been generated for gallery: <strong>{{ regeneratedPasswordGalleryTitle() }}</strong></p>
              <div class="password-display">
                <input
                  type="text"
                  [value]="regeneratedPassword()"
                  readonly
                  #passwordInput>
                <button type="button" class="btn-copy" (click)="copyToClipboard(passwordInput)">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                  </svg>
                  Copy
                </button>
              </div>
              <p class="warning-text">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                  <line x1="12" y1="9" x2="12" y2="13"></line>
                  <line x1="12" y1="17" x2="12.01" y2="17"></line>
                </svg>
                Make sure to save this password and share it with the client. It won't be shown again.
              </p>
            </div>
          </div>
        </section>
      }

      <!-- Statistics -->
      @if (stats()) {
        <section class="stats-section">
          <h2>Statistics</h2>
          <div class="stats-grid">
            <div class="stat-card stat-total">
              <div class="stat-icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <rect x="3" y="3" width="7" height="7" rx="1"></rect>
                  <rect x="14" y="3" width="7" height="7" rx="1"></rect>
                  <rect x="14" y="14" width="7" height="7" rx="1"></rect>
                  <rect x="3" y="14" width="7" height="7" rx="1"></rect>
                </svg>
              </div>
              <div class="stat-content">
                <div class="stat-value">{{ stats()!.totalGalleries }}</div>
                <div class="stat-label">Total Galleries</div>
              </div>
              <div class="stat-glow"></div>
            </div>
            <div class="stat-card stat-active">
              <div class="stat-icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                  <polyline points="22 4 12 14.01 9 11.01"></polyline>
                </svg>
              </div>
              <div class="stat-content">
                <div class="stat-value">{{ stats()!.activeGalleries }}</div>
                <div class="stat-label">Active</div>
              </div>
              <div class="stat-glow"></div>
            </div>
            <div class="stat-card stat-expired">
              <div class="stat-icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <circle cx="12" cy="12" r="10"></circle>
                  <polyline points="12 6 12 12 16 14"></polyline>
                </svg>
              </div>
              <div class="stat-content">
                <div class="stat-value">{{ stats()!.expiredGalleries }}</div>
                <div class="stat-label">Expired</div>
              </div>
              <div class="stat-glow"></div>
            </div>
            <div class="stat-card stat-views">
              <div class="stat-icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                  <circle cx="12" cy="12" r="3"></circle>
                </svg>
              </div>
              <div class="stat-content">
                <div class="stat-value">{{ stats()!.totalViews }}</div>
                <div class="stat-label">Total Views</div>
              </div>
              <div class="stat-glow"></div>
            </div>
          </div>
        </section>
      }

      <!-- Galleries List -->
      <section class="galleries-section">
        <div class="section-header">
          <h2>Active Galleries</h2>
          <div class="filter-controls">
            <div class="view-toggle">
              <button
                class="view-toggle-btn"
                [class.active]="viewMode() === 'table'"
                (click)="viewMode.set('table')"
                title="Table view">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <line x1="8" y1="6" x2="21" y2="6"></line>
                  <line x1="8" y1="12" x2="21" y2="12"></line>
                  <line x1="8" y1="18" x2="21" y2="18"></line>
                  <line x1="3" y1="6" x2="3.01" y2="6"></line>
                  <line x1="3" y1="12" x2="3.01" y2="12"></line>
                  <line x1="3" y1="18" x2="3.01" y2="18"></line>
                </svg>
              </button>
              <button
                class="view-toggle-btn"
                [class.active]="viewMode() === 'cards'"
                (click)="viewMode.set('cards')"
                title="Card view">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect x="3" y="3" width="7" height="7"></rect>
                  <rect x="14" y="3" width="7" height="7"></rect>
                  <rect x="14" y="14" width="7" height="7"></rect>
                  <rect x="3" y="14" width="7" height="7"></rect>
                </svg>
              </button>
            </div>
            <button
              class="btn-secondary"
              (click)="loadGalleries()"
              [disabled]="loading()">
              Refresh
            </button>
            <button
              class="btn-secondary"
              (click)="cleanupExpired()">
              Cleanup Expired
            </button>
          </div>
        </div>

        @if (loading()) {
          <div class="loading">
            <div class="loading-spinner"></div>
            Loading galleries...
          </div>
        }

        @if (!loading()) {
          @if (galleries().length === 0) {
            <div class="empty-state">
              <p>No galleries found. Create your first gallery above!</p>
            </div>
          }

          <!-- Table View -->
          @if (viewMode() === 'table' && galleries().length > 0) {
            <div class="galleries-table-container">
              <table class="galleries-table">
                <thead>
                  <tr>
                    <th class="col-title">Gallery</th>
                    <th class="col-client">Client</th>
                    <th class="col-theme">Style</th>
                    <th class="col-progress">Progress</th>
                    <th class="col-actions">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  @for (gallery of galleries(); track gallery.id) {
                    <tr
                      [class.expired]="isExpired(gallery)"
                      [class.expanded]="expandedRowId() === gallery.id"
                      (click)="toggleExpandedRow(gallery.id, $event)">
                      <td class="col-title">
                        <div class="table-title-cell">
                          <svg
                            class="expand-icon"
                            [class.rotated]="expandedRowId() === gallery.id"
                            xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="9 18 15 12 9 6"></polyline>
                          </svg>
                          <span class="gallery-title">{{ gallery.title }}</span>
                          @if (gallery.password) {
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="lock-icon">
                              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                              <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                            </svg>
                          }
                        </div>
                      </td>
                      <td class="col-client">{{ gallery.clientName }}</td>
                      <td class="col-theme">
                        <span class="theme-badge">{{ getThemeName(gallery) }}</span>
                      </td>
                      <td class="col-progress">
                        <div class="progress-dots">
                          <div class="progress-dot completed">
                            <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                              <polyline points="20 6 9 17 4 12"></polyline>
                            </svg>
                            <span class="progress-tooltip">Created<small>{{ gallery.createdAt | date:'MMM d' }}</small></span>
                          </div>
                          <div class="progress-connector" [class.completed]="gallery.lastAccessedAt"></div>
                          <div class="progress-dot" [class.completed]="gallery.lastAccessedAt">
                            @if (gallery.lastAccessedAt) {
                              <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                                <polyline points="20 6 9 17 4 12"></polyline>
                              </svg>
                            }
                            <span class="progress-tooltip">
                              Viewed
                              <small>{{ gallery.lastAccessedAt ? (gallery.lastAccessedAt | date:'MMM d') : 'Pending' }}</small>
                            </span>
                          </div>
                          <div class="progress-connector" [class.completed]="gallery.clientSelections?.isSubmitted"></div>
                          <div class="progress-dot" [class.completed]="gallery.clientSelections?.isSubmitted">
                            @if (gallery.clientSelections?.isSubmitted) {
                              <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                                <polyline points="20 6 9 17 4 12"></polyline>
                              </svg>
                            }
                            <span class="progress-tooltip">
                              Selections
                              <small>{{ gallery.clientSelections?.submittedAt ? (gallery.clientSelections?.submittedAt | date:'MMM d') : 'Pending' }}</small>
                            </span>
                          </div>
                          <div class="progress-connector" [class.completed]="gallery.clientSelections?.delivery?.status === 'ready'"></div>
                          <div class="progress-dot" [class.completed]="gallery.clientSelections?.delivery?.status === 'ready'">
                            @if (gallery.clientSelections?.delivery?.status === 'ready') {
                              <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                                <polyline points="20 6 9 17 4 12"></polyline>
                              </svg>
                            }
                            <span class="progress-tooltip">
                              Delivered
                              <small>{{ gallery.clientSelections?.delivery?.status === 'ready' ? (gallery.clientSelections?.delivery?.files?.length + ' files') : 'Pending' }}</small>
                            </span>
                          </div>
                          <div class="progress-connector" [class.completed]="gallery.clientSelections?.delivery?.clientDownloadedAt"></div>
                          <div class="progress-dot" [class.completed]="gallery.clientSelections?.delivery?.clientDownloadedAt">
                            @if (gallery.clientSelections?.delivery?.clientDownloadedAt) {
                              <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                                <polyline points="20 6 9 17 4 12"></polyline>
                              </svg>
                            }
                            <span class="progress-tooltip">
                              Downloaded
                              <small>{{ gallery.clientSelections?.delivery?.clientDownloadedAt ? (gallery.clientSelections?.delivery?.clientDownloadedAt | date:'MMM d') : 'Pending' }}</small>
                            </span>
                          </div>
                        </div>
                      </td>
                      <td class="col-actions">
                        <div class="table-actions">
                          <button class="btn-table-action" (click)="copyShareUrl(gallery.shareToken); $event.stopPropagation()" title="Copy link">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                              <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                            </svg>
                          </button>
                          <button class="btn-table-action" (click)="openGallery(getShareUrl(gallery.shareToken)); $event.stopPropagation()" title="View gallery">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                              <polyline points="15 3 21 3 21 9"></polyline>
                              <line x1="10" y1="14" x2="21" y2="3"></line>
                            </svg>
                          </button>
                          <div class="dropdown-container">
                            <button
                              class="btn-table-action"
                              (click)="toggleDropdown(gallery.id, $event)"
                              [class.active]="openDropdownId() === gallery.id"
                              title="More actions">
                              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <circle cx="12" cy="12" r="1"></circle>
                                <circle cx="12" cy="5" r="1"></circle>
                                <circle cx="12" cy="19" r="1"></circle>
                              </svg>
                            </button>
                            @if (openDropdownId() === gallery.id) {
                              <div class="dropdown-menu" (click)="$event.stopPropagation()">
                                <button class="dropdown-item" (click)="extendGallery(gallery.id, 7); closeDropdown()" [disabled]="!gallery.isActive">
                                  Extend 7 Days
                                </button>
                                <button class="dropdown-item" (click)="extendGallery(gallery.id, 30); closeDropdown()" [disabled]="!gallery.isActive">
                                  Extend 30 Days
                                </button>
                                <button class="dropdown-item" (click)="regeneratePassword(gallery.id, gallery.title); closeDropdown()">
                                  Regenerate Password
                                </button>
                                @if (gallery.clientSelections?.isSubmitted && !gallery.clientSelections?.deliveredAt) {
                                  <button class="dropdown-item confirm-delivery" (click)="openDeliveryModal(gallery); closeDropdown()">
                                    Upload Deliverables
                                  </button>
                                }
                                <button class="dropdown-item delete" (click)="deleteGallery(gallery.id); closeDropdown()">
                                  Delete
                                </button>
                              </div>
                            }
                          </div>
                        </div>
                      </td>
                    </tr>
                    <!-- Expanded Details Row -->
                    @if (expandedRowId() === gallery.id) {
                      <tr class="expanded-row">
                        <td colspan="5">
                          <div class="expanded-content">
                            <div class="expanded-grid">
                              <!-- Left: Gallery Info -->
                              <div class="expanded-section">
                                <h4>Gallery Details</h4>
                                <div class="detail-list">
                                  @if (gallery.description) {
                                    <div class="detail-item">
                                      <span class="detail-label">Description</span>
                                      <span class="detail-value">{{ gallery.description }}</span>
                                    </div>
                                  }
                                  <div class="detail-item">
                                    <span class="detail-label">Images</span>
                                    <span class="detail-value">{{ gallery.imageUrls.length }} photos</span>
                                  </div>
                                  <div class="detail-item">
                                    <span class="detail-label">Created</span>
                                    <span class="detail-value">{{ gallery.createdAt | date:'MMM d, y' }}</span>
                                  </div>
                                  <div class="detail-item">
                                    <span class="detail-label">Expires</span>
                                    <span class="detail-value" [class.warning]="isExpiringSoon(gallery)">{{ gallery.expiresAt | date:'MMM d, y' }}</span>
                                  </div>
                                  <div class="detail-item">
                                    <span class="detail-label">Views</span>
                                    <span class="detail-value">{{ gallery.accessCount }}</span>
                                  </div>
                                  @if (gallery.clientEmail) {
                                    <div class="detail-item">
                                      <span class="detail-label">Client Email</span>
                                      <span class="detail-value">{{ gallery.clientEmail }}</span>
                                    </div>
                                  }
                                </div>
                              </div>

                              <!-- Middle: Selections Info -->
                              <div class="expanded-section">
                                <h4>Client Selections</h4>
                                @if (gallery.clientSelections?.isSubmitted) {
                                  <div class="detail-list">
                                    <div class="detail-item">
                                      <span class="detail-label">Status</span>
                                      <span class="detail-value success">Submitted</span>
                                    </div>
                                    <div class="detail-item">
                                      <span class="detail-label">For Delivery</span>
                                      <span class="detail-value">{{ gallery.clientSelections?.cart?.length || 0 }} images</span>
                                    </div>
                                    <div class="detail-item">
                                      <span class="detail-label">Favorites</span>
                                      <span class="detail-value">{{ gallery.clientSelections?.favorites?.length || 0 }} images</span>
                                    </div>
                                    <div class="detail-item">
                                      <span class="detail-label">Submitted</span>
                                      <span class="detail-value">{{ gallery.clientSelections?.submittedAt | date:'MMM d, y h:mm a' }}</span>
                                    </div>
                                    @if (gallery.clientSelections?.notes) {
                                      <div class="detail-item full-width">
                                        <span class="detail-label">Notes</span>
                                        <span class="detail-value notes">{{ gallery.clientSelections?.notes }}</span>
                                      </div>
                                    }
                                  </div>
                                  <div class="expanded-actions">
                                    <button class="btn-expanded" (click)="openSelectionsModal(gallery); $event.stopPropagation()">
                                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                                        <circle cx="12" cy="12" r="3"></circle>
                                      </svg>
                                      View Selections
                                    </button>
                                    @if (!gallery.clientSelections?.delivery || gallery.clientSelections?.delivery?.status !== 'ready') {
                                      <button class="btn-expanded primary" (click)="openDeliveryModal(gallery); $event.stopPropagation()">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                                          <polyline points="17 8 12 3 7 8"></polyline>
                                          <line x1="12" y1="3" x2="12" y2="15"></line>
                                        </svg>
                                        Upload Deliverables
                                      </button>
                                    }
                                  </div>
                                } @else {
                                  <div class="empty-section">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                                      <circle cx="12" cy="12" r="10"></circle>
                                      <polyline points="12 6 12 12 16 14"></polyline>
                                    </svg>
                                    <span>Awaiting client selections</span>
                                  </div>
                                }
                              </div>

                              <!-- Right: Share Link -->
                              <div class="expanded-section">
                                <h4>Share Link</h4>
                                <div class="share-link-box">
                                  <input
                                    type="text"
                                    [value]="getShareUrl(gallery.shareToken)"
                                    readonly
                                    (click)="$event.stopPropagation()">
                                  <div class="share-actions">
                                    <button class="btn-expanded" (click)="copyShareUrl(gallery.shareToken); $event.stopPropagation()">
                                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                                      </svg>
                                      Copy
                                    </button>
                                    <button class="btn-expanded" (click)="openGallery(getShareUrl(gallery.shareToken)); $event.stopPropagation()">
                                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                                        <polyline points="15 3 21 3 21 9"></polyline>
                                        <line x1="10" y1="14" x2="21" y2="3"></line>
                                      </svg>
                                      Open
                                    </button>
                                  </div>
                                </div>
                                @if (gallery.password) {
                                  <div class="password-info">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                                      <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                                    </svg>
                                    <span>Password protected</span>
                                  </div>
                                }
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    }
                  }
                </tbody>
              </table>
            </div>
          }

          <!-- Card View -->
          @if (viewMode() === 'cards' && galleries().length > 0) {
            <div class="galleries-grid">
              @for (gallery of galleries(); track gallery.id) {
                <div
                  class="gallery-card"
                  [class.expired]="isExpired(gallery)"
                  (click)="closeDropdown()">
                  <div class="gallery-card-header">
                    <div class="gallery-info">
                      <h3>{{ gallery.title }}</h3>
                      <p class="client-name">
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                          <circle cx="12" cy="7" r="4"></circle>
                        </svg>
                        {{ gallery.clientName }}
                      </p>
                    </div>
                  <div class="header-actions">
                    @if (gallery.uploadSources?.hasLightroomUploads || gallery.metadata?.createdFrom === 'lightroom') {
                      <div class="gallery-status lightroom-badge" title="Uploaded from Lightroom Classic">
                        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"></rect>
                          <line x1="7" y1="2" x2="7" y2="22"></line>
                          <line x1="17" y1="2" x2="17" y2="22"></line>
                          <line x1="2" y1="12" x2="22" y2="12"></line>
                          <line x1="2" y1="7" x2="7" y2="7"></line>
                          <line x1="2" y1="17" x2="7" y2="17"></line>
                          <line x1="17" y1="17" x2="22" y2="17"></line>
                          <line x1="17" y1="7" x2="22" y2="7"></line>
                        </svg>
                        Lr
                      </div>
                    }
                    @if (gallery.clientSelections?.delivery?.status === 'ready') {
                      <div class="gallery-status delivery-ready">
                        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <polyline points="20 6 9 17 4 12"></polyline>
                        </svg>
                        Delivered
                      </div>
                    } @else if (gallery.clientSelections?.delivery?.status === 'partial') {
                      <div class="gallery-status delivery-partial">
                        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <circle cx="12" cy="12" r="10"></circle>
                          <line x1="12" y1="8" x2="12" y2="12"></line>
                          <line x1="12" y1="16" x2="12.01" y2="16"></line>
                        </svg>
                        Partial
                      </div>
                    } @else if (gallery.clientSelections?.cart?.length) {
                      <div class="gallery-status awaiting-delivery">
                        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <circle cx="12" cy="12" r="10"></circle>
                          <polyline points="12 6 12 12 16 14"></polyline>
                        </svg>
                        Awaiting
                      </div>
                    }
                    <div class="gallery-status" [class.active]="!isExpired(gallery)">
                      {{ isExpired(gallery) ? 'Expired' : 'Active' }}
                    </div>
                    <div class="dropdown-container">
                      <button
                        class="dropdown-toggle"
                        (click)="toggleDropdown(gallery.id, $event)"
                        [class.active]="openDropdownId() === gallery.id">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <circle cx="12" cy="12" r="1"></circle>
                          <circle cx="12" cy="5" r="1"></circle>
                          <circle cx="12" cy="19" r="1"></circle>
                        </svg>
                      </button>
                      @if (openDropdownId() === gallery.id) {
                        <div class="dropdown-menu" (click)="$event.stopPropagation()">
                          <button
                            class="dropdown-item"
                            (click)="extendGallery(gallery.id, 7); closeDropdown()"
                            [disabled]="!gallery.isActive">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                              <circle cx="12" cy="12" r="10"></circle>
                              <polyline points="12 6 12 12 16 14"></polyline>
                            </svg>
                            Extend 7 Days
                          </button>
                          <button
                            class="dropdown-item"
                            (click)="extendGallery(gallery.id, 30); closeDropdown()"
                            [disabled]="!gallery.isActive">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                              <circle cx="12" cy="12" r="10"></circle>
                              <polyline points="12 6 12 12 16 14"></polyline>
                            </svg>
                            Extend 30 Days
                          </button>
                          <button
                            class="dropdown-item"
                            (click)="regeneratePassword(gallery.id, gallery.title); closeDropdown()">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                              <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                            </svg>
                            Regenerate Password
                          </button>
                          @if (gallery.clientSelections?.isSubmitted && !gallery.clientSelections?.deliveredAt) {
                            <button
                              class="dropdown-item confirm-delivery"
                              (click)="confirmDelivery(gallery); closeDropdown()">
                              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                                <polyline points="22 4 12 14.01 9 11.01"></polyline>
                              </svg>
                              Confirm Delivery
                            </button>
                          }
                          @if (gallery.isActive) {
                            <button
                              class="dropdown-item deactivate"
                              (click)="deactivateGallery(gallery.id); closeDropdown()">
                              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <circle cx="12" cy="12" r="10"></circle>
                                <line x1="15" y1="9" x2="9" x2="15" y2="15"></line>
                                <line x1="9" y1="9" x2="15" y2="15"></line>
                              </svg>
                              Deactivate
                            </button>
                          }
                          <button
                            class="dropdown-item delete"
                            (click)="deleteGallery(gallery.id); closeDropdown()">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                              <polyline points="3 6 5 6 21 6"></polyline>
                              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                            </svg>
                            Delete
                          </button>
                        </div>
                      }
                    </div>
                  </div>
                </div>

                <div class="gallery-card-body">
                  @if (gallery.description) {
                    <p class="description">{{ gallery.description }}</p>
                  }

                  <div class="gallery-meta">
                    <div class="meta-item">
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                        <circle cx="8.5" cy="8.5" r="1.5"></circle>
                        <polyline points="21 15 16 10 5 21"></polyline>
                      </svg>
                      <span>{{ gallery.imageUrls.length }} images</span>
                    </div>
                    <div class="meta-item">
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                        <circle cx="12" cy="12" r="3"></circle>
                      </svg>
                      <span>{{ gallery.accessCount }} views</span>
                    </div>
                    <div class="meta-item">
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                        <line x1="16" y1="2" x2="16" y2="6"></line>
                        <line x1="8" y1="2" x2="8" y2="6"></line>
                        <line x1="3" y1="10" x2="21" y2="10"></line>
                      </svg>
                      <span>{{ gallery.createdAt | date:'MMM d, y' }}</span>
                    </div>
                    <div class="meta-item">
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <circle cx="12" cy="12" r="10"></circle>
                        <polyline points="12 6 12 12 16 14"></polyline>
                      </svg>
                      <span>Expires {{ gallery.expiresAt | date:'MMM d' }}</span>
                    </div>
                    @if (gallery.lastAccessedAt) {
                      <div class="meta-item">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
                          <polyline points="17 6 23 6 23 12"></polyline>
                        </svg>
                        <span>{{ gallery.lastAccessedAt | date:'MMM d' }}</span>
                      </div>
                    }
                    <div class="meta-item theme">
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path>
                      </svg>
                      <span>{{ getThemeName(gallery) }}</span>
                    </div>
                    @if (gallery.password) {
                      <div class="meta-item password">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                          <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                        </svg>
                        <span>Password protected</span>
                      </div>
                    }
                    @if (gallery.clientSelections?.isSubmitted) {
                      <div class="meta-item selections-submitted">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2">
                          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                        </svg>
                        <span>{{ (gallery.clientSelections?.cart?.length || 0) }} selected</span>
                      </div>
                    }
                  </div>

                  @if (gallery.clientSelections?.isSubmitted && gallery.clientSelections) {
                    <div class="client-selections-banner">
                      <div class="banner-icon">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                          <polyline points="22 4 12 14.01 9 11.01"></polyline>
                        </svg>
                      </div>
                      <div class="banner-content">
                        <strong>Client Selections Received</strong>
                        <div class="selection-details">
                          <span>{{ (gallery.clientSelections.cart.length || 0) }} images for delivery</span>
                          <span>{{ (gallery.clientSelections.favorites.length || 0) }} favorites</span>
                        </div>
                        <p class="submitted-date">Submitted {{ gallery.clientSelections.submittedAt | date:'MMM d, y h:mm a' }}</p>
                      </div>
                      <div class="banner-actions">
                        <button
                          type="button"
                          class="btn-view-selections"
                          (click)="openSelectionsModal(gallery); $event.stopPropagation()">
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                            <circle cx="12" cy="12" r="3"></circle>
                          </svg>
                          View Details
                        </button>
                        <button
                          type="button"
                          class="btn-upload-deliverables"
                          (click)="openDeliveryModal(gallery); $event.stopPropagation()">
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                            <polyline points="17 8 12 3 7 8"></polyline>
                            <line x1="12" y1="3" x2="12" y2="15"></line>
                          </svg>
                          {{ gallery.clientSelections?.delivery?.status === 'ready' ? 'Manage Delivery' : 'Upload Deliverables' }}
                        </button>
                      </div>
                    </div>
                  }

                  <!-- Gallery Timeline -->
                  <div class="gallery-timeline">
                    <div class="timeline-item completed">
                      <div class="timeline-marker">
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <polyline points="20 6 9 17 4 12"></polyline>
                        </svg>
                      </div>
                      <div class="timeline-content">
                        <div class="timeline-label">Ready for Viewing</div>
                        <div class="timeline-date">{{ gallery.createdAt | date:'MMM d, y' }}</div>
                      </div>
                    </div>

                    <div class="timeline-item" [class.completed]="gallery.lastAccessedAt">
                      <div class="timeline-marker">
                        @if (gallery.lastAccessedAt) {
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="20 6 9 17 4 12"></polyline>
                          </svg>
                        }
                      </div>
                      <div class="timeline-content">
                        <div class="timeline-label">Viewed</div>
                        <div class="timeline-date">{{ gallery.lastAccessedAt ? (gallery.lastAccessedAt | date:'MMM d, y') : 'Not yet' }}</div>
                      </div>
                    </div>

                    <div class="timeline-item" [class.completed]="gallery.clientSelections?.isSubmitted">
                      <div class="timeline-marker">
                        @if (gallery.clientSelections?.isSubmitted) {
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="20 6 9 17 4 12"></polyline>
                          </svg>
                        }
                      </div>
                      <div class="timeline-content">
                        <div class="timeline-label">Selections Received</div>
                        <div class="timeline-date">{{ gallery.clientSelections?.submittedAt ? (gallery.clientSelections?.submittedAt | date:'MMM d, y') : 'Not yet' }}</div>
                      </div>
                    </div>

                    <div class="timeline-item" [class.completed]="gallery.clientSelections?.delivery?.status === 'ready'">
                      <div class="timeline-marker">
                        @if (gallery.clientSelections?.delivery?.status === 'ready') {
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="20 6 9 17 4 12"></polyline>
                          </svg>
                        }
                      </div>
                      <div class="timeline-content">
                        <div class="timeline-label">Deliverables Ready</div>
                        <div class="timeline-date">
                          @if (gallery.clientSelections?.delivery?.status === 'ready') {
                            {{ gallery.clientSelections?.delivery?.files?.length }} files
                          } @else if (gallery.clientSelections?.delivery?.status === 'partial') {
                            {{ gallery.clientSelections?.delivery?.files?.length }}/{{ gallery.clientSelections?.cart?.length }} uploaded
                          } @else {
                            Not yet
                          }
                        </div>
                      </div>
                    </div>

                    <div class="timeline-item" [class.completed]="gallery.clientSelections?.delivery?.clientDownloadedAt">
                      <div class="timeline-marker">
                        @if (gallery.clientSelections?.delivery?.clientDownloadedAt) {
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="20 6 9 17 4 12"></polyline>
                          </svg>
                        }
                      </div>
                      <div class="timeline-content">
                        <div class="timeline-label">Downloaded</div>
                        <div class="timeline-date">{{ gallery.clientSelections?.delivery?.clientDownloadedAt ? (gallery.clientSelections?.delivery?.clientDownloadedAt | date:'MMM d, y') : 'Not yet' }}</div>
                      </div>
                    </div>
                  </div>
                </div>

                <div class="gallery-card-footer">
                  <label class="share-label">Share Link</label>
                  <div class="share-url-inline">
                    <input
                      type="text"
                      [value]="getShareUrl(gallery.shareToken)"
                      readonly
                      #galleryShareUrl
                      (click)="$event.stopPropagation()">
                    <div class="button-group">
                      <button class="btn-copy" (click)="copyToClipboard(galleryShareUrl); $event.stopPropagation()">
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                        </svg>
                        Copy
                      </button>
                      <button class="btn-view" (click)="openGallery(getShareUrl(gallery.shareToken)); $event.stopPropagation()">
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                          <polyline points="15 3 21 3 21 9"></polyline>
                          <line x1="10" y1="14" x2="21" y2="3"></line>
                        </svg>
                        View
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            }
          </div>
          }
        }
      </section>

      <!-- Client Selections Modal -->
      @if (showSelectionsModal() && selectedGalleryForModal()) {
        <section class="selections-modal-overlay" (click)="closeSelectionsModal()">
          <div class="selections-modal" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <div class="header-info">
                <h3>Client Selections</h3>
                <p class="gallery-title">{{ selectedGalleryForModal()!.title }} - {{ selectedGalleryForModal()!.clientName }}</p>
              </div>
              <button type="button" class="btn-close" (click)="closeSelectionsModal()">×</button>
            </div>
            <div class="modal-body">
              <!-- Cart/Delivery Items -->
              @if (selectedGalleryForModal()!.clientSelections?.cart && selectedGalleryForModal()!.clientSelections!.cart.length > 0) {
                <div class="selections-section">
                  <h4>
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <circle cx="9" cy="21" r="1"></circle>
                      <circle cx="20" cy="21" r="1"></circle>
                      <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                    </svg>
                    For Delivery ({{ selectedGalleryForModal()!.clientSelections!.cart.length }})
                  </h4>
                  <div class="selections-grid">
                    @for (imagePath of selectedGalleryForModal()!.clientSelections!.cart; track imagePath) {
                      <div class="selection-item">
                        <div class="selection-thumbnail">
                          <img
                            [src]="getThumbUrl(imagePath)"
                            [alt]="getFileName(imagePath)"
                            loading="lazy"
                            decoding="async">
                        </div>
                        <div class="selection-info">
                          <span class="filename">{{ getFileName(imagePath) }}</span>
                        </div>
                      </div>
                    }
                  </div>
                </div>
              }

              <!-- Favorites -->
              @if (selectedGalleryForModal()!.clientSelections?.favorites && selectedGalleryForModal()!.clientSelections!.favorites.length > 0) {
                <div class="selections-section">
                  <h4>
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2">
                      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                    </svg>
                    Favorites ({{ selectedGalleryForModal()!.clientSelections!.favorites.length }})
                  </h4>
                  <div class="selections-grid">
                    @for (imagePath of selectedGalleryForModal()!.clientSelections!.favorites; track imagePath) {
                      <div class="selection-item">
                        <div class="selection-thumbnail">
                          <img
                            [src]="getThumbUrl(imagePath)"
                            [alt]="getFileName(imagePath)"
                            loading="lazy"
                            decoding="async">
                        </div>
                        <div class="selection-info">
                          <span class="filename">{{ getFileName(imagePath) }}</span>
                        </div>
                      </div>
                    }
                  </div>
                </div>
              }

              <!-- Client Notes -->
              @if (selectedGalleryForModal()!.clientSelections?.notes) {
                <div class="selections-section">
                  <h4>
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                      <polyline points="14 2 14 8 20 8"></polyline>
                      <line x1="16" y1="13" x2="8" y2="13"></line>
                      <line x1="16" y1="17" x2="8" y2="17"></line>
                      <polyline points="10 9 9 9 8 9"></polyline>
                    </svg>
                    Client Notes
                  </h4>
                  <div class="client-notes-display">
                    {{ selectedGalleryForModal()!.clientSelections!.notes }}
                  </div>
                </div>
              }
            </div>
          </div>
        </section>
      }

      <!-- Toast Notification -->
      @if (showToast()) {
        <div class="toast-notification">
          <div class="toast-content">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
            <span>{{ toastMessage() }}</span>
          </div>
        </div>
      }

      <!-- Delivery Upload Modal -->
      @if (showDeliveryModal() && selectedGalleryForDelivery()) {
        <section class="delivery-modal-overlay" (click)="closeDeliveryModal()">
          <div class="delivery-modal" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <div class="header-info">
                <h3>Upload Deliverables</h3>
                <p class="gallery-title">{{ selectedGalleryForDelivery()!.title }} - {{ selectedGalleryForDelivery()!.clientName }}</p>
              </div>
              <button type="button" class="btn-close" (click)="closeDeliveryModal()">×</button>
            </div>

            <div class="modal-body" (click)="closeImagePicker()">
              <!-- Delivery Status -->
              @if (selectedGalleryForDelivery()!.clientSelections?.delivery?.status === 'ready') {
                <div class="delivery-status-banner ready">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                    <polyline points="22 4 12 14.01 9 11.01"></polyline>
                  </svg>
                  <div>
                    <strong>Delivery Ready</strong>
                    <p>{{ selectedGalleryForDelivery()!.clientSelections!.delivery!.files.length }} files uploaded. Client can download until {{ selectedGalleryForDelivery()!.clientSelections!.delivery!.downloadExpiresAt | date:'MMM d, y' }}</p>
                  </div>
                </div>
              }

              <!-- Cart Items to Match -->
              <div class="delivery-section">
                <h4>Client Selected Images ({{ selectedGalleryForDelivery()!.clientSelections?.cart?.length || 0 }})</h4>
                <p class="section-description">Upload full-size originals for each selected image. Files should be 50MB or less.</p>

                <div class="cart-items-grid">
                  @for (imagePath of selectedGalleryForDelivery()!.clientSelections?.cart || []; track imagePath) {
                    <div class="cart-item" [class.has-delivery]="hasDeliveryFile(imagePath)" [title]="getFileName(imagePath)">
                      <div class="cart-thumbnail">
                        <img [src]="getThumbUrl(imagePath)" [alt]="getFileName(imagePath)" loading="lazy">
                        @if (hasDeliveryFile(imagePath)) {
                          <div class="delivery-badge">
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                              <polyline points="20 6 9 17 4 12"></polyline>
                            </svg>
                          </div>
                        }
                      </div>
                    </div>
                  }
                </div>
              </div>

              <!-- Upload Zone -->
              <div class="delivery-section">
                <h4>Upload Full-Size Files</h4>
                <div
                  class="delivery-upload-zone"
                  (dragover)="onDragOver($event)"
                  (dragleave)="onDragLeave($event)"
                  (drop)="onDeliveryDrop($event)"
                  [class.dragover]="isDragging()">
                  <input
                    type="file"
                    id="deliveryFiles"
                    accept="image/jpeg,image/jpg,image/png,image/tiff,image/webp,image/heic"
                    multiple
                    (change)="onDeliveryFilesSelected($event)"
                    #deliveryFileInput
                    style="display: none">
                  <div class="upload-zone-content" (click)="deliveryFileInput.click()">
                    <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                      <polyline points="17 8 12 3 7 8"></polyline>
                      <line x1="12" y1="3" x2="12" y2="15"></line>
                    </svg>
                    <p>Drag and drop files here or click to browse</p>
                    <span class="upload-hint">JPEG, PNG, TIFF, WebP, HEIC • Max 50MB per file</span>
                  </div>
                </div>

                <!-- Pending Upload Files -->
                @if (deliveryFilesToUpload().length > 0) {
                  <div class="pending-uploads">
                    <h5>Files to Upload ({{ deliveryFilesToUpload().length }})</h5>
                    <div class="pending-files-list">
                      @for (fileEntry of deliveryFilesToUpload(); track fileEntry.file.name; let i = $index) {
                        <div class="pending-file-item">
                          <div class="file-preview-thumb">
                            <img [src]="getFilePreviewUrl(fileEntry.file)" [alt]="fileEntry.file.name">
                          </div>
                          <div class="file-info">
                            <span class="file-name">{{ fileEntry.file.name }}</span>
                            <span class="file-size">{{ formatFileSize(fileEntry.file.size) }}</span>
                          </div>
                          <div class="match-arrow">
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                              <line x1="5" y1="12" x2="19" y2="12"></line>
                              <polyline points="12 5 19 12 12 19"></polyline>
                            </svg>
                          </div>
                          <div class="image-picker-container">
                            <button
                              type="button"
                              class="image-picker-trigger"
                              [class.has-selection]="fileEntry.matchedTo"
                              (click)="toggleImagePicker(i, $event)">
                              @if (fileEntry.matchedTo) {
                                <img [src]="getThumbUrl(fileEntry.matchedTo)" [alt]="getFileName(fileEntry.matchedTo)">
                                <span class="selected-indicator">
                                  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                                    <polyline points="20 6 9 17 4 12"></polyline>
                                  </svg>
                                </span>
                              } @else {
                                <span class="placeholder-text">Select</span>
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                  <polyline points="6 9 12 15 18 9"></polyline>
                                </svg>
                              }
                            </button>
                            @if (openImagePickerIndex() === i) {
                              <div class="image-picker-dropdown" (click)="$event.stopPropagation()">
                                <div class="image-picker-grid">
                                  @for (imagePath of getAvailableCartItemsForFile(fileEntry.matchedTo); track imagePath) {
                                    <button
                                      type="button"
                                      class="image-picker-option"
                                      [class.selected]="fileEntry.matchedTo === imagePath"
                                      [title]="getFileName(imagePath)"
                                      (click)="selectMatchImage(i, imagePath)">
                                      <img [src]="getThumbUrl(imagePath)" [alt]="getFileName(imagePath)">
                                      @if (fileEntry.matchedTo === imagePath) {
                                        <span class="check-overlay">
                                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                                            <polyline points="20 6 9 17 4 12"></polyline>
                                          </svg>
                                        </span>
                                      }
                                    </button>
                                  }
                                  @if (getAvailableCartItemsForFile(fileEntry.matchedTo).length === 0) {
                                    <div class="no-images-message">No images available</div>
                                  }
                                </div>
                              </div>
                            }
                          </div>
                          <button type="button" class="btn-remove-file" (click)="removeDeliveryFile(i)">×</button>
                        </div>
                      }
                    </div>
                  </div>
                }

                <!-- Upload Progress -->
                @if (uploadingDelivery()) {
                  <div class="upload-progress-section">
                    <div class="progress-spinner"></div>
                    <span>{{ deliveryUploadProgress() }}</span>
                  </div>
                }
              </div>

              <!-- Expiration Settings -->
              <div class="delivery-section">
                <h4>Download Expiration</h4>
                <div class="expiration-setting">
                  <label for="deliveryExpiration">Downloads expire after:</label>
                  <select id="deliveryExpiration" [(ngModel)]="deliveryExpirationDays" name="deliveryExpiration">
                    <option [value]="7">7 days</option>
                    <option [value]="14">14 days</option>
                    <option [value]="30">30 days</option>
                    <option [value]="60">60 days</option>
                    <option [value]="90">90 days</option>
                  </select>
                </div>
              </div>

              <!-- Optional Message -->
              <div class="delivery-section">
                <h4>Message to Client (Optional)</h4>
                <textarea
                  [(ngModel)]="deliveryMessage"
                  name="deliveryMessage"
                  placeholder="Add a personal message for your client..."
                  rows="3"></textarea>
              </div>
            </div>

            <div class="modal-footer">
              <button
                type="button"
                class="btn-secondary"
                (click)="closeDeliveryModal()"
                [disabled]="uploadingDelivery()">
                Cancel
              </button>
              <button
                type="button"
                class="btn-primary"
                (click)="uploadDeliveryFiles()"
                [disabled]="deliveryFilesToUpload().length === 0 || uploadingDelivery() || !allFilesMatched()">
                {{ uploadingDelivery() ? 'Uploading...' : 'Upload ' + deliveryFilesToUpload().length + ' Files' }}
              </button>
              @if (selectedGalleryForDelivery()!.clientSelections?.delivery?.files?.length) {
                <button
                  type="button"
                  class="btn-finalize"
                  (click)="finalizeDelivery()"
                  [disabled]="uploadingDelivery() || selectedGalleryForDelivery()!.clientSelections?.delivery?.status === 'ready'">
                  {{ selectedGalleryForDelivery()!.clientSelections?.delivery?.status === 'ready' ? 'Delivery Finalized' : 'Finalize & Notify Client' }}
                </button>
              }
            </div>
          </div>
        </section>
      }
    </div>
  `,
  styleUrls: ['./gallery-admin.component.scss']
})
export class GalleryAdminComponent implements OnInit, OnDestroy {
  galleries = signal<PersonalGallery[]>([]);
  stats = signal<GalleryStats | null>(null);
  loading = signal(true);
  creating = signal(false);
  showCreateForm = signal(false);
  showWizard = signal(false);
  createdShareUrl = signal('');
  showToast = signal(false);
  toastMessage = signal('');
  openDropdownId = signal<string | null>(null);
  unreadMessageCount = signal(0);
  regeneratedPassword = signal('');
  regeneratedPasswordGalleryTitle = signal('');

  // Client selections modal state
  showSelectionsModal = signal(false);
  selectedGalleryForModal = signal<PersonalGallery | null>(null);

  // Delivery modal state
  showDeliveryModal = signal(false);
  selectedGalleryForDelivery = signal<PersonalGallery | null>(null);
  deliveryFilesToUpload = signal<{ file: File; matchedTo: string }[]>([]);
  uploadingDelivery = signal(false);
  deliveryUploadProgress = signal('');
  deliveryExpirationDays = DEFAULT_DELIVERY_EXPIRATION_DAYS;
  deliveryMessage = '';
  isDragging = signal(false);
  openImagePickerIndex = signal<number | null>(null);

  // File upload state
  selectedFiles = signal<File[]>([]);
  uploading = signal(false);
  uploadProgress = signal<string>('');
  imagePreviews = signal<string[]>([]);
  generatingThumbnails = signal(false);
  convertingToWebP = signal(false);
  conversionProgress = signal('');

  // Hero image selection (index of selected hero image, defaults to 0)
  selectedHeroIndex = signal<number>(0);

  // Gallery theme selection
  selectedTheme = signal<GalleryTheme | undefined>(undefined);

  // View mode: 'cards' for detailed view, 'table' for compact list
  viewMode = signal<'cards' | 'table'>('table');

  // Expanded row in table view
  expandedRowId = signal<string | null>(null);

  // Computed thumbnail size based on image count
  thumbnailSize = () => {
    const count = this.selectedFiles().length;
    if (count <= 14) return 150;
    if (count <= 21) return 100;
    if (count <= 35) return 75;
    return 60; // For very large sets
  };

  newGallery: Partial<CreateGalleryRequest> = {
    title: '',
    clientName: '',
    clientEmail: '',
    description: '',
    expirationDays: 30,
    password: ''
  };

  imageUrlsText = '';

  constructor(
    private galleryService: PersonalGalleryService,
    public imageService: ImageService,
    private firebaseStorageService: FirebaseStorageService,
    private deliveryService: GalleryDeliveryService,
    public authService: AuthService,
    private analytics: AnalyticsService,
    private router: Router,
    private contactMessageService: ContactMessageService
  ) {}

  ngOnInit() {
    this.analytics.trackPageView('gallery_admin');
    this.loadGalleries();
    this.loadStats();
    this.loadUnreadMessageCount();
  }

  ngOnDestroy() {
    // Clean up object URLs to prevent memory leaks
    this.imagePreviews().forEach(url => URL.revokeObjectURL(url));
  }

  loadGalleries() {
    this.loading.set(true);
    this.galleryService.queryGalleries({
      orderBy: 'createdAt',
      orderDirection: 'desc'
    }).subscribe({
      next: (galleries) => {
        this.galleries.set(galleries);
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Error loading galleries:', error);
        this.loading.set(false);
      }
    });
  }

  loadStats() {
    this.galleryService.getGalleryStats().subscribe({
      next: (stats) => {
        this.stats.set(stats);
      },
      error: (error) => {
        console.error('Error loading stats:', error);
      }
    });
  }

  async loadUnreadMessageCount() {
    try {
      const count = await this.contactMessageService.getUnreadCount();
      this.unreadMessageCount.set(count);
    } catch (error) {
      console.error('Error loading unread message count:', error);
    }
  }

  toggleCreateForm() {
    this.showCreateForm.set(!this.showCreateForm());
    this.createdShareUrl.set('');
    if (this.showCreateForm()) {
      this.resetForm();
    }
  }

  private resetForm() {
    // Clean up object URLs before resetting
    this.imagePreviews().forEach(url => URL.revokeObjectURL(url));

    // Reset form fields
    this.newGallery = {
      title: '',
      clientName: '',
      clientEmail: '',
      description: '',
      expirationDays: 30,
      password: ''
    };
    this.imageUrlsText = '';
    this.selectedFiles.set([]);
    this.imagePreviews.set([]);
    this.uploadProgress.set('');
    this.generatingThumbnails.set(false);
    this.convertingToWebP.set(false);
    this.conversionProgress.set('');
    this.selectedHeroIndex.set(0);
    this.selectedTheme.set(undefined);
  }

  async onFilesSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    // Revoke old object URLs to prevent memory leaks
    this.imagePreviews().forEach(url => URL.revokeObjectURL(url));

    const files = Array.from(input.files);
    const validFiles: File[] = [];

    for (const file of files) {
      const validation = this.firebaseStorageService.validateImageFile(file);
      if (validation.valid) {
        validFiles.push(file);
      } else {
        this.showToastMessage(validation.error || 'Invalid file');
      }
    }

    if (validFiles.length > 0) {
      // Convert to WebP format
      this.convertingToWebP.set(true);
      this.conversionProgress.set('Converting images to WebP format...');

      try {
        const webpFiles = await this.imageService.convertMultipleToWebP(
          validFiles,
          0.85, // 85% quality
          (current: number, total: number) => {
            this.conversionProgress.set(`Converting to WebP: ${current}/${total}`);
          }
        );

        this.selectedFiles.set(webpFiles);
        this.convertingToWebP.set(false);
        this.conversionProgress.set('');
        this.generateImagePreviews(webpFiles);

        // Track file selection
        this.analytics.trackAdminImageUpload(webpFiles.length, 'file_picker');
      } catch (error) {
        console.error('Error converting to WebP:', error);
        this.showToastMessage('Failed to convert images to WebP. Using original files.');
        this.convertingToWebP.set(false);
        this.conversionProgress.set('');
        // Fall back to original files
        this.selectedFiles.set(validFiles);
        this.generateImagePreviews(validFiles);

        // Track file selection
        this.analytics.trackAdminImageUpload(validFiles.length, 'file_picker');
      }
    }
  }

  selectHeroImage(index: number) {
    if (index >= 0 && index < this.selectedFiles().length) {
      this.selectedHeroIndex.set(index);
    }
  }

  onThemeChange(theme: GalleryTheme | undefined) {
    this.selectedTheme.set(theme);
  }

  private generateImagePreviews(files: File[]) {
    // Generate actual thumbnail images for better rendering performance
    this.generatingThumbnails.set(true);
    const thumbnailPromises = files.map(file => this.createThumbnail(file));

    Promise.all(thumbnailPromises).then(thumbnails => {
      this.imagePreviews.set(thumbnails);
      this.generatingThumbnails.set(false);
    }).catch(error => {
      console.error('Error generating thumbnails:', error);
      this.generatingThumbnails.set(false);
    });
  }

  private async createThumbnail(file: File): Promise<string> {
    return new Promise((resolve) => {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);

      img.onload = () => {
        // Clean up the temporary object URL
        URL.revokeObjectURL(objectUrl);

        // Create canvas for thumbnail
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d')!;

        // Dynamic thumbnail size based on image count
        // More images = smaller thumbnails for better performance
        const count = this.selectedFiles().length;
        let maxSize = 300;
        if (count > 21) maxSize = 200;
        if (count > 35) maxSize = 150;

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

        // Convert to blob URL with adaptive quality
        // Lower quality for large sets to save memory
        const quality = count > 35 ? 0.75 : 0.85;
        canvas.toBlob((blob) => {
          if (blob) {
            resolve(URL.createObjectURL(blob));
          } else {
            // Fallback to original if blob creation fails
            resolve(URL.createObjectURL(file));
          }
        }, 'image/jpeg', quality);
      };

      img.onerror = () => {
        // Fallback to original on error
        URL.revokeObjectURL(objectUrl);
        resolve(URL.createObjectURL(file));
      };

      img.src = objectUrl;
    });
  }

  removeFile(index: number) {
    const files = [...this.selectedFiles()];
    const previews = [...this.imagePreviews()];

    // Revoke the object URL to prevent memory leak
    URL.revokeObjectURL(previews[index]);

    files.splice(index, 1);
    previews.splice(index, 1);

    this.selectedFiles.set(files);
    this.imagePreviews.set(previews);

    // Adjust hero index if necessary
    const currentHeroIndex = this.selectedHeroIndex();
    if (index === currentHeroIndex) {
      // If removed image was hero, reset to first image
      this.selectedHeroIndex.set(0);
    } else if (index < currentHeroIndex) {
      // If removed image was before hero, decrement hero index
      this.selectedHeroIndex.set(currentHeroIndex - 1);
    }
  }

  createGallery(event: Event) {
    event.preventDefault();

    if (!this.newGallery.title || !this.newGallery.clientName) {
      this.showToastMessage('Please fill in all required fields');
      return;
    }

    if (this.selectedFiles().length === 0) {
      this.showToastMessage('Please select at least one image');
      return;
    }

    this.creating.set(true);
    this.uploading.set(true);
    this.uploadProgress.set('Uploading images...');

    // Get tenant ID from auth service
    const tenantId = this.authService.userProfile()?.tenantId;
    if (!tenantId) {
      this.showToastMessage('Tenant ID not found. Please log in again.');
      this.creating.set(false);
      this.uploading.set(false);
      return;
    }

    // Generate a temporary gallery ID for storage organization
    const tempGalleryId = `gallery-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

    // Upload images to Firebase Storage with tenant isolation
    this.firebaseStorageService.uploadGalleryImages(
      this.selectedFiles(),
      tenantId,
      tempGalleryId
    ).subscribe({
      next: (uploadResults) => {
        this.uploadProgress.set('Creating gallery...');

        // Extract image URLs from upload results (full download URLs)
        const imageUrls = uploadResults.map(result => result.url);

        // Set the hero image URL based on selected index
        const heroImageUrl = imageUrls[this.selectedHeroIndex()];

        const request: CreateGalleryRequest = {
          title: this.newGallery.title!,
          clientName: this.newGallery.clientName!,
          clientEmail: this.newGallery.clientEmail,
          description: this.newGallery.description,
          imageUrls,
          heroImageUrl,
          expirationDays: this.newGallery.expirationDays || 30,
          password: this.newGallery.password || undefined,
          theme: this.selectedTheme()
        };

        this.galleryService.createGallery(request).subscribe({
          next: (response) => {
            console.log('Gallery created successfully:', response);
            this.createdShareUrl.set(response.shareUrl);
            this.creating.set(false);
            this.uploading.set(false);
            this.uploadProgress.set('');

            // Track gallery creation
            this.analytics.trackAdminGalleryCreate(imageUrls.length);

            // Hide the form and reset it
            this.showCreateForm.set(false);
            this.resetForm();

            this.loadGalleries();
            this.loadStats();
            this.showToastMessage(`Gallery created successfully with ${imageUrls.length} images!`);

            // Scroll to success message
            setTimeout(() => {
              document.querySelector('.success-banner')?.scrollIntoView({ behavior: 'smooth' });
            }, 100);
          },
          error: (error) => {
            console.error('Error creating gallery:', error);
            this.showToastMessage('Failed to create gallery: ' + error.message);
            this.creating.set(false);
            this.uploading.set(false);
            this.uploadProgress.set('');
          }
        });
      },
      error: (error) => {
        console.error('Error uploading images:', error);
        this.showToastMessage('Failed to upload images: ' + error.message);
        this.creating.set(false);
        this.uploading.set(false);
        this.uploadProgress.set('');
      }
    });
  }

  /**
   * Handle gallery creation from the wizard component
   */
  onWizardCreate(data: GalleryCreationData) {
    if (data.files.length === 0) {
      this.showToastMessage('Please select at least one image');
      return;
    }

    this.creating.set(true);
    this.uploading.set(true);
    this.uploadProgress.set('Uploading images...');

    // Get tenant ID from auth service
    const tenantId = this.authService.userProfile()?.tenantId;
    if (!tenantId) {
      this.showToastMessage('Tenant ID not found. Please log in again.');
      this.creating.set(false);
      this.uploading.set(false);
      return;
    }

    // Generate a temporary gallery ID for storage organization
    const tempGalleryId = `gallery-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

    // Upload images to Firebase Storage with tenant isolation
    this.firebaseStorageService.uploadGalleryImages(
      data.files,
      tenantId,
      tempGalleryId
    ).subscribe({
      next: (uploadResults) => {
        this.uploadProgress.set('Creating gallery...');

        // Extract image URLs from upload results (full download URLs)
        const imageUrls = uploadResults.map(result => result.url);

        // Set the hero image URL based on selected index
        const heroImageUrl = imageUrls[data.heroIndex];

        const request: CreateGalleryRequest = {
          title: data.title,
          clientName: data.clientName,
          clientEmail: data.clientEmail || undefined,
          description: data.description || undefined,
          imageUrls,
          heroImageUrl,
          expirationDays: data.expirationDays,
          password: data.password || undefined,
          theme: data.theme
        };

        this.galleryService.createGallery(request).subscribe({
          next: (response) => {
            console.log('Gallery created successfully:', response);
            this.createdShareUrl.set(response.shareUrl);
            this.creating.set(false);
            this.uploading.set(false);
            this.uploadProgress.set('');

            // Track gallery creation
            this.analytics.trackAdminGalleryCreate(imageUrls.length);

            // Close wizard
            this.showWizard.set(false);

            this.loadGalleries();
            this.loadStats();
            this.showToastMessage(`Gallery created successfully with ${imageUrls.length} images!`);

            // Scroll to success message
            setTimeout(() => {
              document.querySelector('.success-banner')?.scrollIntoView({ behavior: 'smooth' });
            }, 100);
          },
          error: (error) => {
            console.error('Error creating gallery:', error);
            this.showToastMessage('Failed to create gallery: ' + error.message);
            this.creating.set(false);
            this.uploading.set(false);
            this.uploadProgress.set('');
          }
        });
      },
      error: (error) => {
        console.error('Error uploading images:', error);
        this.showToastMessage('Failed to upload images: ' + error.message);
        this.creating.set(false);
        this.uploading.set(false);
        this.uploadProgress.set('');
      }
    });
  }

  extendGallery(id: string, days: number) {
    this.galleryService.extendExpiration(id, days).subscribe({
      next: () => {
        console.log(`Gallery expiration extended by ${days} days`);
        this.analytics.trackAdminGalleryEdit(id, `extend_${days}_days`);
        this.loadGalleries();
        this.showToastMessage(`Gallery extended by ${days} days`);
      },
      error: (error) => {
        console.error('Error extending gallery:', error);
        this.analytics.trackError(error.message, 'extend_gallery');
        alert('Failed to extend gallery expiration');
      }
    });
  }

  deactivateGallery(id: string) {
    if (confirm('Are you sure you want to deactivate this gallery? It will no longer be accessible.')) {
      this.galleryService.deactivateGallery(id).subscribe({
        next: () => {
          console.log('Gallery deactivated');
          this.analytics.trackAdminGalleryEdit(id, 'deactivate');
          this.loadGalleries();
          this.loadStats();
          this.showToastMessage('Gallery deactivated successfully');
        },
        error: (error) => {
          console.error('Error deactivating gallery:', error);
          this.analytics.trackError(error.message, 'deactivate_gallery');
          alert('Failed to deactivate gallery');
        }
      });
    }
  }

  deleteGallery(id: string) {
    if (confirm('Are you sure you want to permanently delete this gallery? This action cannot be undone.')) {
      this.galleryService.deleteGallery(id).subscribe({
        next: () => {
          console.log('Gallery deleted');
          this.analytics.trackAdminGalleryEdit(id, 'delete');
          this.loadGalleries();
          this.loadStats();
          this.showToastMessage('Gallery deleted successfully');
        },
        error: (error) => {
          console.error('Error deleting gallery:', error);
          this.analytics.trackError(error.message, 'delete_gallery');
          alert('Failed to delete gallery');
        }
      });
    }
  }

  regeneratePassword(id: string, galleryTitle: string) {
    if (confirm('This will generate a new password for the gallery. The old password will no longer work. Continue?')) {
      // Generate a random 8-character password
      const newPassword = this.generateRandomPassword();

      this.galleryService.updateGallery(id, { password: newPassword }).subscribe({
        next: () => {
          console.log('Password regenerated for gallery:', id);
          this.analytics.trackAdminGalleryEdit(id, 'regenerate_password');
          this.regeneratedPassword.set(newPassword);
          this.regeneratedPasswordGalleryTitle.set(galleryTitle);
          this.loadGalleries(); // Refresh gallery list
        },
        error: (error) => {
          console.error('Error regenerating password:', error);
          this.analytics.trackError(error.message, 'regenerate_password');
          alert('Failed to regenerate password');
        }
      });
    }
  }

  generateRandomPassword(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    let password = '';
    for (let i = 0; i < 8; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return password;
  }

  dismissPasswordModal() {
    this.regeneratedPassword.set('');
    this.regeneratedPasswordGalleryTitle.set('');
  }

  cleanupExpired() {
    if (confirm('This will deactivate all expired galleries. Continue?')) {
      this.galleryService.cleanupExpiredGalleries().subscribe({
        next: (count) => {
          alert(`Cleaned up ${count} expired galleries`);
          this.loadGalleries();
          this.loadStats();
        },
        error: (error) => {
          console.error('Error cleaning up galleries:', error);
          alert('Failed to cleanup expired galleries');
        }
      });
    }
  }

  getShareUrl(shareToken: string): string {
    return `${window.location.origin}/gallery/shared/${shareToken}`;
  }

  copyToClipboard(input: HTMLInputElement) {
    input.select();

    // Use modern Clipboard API with fallback
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(input.value).then(() => {
        this.showToastMessage('Link copied to clipboard!');
      }).catch(() => {
        // Fallback to execCommand
        document.execCommand('copy');
        this.showToastMessage('Link copied to clipboard!');
      });
    } else {
      // Fallback for older browsers
      document.execCommand('copy');
      this.showToastMessage('Link copied to clipboard!');
    }
  }

  /** Copy share URL directly without input element */
  copyShareUrl(shareToken: string) {
    const url = this.getShareUrl(shareToken);
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(url).then(() => {
        this.showToastMessage('Link copied to clipboard!');
      }).catch(() => {
        this.showToastMessage('Failed to copy link');
      });
    } else {
      // Fallback: create temporary input
      const tempInput = document.createElement('input');
      tempInput.value = url;
      document.body.appendChild(tempInput);
      tempInput.select();
      document.execCommand('copy');
      document.body.removeChild(tempInput);
      this.showToastMessage('Link copied to clipboard!');
    }
  }

  private showToastMessage(message: string) {
    this.toastMessage.set(message);
    this.showToast.set(true);

    // Auto-hide after 3 seconds
    setTimeout(() => {
      this.showToast.set(false);
    }, 3000);
  }

  dismissSuccess() {
    this.createdShareUrl.set('');
  }

  openGallery(url: string) {
    window.open(url, '_blank');
  }

  isExpired(gallery: PersonalGallery): boolean {
    return !gallery.isActive || new Date(gallery.expiresAt) < new Date();
  }

  isExpiringSoon(gallery: PersonalGallery): boolean {
    const expiresAt = new Date(gallery.expiresAt);
    const now = new Date();
    const daysUntilExpiry = (expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
    return daysUntilExpiry > 0 && daysUntilExpiry <= 7;
  }

  navigateToMessageCenter() {
    this.router.navigate(['/message-center']);
  }

  navigateToPortfolioAdmin() {
    this.router.navigate(['/portfolio-admin']);
  }

  navigateToPromotionAdmin() {
    this.router.navigate(['/promotion-admin']);
  }

  async logout() {
    try {
      await this.authService.signOut();
    } catch (error: any) {
      this.showToastMessage('Failed to sign out: ' + error.message);
    }
  }

  toggleDropdown(galleryId: string, event?: Event) {
    if (event) {
      event.stopPropagation();
    }
    this.openDropdownId.set(this.openDropdownId() === galleryId ? null : galleryId);
  }

  closeDropdown() {
    this.openDropdownId.set(null);
  }

  openSelectionsModal(gallery: PersonalGallery) {
    this.selectedGalleryForModal.set(gallery);
    this.showSelectionsModal.set(true);
  }

  closeSelectionsModal() {
    this.showSelectionsModal.set(false);
    this.selectedGalleryForModal.set(null);
  }

  async confirmDelivery(gallery: PersonalGallery) {
    try {
      if (!gallery.clientSelections) {
        return;
      }

      // Update the gallery with delivery timestamp
      const updates: Partial<PersonalGallery> = {
        clientSelections: {
          ...gallery.clientSelections,
          deliveredAt: new Date()
        }
      };

      await firstValueFrom(this.galleryService.updateGallery(gallery.id, updates));

      // Update local state
      const updatedGalleries = this.galleries().map(g =>
        g.id === gallery.id
          ? { ...g, clientSelections: { ...g.clientSelections!, deliveredAt: new Date() } }
          : g
      );
      this.galleries.set(updatedGalleries);

      this.showToastMessage('Delivery confirmed successfully!');
    } catch (error: any) {
      console.error('Error confirming delivery:', error);
      this.showToastMessage('Failed to confirm delivery: ' + error.message);
    }
  }

  getFileName(imagePath: string): string {
    // Extract filename from path like 'tenants/.../images/20220706-222716-1768501272713-2-ulg287.webp?alt=media&token=...'
    // Returns just the original filename without extension, e.g., '20220706_222716'

    // First, decode URL encoding and remove query parameters
    let filename = decodeURIComponent(imagePath.split('?')[0]);

    // Extract just the filename from the path
    const parts = filename.split('/');
    filename = parts[parts.length - 1];

    // Remove extension
    filename = filename.replace(/\.[^.]+$/, '');

    // Remove the upload suffix (timestamp-counter-randomId pattern: -1768501272713-2-ulg287)
    // Pattern: original filename followed by -timestamp(13 digits)-counter-randomId
    const suffixMatch = filename.match(/^(.+?)-\d{13}-\d+-[a-z0-9]+$/i);
    if (suffixMatch) {
      filename = suffixMatch[1];
    }

    // Replace dashes with underscores to match original filename format
    filename = filename.replace(/-/g, '_');

    return filename;
  }

  getImageUrl(imagePath: string): string {
    return this.imageService.getImageUrl(imagePath);
  }

  /** Get thumbnail URL for grid/preview displays */
  getThumbUrl(imagePath: string): string {
    const fullUrl = this.imageService.getImageUrl(imagePath);
    return getThumbnailUrl(fullUrl);
  }

  /** Get theme display name from gallery */
  getThemeName(gallery: PersonalGallery): string {
    if (!gallery.theme?.presetId) {
      return 'Default';
    }
    const preset = getGalleryPresetTheme(gallery.theme.presetId);
    return preset?.name || 'Custom';
  }

  /** Toggle between card and table view */
  toggleViewMode() {
    this.viewMode.set(this.viewMode() === 'cards' ? 'table' : 'cards');
  }

  /** Toggle expanded row in table view */
  toggleExpandedRow(galleryId: string, event: Event) {
    // Don't expand if clicking on action buttons
    const target = event.target as HTMLElement;
    if (target.closest('.table-actions') || target.closest('.dropdown-menu')) {
      return;
    }
    this.expandedRowId.set(this.expandedRowId() === galleryId ? null : galleryId);
  }

  // ============================================================================
  // Delivery Modal Methods
  // ============================================================================

  openDeliveryModal(gallery: PersonalGallery) {
    this.selectedGalleryForDelivery.set(gallery);
    this.showDeliveryModal.set(true);
    this.deliveryFilesToUpload.set([]);
    this.deliveryExpirationDays = DEFAULT_DELIVERY_EXPIRATION_DAYS;
    this.deliveryMessage = '';
  }

  closeDeliveryModal() {
    this.showDeliveryModal.set(false);
    this.selectedGalleryForDelivery.set(null);
    this.deliveryFilesToUpload.set([]);
    this.uploadingDelivery.set(false);
    this.deliveryUploadProgress.set('');
    this.openImagePickerIndex.set(null);
    // Clean up file preview URLs
    this.filePreviewUrls.forEach(url => URL.revokeObjectURL(url));
    this.filePreviewUrls.clear();
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(true);
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);
  }

  onDeliveryDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);

    const files = event.dataTransfer?.files;
    if (files) {
      this.processDeliveryFiles(Array.from(files));
    }
  }

  onDeliveryFilesSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files) {
      this.processDeliveryFiles(Array.from(input.files));
      input.value = ''; // Reset input
    }
  }

  private processDeliveryFiles(files: File[]) {
    const validFiles: { file: File; matchedTo: string }[] = [];
    const errors: string[] = [];

    for (const file of files) {
      const validation = this.deliveryService.validateDeliveryFile(file);
      if (validation.valid) {
        validFiles.push({ file, matchedTo: '' });
      } else {
        errors.push(`${file.name}: ${validation.error}`);
      }
    }

    if (errors.length > 0) {
      this.showToastMessage(errors.join(', '));
    }

    if (validFiles.length > 0) {
      this.deliveryFilesToUpload.set([...this.deliveryFilesToUpload(), ...validFiles]);
    }
  }

  removeDeliveryFile(index: number) {
    const files = [...this.deliveryFilesToUpload()];
    files.splice(index, 1);
    this.deliveryFilesToUpload.set(files);
  }

  hasDeliveryFile(imagePath: string): boolean {
    const gallery = this.selectedGalleryForDelivery();
    if (!gallery?.clientSelections?.delivery?.files) {
      return false;
    }
    return gallery.clientSelections.delivery.files.some(f => f.originalImageUrl === imagePath);
  }

  getUnmatchedCartItems(): string[] {
    const gallery = this.selectedGalleryForDelivery();
    if (!gallery?.clientSelections?.cart) {
      return [];
    }

    const deliveredUrls = new Set(
      gallery.clientSelections.delivery?.files?.map(f => f.originalImageUrl) || []
    );
    const pendingMatches = new Set(
      this.deliveryFilesToUpload().map(f => f.matchedTo).filter(m => m)
    );

    return gallery.clientSelections.cart.filter(
      url => !deliveredUrls.has(url) && !pendingMatches.has(url)
    );
  }

  getAvailableCartItemsForFile(currentMatchedTo: string): string[] {
    const unmatched = this.getUnmatchedCartItems();
    if (currentMatchedTo && !unmatched.includes(currentMatchedTo)) {
      return [currentMatchedTo, ...unmatched];
    }
    return unmatched;
  }

  toggleImagePicker(index: number, event: Event) {
    event.stopPropagation();
    this.openImagePickerIndex.set(
      this.openImagePickerIndex() === index ? null : index
    );
  }

  closeImagePicker() {
    this.openImagePickerIndex.set(null);
  }

  selectMatchImage(fileIndex: number, imagePath: string) {
    const files = [...this.deliveryFilesToUpload()];
    files[fileIndex] = { ...files[fileIndex], matchedTo: imagePath };
    this.deliveryFilesToUpload.set(files);
    this.closeImagePicker();
  }

  allFilesMatched(): boolean {
    return this.deliveryFilesToUpload().every(f => f.matchedTo);
  }

  formatFileSize(bytes: number): string {
    return this.deliveryService.formatFileSize(bytes);
  }

  private filePreviewUrls = new Map<string, string>();

  getFilePreviewUrl(file: File): string {
    const key = file.name + file.size;
    if (!this.filePreviewUrls.has(key)) {
      this.filePreviewUrls.set(key, URL.createObjectURL(file));
    }
    return this.filePreviewUrls.get(key)!;
  }

  async uploadDeliveryFiles() {
    const gallery = this.selectedGalleryForDelivery();
    if (!gallery) return;

    const filesToUpload = this.deliveryFilesToUpload().filter(f => f.matchedTo);
    if (filesToUpload.length === 0) {
      this.showToastMessage('Please match all files to cart items before uploading.');
      return;
    }

    this.uploadingDelivery.set(true);
    this.deliveryUploadProgress.set('Preparing upload...');

    try {
      const uploadedFiles = await firstValueFrom(
        this.deliveryService.uploadDeliveryFiles(
          gallery.id,
          filesToUpload.map(f => ({ file: f.file, originalImageUrl: f.matchedTo })),
          (current, total) => {
            this.deliveryUploadProgress.set(`Uploading ${current} of ${total}...`);
          }
        )
      );

      // Add files to gallery delivery
      const totalCartItems = gallery.clientSelections?.cart?.length || 0;
      await firstValueFrom(
        this.deliveryService.addDeliveryFiles(gallery.id, uploadedFiles, totalCartItems)
      );

      // Calculate total delivered files (existing + newly uploaded)
      const existingDeliveredCount = gallery.clientSelections?.delivery?.files?.length || 0;
      const totalDeliveredCount = existingDeliveredCount + uploadedFiles.length;

      // Check if all cart items now have deliveries
      const allItemsDelivered = totalDeliveredCount >= totalCartItems;

      if (allItemsDelivered) {
        // Auto-finalize delivery
        this.deliveryUploadProgress.set('Finalizing delivery...');
        await firstValueFrom(
          this.deliveryService.finalizeDelivery(
            gallery.id,
            this.deliveryExpirationDays,
            this.deliveryMessage || undefined
          )
        );
        this.showToastMessage(`All ${uploadedFiles.length} files uploaded! Delivery is ready for client.`);
        this.loadGalleries();
        this.closeDeliveryModal();
      } else {
        this.showToastMessage(`Uploaded ${uploadedFiles.length} files. ${totalCartItems - totalDeliveredCount} remaining.`);
        this.deliveryFilesToUpload.set([]);
        this.loadGalleries();
        this.closeDeliveryModal();
      }

    } catch (error: any) {
      console.error('Error uploading delivery files:', error);
      this.showToastMessage('Upload failed: ' + (error.message || 'Unknown error'));
    } finally {
      this.uploadingDelivery.set(false);
      this.deliveryUploadProgress.set('');
    }
  }

  async finalizeDelivery() {
    const gallery = this.selectedGalleryForDelivery();
    if (!gallery) return;

    this.uploadingDelivery.set(true);
    this.deliveryUploadProgress.set('Finalizing delivery...');

    try {
      await firstValueFrom(
        this.deliveryService.finalizeDelivery(
          gallery.id,
          this.deliveryExpirationDays,
          this.deliveryMessage || undefined
        )
      );

      this.showToastMessage('Delivery finalized! Client can now download their photos.');
      this.loadGalleries();
      this.closeDeliveryModal();

    } catch (error: any) {
      console.error('Error finalizing delivery:', error);
      this.showToastMessage('Failed to finalize delivery: ' + (error.message || 'Unknown error'));
    } finally {
      this.uploadingDelivery.set(false);
      this.deliveryUploadProgress.set('');
    }
  }
}
