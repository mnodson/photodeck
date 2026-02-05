import { Component, OnInit, signal, computed, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { PageLayout, createNewPageLayout, PageExport } from '../../models/page-layout.model';
import { PageLayoutService } from '../../services/page-layout.service';
import { TenantService } from '../../services/tenant.service';
import { AdminSubnavComponent } from '../../components/admin-subnav.component';
import { ThemeSettingsComponent } from '../../components/theme-settings.component';

/**
 * Page Management Component
 * Lists all pages for the current tenant with options to edit
 */
@Component({
  selector: 'app-page-management',
  imports: [CommonModule, FormsModule, RouterLink, AdminSubnavComponent, ThemeSettingsComponent],
  template: `
    <app-admin-subnav />
    <div class="admin-container">
      <div class="management-header">
        <div class="header-content">
          <div>
            <h1>Page Management</h1>
            <p>Manage your website pages</p>
          </div>
          <div class="header-buttons">
            <a routerLink="/asset-library" class="btn-assets">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                <circle cx="8.5" cy="8.5" r="1.5"></circle>
                <polyline points="21 15 16 10 5 21"></polyline>
              </svg>
              Asset Library
            </a>
            <button class="btn-import" (click)="openImportModal()">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                <polyline points="17 8 12 3 7 8"></polyline>
                <line x1="12" y1="3" x2="12" y2="15"></line>
              </svg>
              Import Page
            </button>
            <button class="btn-create" (click)="openCreateModal()" [disabled]="isAtPageLimit()">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
              Create Page
            </button>
          </div>
        </div>
        @if (customPages() && pageLimit()) {
          <div class="page-limit-info">
            Custom pages: {{ customPages()!.length }} / {{ pageLimit() }}
            @if (isAtPageLimit()) {
              <span class="limit-warning">Limit reached - upgrade to create more pages</span>
            }
          </div>
        }
      </div>

      <!-- Theme Settings -->
      <app-theme-settings />

      @if (loading()) {
        <div class="loading">
          <div class="spinner"></div>
          <p>Loading pages...</p>
        </div>
      } @else if (error()) {
        <div class="error">
          <p>{{ error() }}</p>
        </div>
      } @else {
        <!-- Core Pages Section -->
        <div class="pages-section">
          <div class="section-header">
            <div class="section-info">
              <h2>Core Pages</h2>
              <p>Essential pages that cannot be deleted ({{ corePages().length }} pages)</p>
            </div>
          </div>

          <div class="pages-grid">
            @for (page of corePages(); track page.id) {
              <div class="page-card core-page">
                <div class="page-header">
                  <h3>{{ page.pageTitle }}</h3>
                  <span class="page-type-badge core">
                    Core
                  </span>
                </div>

                <div class="page-info">
                  <div class="info-item">
                    <span class="info-label">Slug:</span>
                    <span class="info-value">/{{ page.pageSlug }}</span>
                  </div>
                  <div class="info-item">
                    <span class="info-label">Status:</span>
                    <span class="info-value" [class]="page.status">
                      {{ page.status }}
                    </span>
                  </div>
                  <div class="info-item">
                    <span class="info-label">Blocks:</span>
                    <span class="info-value">{{ page.blocks.length }}</span>
                  </div>
                </div>

                <div class="page-actions">
                  <a [routerLink]="['/page-editor', page.id]" class="btn-primary">
                    Edit Page
                  </a>
                  <a [routerLink]="['/', page.pageSlug]" class="btn-secondary" target="_blank">
                    Preview
                  </a>
                  <button class="btn-export" (click)="exportPage(page)" title="Export page">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                      <polyline points="7 10 12 15 17 10"></polyline>
                      <line x1="12" y1="15" x2="12" y2="3"></line>
                    </svg>
                  </button>
                </div>
              </div>
            }
          </div>
        </div>

        <!-- Custom Pages Section -->
        <div class="pages-section">
          <div class="section-header">
            <div class="section-info">
              <h2>Custom Pages</h2>
              <p>Your custom pages that can be edited or deleted ({{ customPagesFiltered().length }} / {{ pageLimit() || 0 }} used)</p>
            </div>
          </div>

          @if (customPagesFiltered().length > 0) {
            <div class="pages-grid">
              @for (page of customPagesFiltered(); track page.id) {
                <div class="page-card custom-page">
                  <div class="page-header">
                    <h3>{{ page.pageTitle }}</h3>
                    <span class="page-type-badge custom">
                      Custom
                    </span>
                  </div>

                  <div class="page-info">
                    <div class="info-item">
                      <span class="info-label">Slug:</span>
                      <span class="info-value">/{{ page.pageSlug }}</span>
                    </div>
                    <div class="info-item">
                      <span class="info-label">Status:</span>
                      <span class="info-value" [class]="page.status">
                        {{ page.status }}
                      </span>
                    </div>
                    <div class="info-item">
                      <span class="info-label">Blocks:</span>
                      <span class="info-value">{{ page.blocks.length }}</span>
                    </div>
                  </div>

                  <div class="page-actions">
                    <a [routerLink]="['/page-editor', page.id]" class="btn-primary">
                      Edit Page
                    </a>
                    <a [routerLink]="['/', page.pageSlug]" class="btn-secondary" target="_blank">
                      Preview
                    </a>
                    <button class="btn-export" (click)="exportPage(page)" title="Export page">
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                        <polyline points="7 10 12 15 17 10"></polyline>
                        <line x1="12" y1="15" x2="12" y2="3"></line>
                      </svg>
                    </button>
                    <button class="btn-danger" (click)="openDeleteModal(page)" title="Delete page">
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        <line x1="10" y1="11" x2="10" y2="17"></line>
                        <line x1="14" y1="11" x2="14" y2="17"></line>
                      </svg>
                    </button>
                  </div>
                </div>
              }
            </div>
          } @else {
            <div class="empty-state">
              <h3>No custom pages yet</h3>
              <p>Create your first custom page to extend your website</p>
              <button class="btn-primary" (click)="openCreateModal()" [disabled]="isAtPageLimit()">
                Create Custom Page
              </button>
            </div>
          }
        </div>
      }

      <!-- Create Page Modal -->
      @if (showCreateModal()) {
        <div class="modal-overlay" (click)="closeCreateModal()">
          <div class="modal-content" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h2>Create New Page</h2>
              <button class="btn-close" (click)="closeCreateModal()">×</button>
            </div>

            <div class="modal-body">
              @if (createError()) {
                <div class="error-message">
                  {{ createError() }}
                </div>
              }

              <div class="form-group">
                <label for="pageTitle">Page Title</label>
                <input
                  id="pageTitle"
                  type="text"
                  class="form-input"
                  [(ngModel)]="newPageTitle"
                  placeholder="e.g., About Us"
                  (ngModelChange)="generateSlug()">
              </div>

              <div class="form-group">
                <label for="pageSlug">Page Slug (URL)</label>
                <input
                  id="pageSlug"
                  type="text"
                  class="form-input"
                  [(ngModel)]="newPageSlug"
                  placeholder="e.g., about-us">
                <small class="help-text">Will be accessible at: /{{ newPageSlug }}</small>
              </div>
            </div>

            <div class="modal-footer">
              <button class="btn-secondary" (click)="closeCreateModal()" [disabled]="creating()">
                Cancel
              </button>
              <button class="btn-primary" (click)="createPage()" [disabled]="creating() || !newPageTitle || !newPageSlug">
                @if (creating()) {
                  <span class="spinner-small"></span>
                  Creating...
                } @else {
                  Create Page
                }
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Delete Confirmation Modal -->
      @if (showDeleteModal() && pageToDelete()) {
        <div class="modal-overlay" (click)="closeDeleteModal()">
          <div class="modal-content modal-danger" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h2>Delete Page</h2>
              <button class="btn-close" (click)="closeDeleteModal()">×</button>
            </div>

            <div class="modal-body">
              @if (deleteError()) {
                <div class="error-message">
                  {{ deleteError() }}
                </div>
              }

              <p class="delete-warning">
                Are you sure you want to delete <strong>{{ pageToDelete()!.pageTitle }}</strong>?
              </p>
              <p class="delete-info">
                This action cannot be undone. All content and blocks will be permanently removed.
              </p>
            </div>

            <div class="modal-footer">
              <button class="btn-secondary" (click)="closeDeleteModal()" [disabled]="deleting()">
                Cancel
              </button>
              <button class="btn-danger-solid" (click)="confirmDelete()" [disabled]="deleting()">
                @if (deleting()) {
                  <span class="spinner-small"></span>
                  Deleting...
                } @else {
                  Delete Page
                }
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Import Page Modal -->
      @if (showImportModal()) {
        <div class="modal-overlay" (click)="closeImportModal()">
          <div class="modal-content" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h2>Import Page</h2>
              <button class="btn-close" (click)="closeImportModal()">×</button>
            </div>

            <div class="modal-body">
              @if (importError()) {
                <div class="error-message">
                  {{ importError() }}
                </div>
              }

              @if (!importData()) {
                <!-- File selection step -->
                <div class="import-dropzone"
                     (dragover)="onDragOver($event)"
                     (dragleave)="onDragLeave($event)"
                     (drop)="onFileDrop($event)"
                     [class.dragover]="isDragOver()">
                  <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                    <polyline points="17 8 12 3 7 8"></polyline>
                    <line x1="12" y1="3" x2="12" y2="15"></line>
                  </svg>
                  <p>Drag and drop a page export file here</p>
                  <p class="or-text">or</p>
                  <label class="btn-select-file">
                    Select File
                    <input type="file" accept=".json" (change)="onFileSelected($event)" hidden>
                  </label>
                  <small>Accepts .json files exported from Page Management</small>
                </div>
              } @else {
                <!-- Import options step -->
                <div class="import-preview">
                  <div class="preview-header">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                      <polyline points="14 2 14 8 20 8"></polyline>
                      <line x1="16" y1="13" x2="8" y2="13"></line>
                      <line x1="16" y1="17" x2="8" y2="17"></line>
                      <polyline points="10 9 9 9 8 9"></polyline>
                    </svg>
                    <div>
                      <h4>{{ importData()!.page.pageTitle }}</h4>
                      <small>{{ importData()!.page.blocks.length }} blocks</small>
                    </div>
                  </div>

                  <div class="form-group">
                    <label for="importTitle">Page Title</label>
                    <input
                      id="importTitle"
                      type="text"
                      class="form-input"
                      [(ngModel)]="importTitle"
                      placeholder="Enter page title">
                  </div>

                  <div class="form-group">
                    <label for="importSlug">Page Slug (URL)</label>
                    <input
                      id="importSlug"
                      type="text"
                      class="form-input"
                      [(ngModel)]="importSlug"
                      placeholder="e.g., my-page">
                    <small class="help-text">Will be accessible at: /{{ importSlug }}</small>
                  </div>

                  <div class="form-group">
                    <label class="checkbox-label">
                      <input
                        type="checkbox"
                        [(ngModel)]="importAsCustomPage">
                      Import as custom page
                    </label>
                    <small class="help-text">Custom pages can be deleted; core pages cannot</small>
                  </div>

                  <button class="btn-change-file" (click)="clearImportData()">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <polyline points="1 4 1 10 7 10"></polyline>
                      <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"></path>
                    </svg>
                    Select different file
                  </button>
                </div>
              }
            </div>

            <div class="modal-footer">
              <button class="btn-secondary" (click)="closeImportModal()" [disabled]="importing()">
                Cancel
              </button>
              <button
                class="btn-primary"
                (click)="confirmImport()"
                [disabled]="importing() || !importData() || !importTitle || !importSlug">
                @if (importing()) {
                  <span class="spinner-small"></span>
                  Importing...
                } @else {
                  Import Page
                }
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .admin-container {
      max-width: 1400px;
      margin: 0 auto;
      padding: 2rem;
      padding-top: 10rem;
      min-height: 100vh;
    }

    .management-header {
      margin-bottom: 3rem;
      padding-top: 1.5rem;

      .header-content {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        margin-bottom: 1rem;
      }

      h1 {
        font-size: 2.5rem;
        font-weight: 200;
        color: #e6d7ff;
        margin: 0 0 0.5rem 0;
        background: linear-gradient(135deg, #e6d7ff, #c084fc);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        background-clip: text;
      }

      p {
        color: #b8a9d1;
        font-size: 1.1rem;
        margin: 0;
      }

      .header-buttons {
        display: flex;
        gap: 1rem;
      }

      .btn-create,
      .btn-import,
      .btn-assets {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.75rem 1.5rem;
        border: none;
        border-radius: 8px;
        font-size: 1rem;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.3s;
        text-decoration: none;

        &:hover:not(:disabled) {
          transform: translateY(-2px);
        }

        &:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        svg {
          width: 20px;
          height: 20px;
        }
      }

      .btn-create {
        background: var(--gradient-primary);
        color: white;

        &:hover:not(:disabled) {
          box-shadow: 0 5px 15px rgba(192, 132, 252, 0.4);
        }
      }

      .btn-import {
        background: transparent;
        color: var(--light-purple);
        border: 1px solid rgba(192, 132, 252, 0.4);

        &:hover {
          background: rgba(192, 132, 252, 0.1);
          border-color: var(--primary-purple);
        }
      }

      .btn-assets {
        background: transparent;
        color: #22c55e;
        border: 1px solid rgba(34, 197, 94, 0.4);

        &:hover {
          background: rgba(34, 197, 94, 0.1);
          border-color: #22c55e;
          box-shadow: 0 5px 15px rgba(34, 197, 94, 0.2);
        }
      }

      .page-limit-info {
        display: flex;
        align-items: center;
        gap: 1rem;
        padding: 0.75rem 1rem;
        background: rgba(192, 132, 252, 0.1);
        border: 1px solid rgba(192, 132, 252, 0.3);
        border-radius: 8px;
        color: var(--light-purple);
        font-size: 0.9rem;

        .limit-warning {
          color: #fbbf24;
          font-weight: 500;
        }
      }
    }

    .loading,
    .error {
      text-align: center;
      padding: 4rem 2rem;
      color: var(--text-muted);

      .spinner {
        width: 50px;
        height: 50px;
        border: 4px solid rgba(192, 132, 252, 0.2);
        border-top-color: var(--primary-purple);
        border-radius: 50%;
        animation: spin 1s linear infinite;
        margin: 0 auto 1.5rem;
      }
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    .pages-section {
      margin-bottom: 4rem;

      &:last-of-type {
        margin-bottom: 2rem;
      }
    }

    .section-header {
      margin-bottom: 2rem;
      padding-bottom: 1rem;
      border-bottom: 2px solid rgba(192, 132, 252, 0.2);

      .section-info {
        h2 {
          font-size: 1.8rem;
          font-weight: 300;
          color: var(--light-purple);
          margin: 0 0 0.5rem 0;
        }

        p {
          color: var(--text-muted);
          font-size: 0.95rem;
          margin: 0;
        }
      }
    }

    .pages-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
      gap: 2rem;
    }

    .page-card {
      background: rgba(30, 20, 40, 0.6);
      border: 1px solid rgba(192, 132, 252, 0.3);
      border-radius: 12px;
      padding: 2rem;
      transition: all 0.3s;

      &:hover {
        border-color: var(--primary-purple);
        transform: translateY(-5px);
        box-shadow: 0 10px 30px rgba(192, 132, 252, 0.2);
      }

      &.core-page {
        background: rgba(139, 92, 246, 0.05);
        border-color: rgba(139, 92, 246, 0.4);

        &:hover {
          border-color: rgba(139, 92, 246, 0.6);
          box-shadow: 0 10px 30px rgba(139, 92, 246, 0.15);
        }
      }

      &.custom-page {
        background: rgba(34, 197, 94, 0.03);
        border-color: rgba(34, 197, 94, 0.3);

        &:hover {
          border-color: rgba(34, 197, 94, 0.5);
          box-shadow: 0 10px 30px rgba(34, 197, 94, 0.1);
        }
      }

      .page-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 1.5rem;

        h3 {
          font-size: 1.3rem;
          font-weight: 400;
          color: var(--light-purple);
          margin: 0;
        }

        .page-type-badge {
          padding: 0.25rem 0.75rem;
          border-radius: 12px;
          font-size: 0.75rem;
          text-transform: uppercase;
          font-weight: 500;

          &.core {
            background: rgba(139, 92, 246, 0.2);
            color: var(--primary-purple);
          }

          &.custom {
            background: rgba(34, 197, 94, 0.2);
            color: #22c55e;
          }
        }
      }

      .page-info {
        margin-bottom: 1.5rem;

        .info-item {
          display: flex;
          justify-content: space-between;
          padding: 0.5rem 0;
          border-bottom: 1px solid rgba(192, 132, 252, 0.1);

          .info-label {
            color: var(--text-muted);
            font-size: 0.9rem;
          }

          .info-value {
            color: var(--light-purple);
            font-size: 0.9rem;

            &.draft {
              color: #fbbf24;
            }

            &.published {
              color: #22c55e;
            }
          }
        }
      }

      .page-actions {
        display: flex;
        gap: 1rem;

        .btn-primary,
        .btn-secondary {
          flex: 1;
          padding: 0.75rem;
          text-align: center;
          text-decoration: none;
          border-radius: 8px;
          font-size: 0.9rem;
          font-weight: 500;
          transition: all 0.3s;
        }

        .btn-primary {
          background: var(--gradient-primary);
          color: white;

          &:hover {
            transform: translateY(-2px);
            box-shadow: 0 5px 15px rgba(192, 132, 252, 0.4);
          }
        }

        .btn-secondary {
          background: transparent;
          color: var(--light-purple);
          border: 1px solid rgba(192, 132, 252, 0.4);

          &:hover {
            background: rgba(192, 132, 252, 0.1);
            border-color: var(--primary-purple);
          }
        }

        .btn-export {
          padding: 0.75rem;
          background: transparent;
          border: 1px solid rgba(34, 197, 94, 0.4);
          border-radius: 8px;
          color: #22c55e;
          cursor: pointer;
          transition: all 0.3s;
          display: flex;
          align-items: center;
          justify-content: center;

          &:hover {
            background: rgba(34, 197, 94, 0.1);
            border-color: #22c55e;
            transform: translateY(-2px);
          }
        }

        .btn-danger {
          padding: 0.75rem;
          background: transparent;
          border: 1px solid rgba(239, 68, 68, 0.4);
          border-radius: 8px;
          color: #f87171;
          cursor: pointer;
          transition: all 0.3s;
          display: flex;
          align-items: center;
          justify-content: center;

          &:hover {
            background: rgba(239, 68, 68, 0.1);
            border-color: #ef4444;
            transform: translateY(-2px);
          }
        }
      }
    }

    .empty-state {
      text-align: center;
      padding: 4rem 2rem;
      color: var(--text-muted);
      grid-column: 1 / -1;

      h3 {
        font-size: 1.5rem;
        color: var(--light-purple);
        margin-bottom: 0.5rem;
      }

      p {
        margin-bottom: 1.5rem;
      }

      .btn-primary {
        padding: 0.75rem 2rem;
        background: var(--gradient-primary);
        color: white;
        border: none;
        border-radius: 8px;
        font-size: 1rem;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.3s;

        &:hover {
          transform: translateY(-2px);
          box-shadow: 0 5px 15px rgba(192, 132, 252, 0.4);
        }
      }
    }

    /* Modal Styles */
    .modal-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.8);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      padding: 2rem;
    }

    .modal-content {
      background: rgba(20, 10, 30, 0.95);
      border: 1px solid rgba(192, 132, 252, 0.3);
      border-radius: 12px;
      width: 100%;
      max-width: 500px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
    }

    .modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 1.5rem 2rem;
      border-bottom: 1px solid rgba(192, 132, 252, 0.2);

      h2 {
        font-size: 1.5rem;
        font-weight: 400;
        color: var(--light-purple);
        margin: 0;
      }

      .btn-close {
        background: none;
        border: none;
        color: var(--text-muted);
        font-size: 2rem;
        cursor: pointer;
        padding: 0;
        width: 32px;
        height: 32px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: color 0.3s;

        &:hover {
          color: var(--light-purple);
        }
      }
    }

    .modal-body {
      padding: 2rem;
    }

    .error-message {
      padding: 1rem;
      background: rgba(239, 68, 68, 0.1);
      border: 1px solid rgba(239, 68, 68, 0.3);
      border-radius: 8px;
      color: #f87171;
      margin-bottom: 1.5rem;
    }

    .form-group {
      margin-bottom: 1.5rem;

      label {
        display: block;
        color: var(--light-purple);
        font-size: 0.9rem;
        font-weight: 500;
        margin-bottom: 0.5rem;
      }

      .form-input {
        width: 100%;
        padding: 0.75rem;
        background: rgba(15, 10, 25, 0.6);
        border: 1px solid rgba(192, 132, 252, 0.3);
        border-radius: 6px;
        color: var(--light-purple);
        font-size: 1rem;

        &:focus {
          outline: none;
          border-color: var(--primary-purple);
          background: rgba(15, 10, 25, 0.8);
        }

        &::placeholder {
          color: var(--text-muted);
          opacity: 0.5;
        }
      }

      .help-text {
        display: block;
        color: var(--text-muted);
        font-size: 0.8rem;
        margin-top: 0.5rem;
      }
    }

    .modal-footer {
      display: flex;
      gap: 1rem;
      padding: 1.5rem 2rem;
      border-top: 1px solid rgba(192, 132, 252, 0.2);

      button {
        flex: 1;
        padding: 0.75rem;
        border-radius: 8px;
        font-size: 1rem;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.3s;
        border: none;

        &:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
      }

      .btn-primary {
        background: var(--gradient-primary);
        color: white;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 0.5rem;

        &:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 5px 15px rgba(192, 132, 252, 0.4);
        }
      }

      .btn-secondary {
        background: transparent;
        color: var(--light-purple);
        border: 1px solid rgba(192, 132, 252, 0.4);

        &:hover:not(:disabled) {
          background: rgba(192, 132, 252, 0.1);
          border-color: var(--primary-purple);
        }
      }
    }

    .spinner-small {
      width: 16px;
      height: 16px;
      border: 2px solid rgba(255, 255, 255, 0.3);
      border-top-color: white;
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }

    /* Delete Modal Styles */
    .modal-danger {
      border-color: rgba(239, 68, 68, 0.3);
    }

    .delete-warning {
      color: var(--light-purple);
      font-size: 1rem;
      margin-bottom: 1rem;

      strong {
        color: #f87171;
      }
    }

    .delete-info {
      color: var(--text-muted);
      font-size: 0.9rem;
      margin: 0;
    }

    .btn-danger-solid {
      background: linear-gradient(135deg, #ef4444, #dc2626);
      color: white;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;

      &:hover:not(:disabled) {
        transform: translateY(-2px);
        box-shadow: 0 5px 15px rgba(239, 68, 68, 0.4);
      }
    }

    /* Import Modal Styles */
    .import-dropzone {
      border: 2px dashed rgba(192, 132, 252, 0.3);
      border-radius: 12px;
      padding: 3rem 2rem;
      text-align: center;
      transition: all 0.3s;
      cursor: pointer;

      &:hover,
      &.dragover {
        border-color: var(--primary-purple);
        background: rgba(139, 92, 246, 0.05);
      }

      svg {
        color: var(--primary-purple);
        margin-bottom: 1rem;
        opacity: 0.7;
      }

      p {
        color: var(--light-purple);
        margin: 0 0 0.5rem 0;
      }

      .or-text {
        color: var(--text-muted);
        font-size: 0.9rem;
        margin: 1rem 0;
      }

      .btn-select-file {
        display: inline-block;
        padding: 0.75rem 1.5rem;
        background: var(--gradient-primary);
        color: white;
        border-radius: 8px;
        cursor: pointer;
        font-weight: 500;
        transition: all 0.3s;
        margin-bottom: 1rem;

        &:hover {
          transform: translateY(-2px);
          box-shadow: 0 5px 15px rgba(192, 132, 252, 0.4);
        }
      }

      small {
        display: block;
        color: var(--text-muted);
        font-size: 0.8rem;
      }
    }

    .import-preview {
      .preview-header {
        display: flex;
        align-items: center;
        gap: 1rem;
        padding: 1rem;
        background: rgba(139, 92, 246, 0.1);
        border: 1px solid rgba(192, 132, 252, 0.3);
        border-radius: 8px;
        margin-bottom: 1.5rem;

        svg {
          color: var(--primary-purple);
        }

        h4 {
          color: var(--light-purple);
          margin: 0;
          font-weight: 500;
        }

        small {
          color: var(--text-muted);
        }
      }

      .checkbox-label {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        color: var(--light-purple);
        cursor: pointer;

        input[type="checkbox"] {
          width: 18px;
          height: 18px;
          accent-color: var(--primary-purple);
        }
      }

      .btn-change-file {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.5rem 1rem;
        background: transparent;
        border: 1px solid rgba(192, 132, 252, 0.3);
        border-radius: 6px;
        color: var(--text-muted);
        cursor: pointer;
        font-size: 0.85rem;
        transition: all 0.3s;
        margin-top: 1rem;

        &:hover {
          background: rgba(192, 132, 252, 0.1);
          color: var(--light-purple);
          border-color: rgba(192, 132, 252, 0.5);
        }
      }
    }

    @media (max-width: 768px) {
      .admin-container {
        padding: 8rem 1rem 1rem;
      }

      .pages-grid {
        grid-template-columns: 1fr;
      }

      .page-card .page-actions {
        flex-direction: column;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PageManagementComponent implements OnInit {
  private pageLayoutService = inject(PageLayoutService);
  private tenantService = inject(TenantService);
  private router = inject(Router);

  // Page list signals
  pages = signal<PageLayout[]>([]);
  customPages = signal<PageLayout[] | null>(null);
  loading = signal(true);
  error = signal<string | null>(null);

  // Computed signals for page categorization
  corePages = computed(() => this.pages().filter(p => p.pageType === 'core'));
  customPagesFiltered = computed(() => this.pages().filter(p => p.pageType === 'custom'));

  // Create page modal signals
  showCreateModal = signal(false);
  creating = signal(false);
  createError = signal<string | null>(null);
  newPageTitle = '';
  newPageSlug = '';

  // Delete confirmation modal signals
  showDeleteModal = signal(false);
  pageToDelete = signal<PageLayout | null>(null);
  deleting = signal(false);
  deleteError = signal<string | null>(null);

  // Import modal signals
  showImportModal = signal(false);
  importing = signal(false);
  importError = signal<string | null>(null);
  importData = signal<PageExport | null>(null);
  isDragOver = signal(false);
  importTitle = '';
  importSlug = '';
  importAsCustomPage = true;

  // Subscription limits
  pageLimit = signal<number | null>(null);

  async ngOnInit() {
    try {
      this.loading.set(true);
      this.error.set(null);

      // Load all pages
      this.pageLayoutService.getAllPages(false).subscribe({
        next: (pages) => {
          this.pages.set(pages);
          this.loading.set(false);
        },
        error: (err) => {
          console.error('Error loading pages:', err);
          this.error.set('Failed to load pages');
          this.loading.set(false);
        }
      });

      // Load custom pages for limit checking
      this.pageLayoutService.getCustomPages().subscribe({
        next: (customPages) => {
          this.customPages.set(customPages);
        },
        error: (err) => {
          console.error('Error loading custom pages:', err);
        }
      });

      // Get page limit from subscription tier
      const tenant = this.tenantService.currentTenant();
      if (tenant) {
        this.pageLimit.set(this.getPageLimit(tenant.subscriptionTier));
      }
    } catch (err) {
      console.error('Error in page management:', err);
      this.error.set('An error occurred');
      this.loading.set(false);
    }
  }

  /**
   * Get custom page limit based on subscription tier
   */
  private getPageLimit(tier: string): number {
    const limits: Record<string, number> = {
      basic: 3,
      premium: 10,
      enterprise: 50
    };
    return limits[tier] || 3;
  }

  /**
   * Check if at page limit
   */
  isAtPageLimit(): boolean {
    const custom = this.customPages();
    const limit = this.pageLimit();
    return custom !== null && limit !== null && custom.length >= limit;
  }

  /**
   * Open create page modal
   */
  openCreateModal() {
    if (this.isAtPageLimit()) {
      return;
    }
    this.showCreateModal.set(true);
    this.createError.set(null);
    this.newPageTitle = '';
    this.newPageSlug = '';
  }

  /**
   * Close create page modal
   */
  closeCreateModal() {
    this.showCreateModal.set(false);
    this.createError.set(null);
    this.newPageTitle = '';
    this.newPageSlug = '';
  }

  /**
   * Generate URL-friendly slug from title
   */
  generateSlug() {
    if (!this.newPageTitle) {
      this.newPageSlug = '';
      return;
    }

    this.newPageSlug = this.newPageTitle
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '') // Remove special chars
      .replace(/\s+/g, '-') // Replace spaces with hyphens
      .replace(/--+/g, '-') // Replace multiple hyphens with single
      .replace(/^-+|-+$/g, ''); // Remove leading/trailing hyphens
  }

  /**
   * Create new page
   */
  async createPage() {
    if (!this.newPageTitle || !this.newPageSlug) {
      this.createError.set('Please fill in all fields');
      return;
    }

    const tenantId = this.tenantService.getCurrentTenantId();
    if (!tenantId) {
      this.createError.set('No tenant context available');
      return;
    }

    this.creating.set(true);
    this.createError.set(null);

    try {
      // Create new page layout
      const newPage = createNewPageLayout(
        tenantId,
        'custom',
        this.newPageSlug,
        this.newPageTitle
      );

      // Save to Firestore
      this.pageLayoutService.createPage(newPage).subscribe({
        next: (pageId) => {
          console.log('Page created successfully:', pageId);
          this.creating.set(false);
          this.closeCreateModal();

          // Navigate to page editor with page data to avoid immediate fetch
          const pageWithId: PageLayout = {
            id: pageId,
            ...newPage
          };

          this.router.navigate(['/page-editor', pageId], {
            state: { pageData: pageWithId }
          });
        },
        error: (err) => {
          console.error('Error creating page:', err);
          this.creating.set(false);

          // Handle specific error messages
          if (err.message?.includes('limit reached')) {
            this.createError.set('Custom page limit reached for your subscription tier');
          } else if (err.message?.includes('already exists')) {
            this.createError.set('A page with this slug already exists');
          } else {
            this.createError.set('Failed to create page. Please try again.');
          }
        }
      });
    } catch (err) {
      console.error('Error in createPage:', err);
      this.creating.set(false);
      this.createError.set('An unexpected error occurred');
    }
  }

  /**
   * Open delete confirmation modal
   */
  openDeleteModal(page: PageLayout) {
    this.pageToDelete.set(page);
    this.showDeleteModal.set(true);
    this.deleteError.set(null);
  }

  /**
   * Close delete confirmation modal
   */
  closeDeleteModal() {
    this.showDeleteModal.set(false);
    this.pageToDelete.set(null);
    this.deleteError.set(null);
  }

  /**
   * Confirm and execute page deletion
   */
  confirmDelete() {
    const page = this.pageToDelete();
    if (!page?.id) {
      this.deleteError.set('Invalid page');
      return;
    }

    this.deleting.set(true);
    this.deleteError.set(null);

    this.pageLayoutService.deletePage(page.id).subscribe({
      next: () => {
        console.log('Page deleted successfully:', page.id);
        this.deleting.set(false);
        this.closeDeleteModal();

        // Refresh the page list
        this.pageLayoutService.getAllPages(false).subscribe({
          next: (pages) => {
            this.pages.set(pages);
          }
        });

        // Refresh custom pages count
        this.pageLayoutService.getCustomPages().subscribe({
          next: (customPages) => {
            this.customPages.set(customPages);
          }
        });
      },
      error: (err) => {
        console.error('Error deleting page:', err);
        this.deleting.set(false);

        if (err.message?.includes('Core pages cannot be deleted')) {
          this.deleteError.set('Core pages cannot be deleted');
        } else {
          this.deleteError.set('Failed to delete page. Please try again.');
        }
      }
    });
  }

  // ========== Export Methods ==========

  /**
   * Export a page to JSON file
   */
  async exportPage(page: PageLayout) {
    try {
      await this.pageLayoutService.downloadPageExport(page.id);
    } catch (err) {
      console.error('Error exporting page:', err);
      // Could show a toast notification here
    }
  }

  // ========== Import Methods ==========

  /**
   * Open import modal
   */
  openImportModal() {
    this.showImportModal.set(true);
    this.importError.set(null);
    this.importData.set(null);
    this.importTitle = '';
    this.importSlug = '';
    this.importAsCustomPage = true;
  }

  /**
   * Close import modal
   */
  closeImportModal() {
    this.showImportModal.set(false);
    this.importError.set(null);
    this.importData.set(null);
    this.importTitle = '';
    this.importSlug = '';
  }

  /**
   * Clear import data to select a different file
   */
  clearImportData() {
    this.importData.set(null);
    this.importError.set(null);
    this.importTitle = '';
    this.importSlug = '';
  }

  /**
   * Handle file selection from input
   */
  async onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      await this.processImportFile(input.files[0]);
    }
  }

  /**
   * Handle drag over event
   */
  onDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver.set(true);
  }

  /**
   * Handle drag leave event
   */
  onDragLeave(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver.set(false);
  }

  /**
   * Handle file drop
   */
  async onFileDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver.set(false);

    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      await this.processImportFile(files[0]);
    }
  }

  /**
   * Process the import file
   */
  private async processImportFile(file: File) {
    this.importError.set(null);

    try {
      const data = await this.pageLayoutService.parseImportFile(file);
      this.importData.set(data);
      this.importTitle = data.page.pageTitle;
      this.importSlug = data.page.pageSlug;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to parse file';
      this.importError.set(errorMessage);
    }
  }

  /**
   * Confirm and execute the import
   */
  confirmImport() {
    const data = this.importData();
    if (!data || !this.importTitle || !this.importSlug) {
      this.importError.set('Please fill in all fields');
      return;
    }

    this.importing.set(true);
    this.importError.set(null);

    this.pageLayoutService.importPage(data, {
      newTitle: this.importTitle,
      newSlug: this.importSlug,
      asCustomPage: this.importAsCustomPage
    }).subscribe({
      next: (pageId) => {
        console.log('Page imported successfully:', pageId);
        this.importing.set(false);
        this.closeImportModal();

        // Navigate to page editor
        this.router.navigate(['/page-editor', pageId]);
      },
      error: (err) => {
        console.error('Error importing page:', err);
        this.importing.set(false);

        if (err.message?.includes('limit reached')) {
          this.importError.set('Custom page limit reached for your subscription tier');
        } else if (err.message?.includes('Invalid page export')) {
          this.importError.set('Invalid page export format');
        } else {
          this.importError.set('Failed to import page. Please try again.');
        }
      }
    });
  }
}
