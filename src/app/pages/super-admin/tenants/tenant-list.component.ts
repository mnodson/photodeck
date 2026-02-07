import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { SuperAdminTenantService } from '../../../services/super-admin-tenant.service';
import { DomainManagementService } from '../../../services/domain-management.service';
import { TicketService } from '../../../services/ticket.service';
import { Tenant } from '../../../models/tenant.model';
import { RevenueAnalyticsComponent } from './revenue-analytics.component';

@Component({
  selector: 'app-tenant-list',
  imports: [CommonModule, RouterLink, FormsModule, RevenueAnalyticsComponent],
  template: `
    <div class="super-admin-container">
      <div class="admin-header">
        <div class="header-top">
          <div class="header-title">
            <h1>Tenant Management</h1>
            <p class="admin-subtitle">Manage photographer accounts and subscriptions</p>
          </div>
          <a routerLink="/super-admin/tickets" class="tickets-link">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
            </svg>
            Support Tickets
            @if (unresolvedTicketCount() > 0) {
              <span class="ticket-count-badge">{{ unresolvedTicketCount() }}</span>
            }
          </a>
        </div>
      </div>

      <!-- Actions Bar -->
      <div class="actions-bar">
        <div class="search-box">
          <input
            type="text"
            [(ngModel)]="searchTerm"
            (input)="onSearchChange()"
            placeholder="Search tenants by name, slug, or domain..."
            class="search-input" />
          <svg class="search-icon" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"></circle>
            <path d="m21 21-4.35-4.35"></path>
          </svg>
        </div>

        <div class="filter-group">
          <select [(ngModel)]="statusFilter" (change)="onFilterChange()" class="filter-select">
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="trial">Trial</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>

        <a routerLink="/super-admin/maintenance" class="btn-secondary">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path>
          </svg>
          Maintenance
        </a>

        <a routerLink="/super-admin/tenants/create" class="btn-primary">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
          New Tenant
        </a>
      </div>

      <!-- Revenue Analytics -->
      <app-revenue-analytics></app-revenue-analytics>

      <!-- Stats Cards -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-label">Total Tenants</div>
          <div class="stat-value">{{ stats().total }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Active</div>
          <div class="stat-value stat-success">{{ stats().active }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Trial</div>
          <div class="stat-value stat-warning">{{ stats().trial }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Inactive</div>
          <div class="stat-value stat-muted">{{ stats().inactive }}</div>
        </div>
      </div>

      <!-- Loading State -->
      @if (loading()) {
        <div class="loading-state">
          <div class="spinner"></div>
          <p>Loading tenants...</p>
        </div>
      }

      <!-- Error State -->
      @if (error()) {
        <div class="error-state">
          <p>{{ error() }}</p>
          <button (click)="loadTenants()" class="btn-secondary">Retry</button>
        </div>
      }

      <!-- Tenants Table -->
      @if (!loading() && !error()) {
        @if (filteredTenants().length === 0) {
          <div class="empty-state">
            <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
              <circle cx="9" cy="7" r="4"></circle>
              <path d="M22 21v-2a4 4 0 0 0-3-3.87"></path>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
            </svg>
            <h3>No tenants found</h3>
            <p>{{ searchTerm() ? 'Try adjusting your search' : 'Get started by creating your first tenant' }}</p>
          </div>
        } @else {
          <div class="table-container">
            <table class="tenants-table">
              <thead>
                <tr>
                  <th>Business Name</th>
                  <th>Slug / Domain</th>
                  <th>Owner</th>
                  <th>Status</th>
                  <th>Tier</th>
                  <th class="actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (tenant of filteredTenants(); track tenant.id) {
                  <tr>
                    <td class="tenant-name">
                      <div class="name-cell">
                        <strong>{{ tenant.businessName }}</strong>
                      </div>
                    </td>
                    <td>
                      <div class="domain-cell">
                        <a [href]="'https://' + tenant.slug + '.photodeck.us'" target="_blank" class="subdomain-link">
                          <code class="slug">{{ tenant.slug }}.photodeck.us</code>
                        </a>
                        @if (tenant.domain && !tenant.domain.includes('photodeck.us')) {
                          <div class="custom-domain-row">
                            <a [href]="'https://' + tenant.domain" target="_blank" class="custom-domain-link">
                              <span class="domain">{{ tenant.domain }}</span>
                            </a>
                            @if (tenant.customDomainConfig?.status; as status) {
                              <span class="domain-status-badge" [class]="'domain-status-' + status">
                                {{ status }}
                              </span>
                            } @else {
                              <span class="custom-badge">Custom</span>
                            }
                          </div>
                        }
                      </div>
                    </td>
                    <td>
                      <div class="owner-cell">
                        <span>{{ tenant.ownerName }}</span>
                        <small>{{ tenant.ownerEmail }}</small>
                      </div>
                    </td>
                    <td>
                      <span class="status-badge" [class]="'status-' + tenant.status">
                        {{ tenant.status }}
                      </span>
                    </td>
                    <td>
                      <span class="tier-badge" [class]="'tier-' + tenant.subscriptionTier">
                        {{ tenant.subscriptionTier }}
                      </span>
                    </td>
                    <td class="actions-cell">
                      <div class="action-buttons">
                        <a [href]="getTenantUrl(tenant)" target="_blank" class="btn-icon" title="View Site">
                          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                            <polyline points="15 3 21 3 21 9"></polyline>
                            <line x1="10" y1="14" x2="21" y2="3"></line>
                          </svg>
                        </a>
                        <button (click)="showUsagePanel(tenant)" class="btn-icon btn-icon-usage" title="View Usage">
                          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M21 21H4.6c-.6 0-1-.4-1-1V3"></path>
                            <path d="m5 19 6-6 4 4 6-8"></path>
                          </svg>
                        </button>
                        @if (tenant.customDomainConfig) {
                          <button (click)="showDnsInfo(tenant)" class="btn-icon btn-icon-dns" title="View DNS Info">
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                              <circle cx="12" cy="12" r="10"></circle>
                              <line x1="2" y1="12" x2="22" y2="12"></line>
                              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
                            </svg>
                          </button>
                        }
                        <a [routerLink]="['/super-admin/tenants', tenant.id, 'edit']" class="btn-icon" title="Edit Tenant">
                          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                          </svg>
                        </a>
                        <button (click)="confirmDelete(tenant)" class="btn-icon btn-icon-danger" title="Delete Tenant">
                          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="3 6 5 6 21 6"></polyline>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                            <line x1="10" y1="11" x2="10" y2="17"></line>
                            <line x1="14" y1="11" x2="14" y2="17"></line>
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      }

      <!-- Delete Confirmation Modal -->
      @if (showDeleteModal()) {
        <div class="modal-overlay" (click)="cancelDelete()">
          <div class="modal-content" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h2>Delete Tenant</h2>
              <button class="close-btn" (click)="cancelDelete()">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
            <div class="modal-body">
              <div class="warning-icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                  <line x1="12" y1="9" x2="12" y2="13"></line>
                  <line x1="12" y1="17" x2="12.01" y2="17"></line>
                </svg>
              </div>
              @if (tenantToDelete(); as tenant) {
                <p class="modal-message">
                  Are you sure you want to delete <strong>{{ tenant.businessName }}</strong>?
                </p>
                <div class="tenant-details">
                  <p><strong>Slug:</strong> {{ tenant.slug }}</p>
                  <p><strong>Domain:</strong> {{ tenant.domain }}</p>
                  <p><strong>Owner:</strong> {{ tenant.ownerEmail }}</p>
                </div>
                <div class="warning-message">
                  <strong>Warning:</strong> This action cannot be undone. The tenant record will be permanently deleted.
                </div>
              }
            </div>
            <div class="modal-footer">
              <button class="btn-secondary" (click)="cancelDelete()" [disabled]="deleting()">
                Cancel
              </button>
              <button class="btn-danger" (click)="deleteTenant()" [disabled]="deleting()">
                @if (deleting()) {
                  <div class="spinner-small"></div>
                  <span>Deleting...</span>
                } @else {
                  <span>Delete Tenant</span>
                }
              </button>
            </div>
          </div>
        </div>
      }

      <!-- DNS Info Modal -->
      @if (showDnsModal()) {
        <div class="modal-overlay" (click)="closeDnsModal()">
          <div class="modal-content dns-modal" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h2>DNS Configuration</h2>
              <button class="close-btn" (click)="closeDnsModal()">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
            <div class="modal-body dns-body">
              @if (dnsTenant(); as tenant) {
                <div class="dns-header-info">
                  <p><strong>Domain:</strong> {{ tenant.customDomainConfig?.hostname }}</p>
                  <p>
                    <strong>Status:</strong>
                    <span class="dns-status" [class]="'dns-status-' + tenant.customDomainConfig?.status">
                      {{ tenant.customDomainConfig?.status }}
                    </span>
                  </p>
                </div>

                <div class="dns-instructions">
                  <h4>Required DNS Records</h4>
                  <p>Add these records to your domain registrar:</p>
                </div>

                @if (tenant.customDomainConfig?.verificationRecords?.cname) {
                  <div class="dns-record">
                    <span class="record-type">CNAME</span>
                    <div class="record-details">
                      <div class="record-row">
                        <span class="record-label">Name:</span>
                        <code>{{ tenant.customDomainConfig?.verificationRecords?.cname?.name }}</code>
                        <button class="copy-btn" (click)="copyToClipboard(tenant.customDomainConfig?.verificationRecords?.cname?.name || '')" title="Copy">
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                          </svg>
                        </button>
                      </div>
                      <div class="record-row">
                        <span class="record-label">Target:</span>
                        <code>{{ tenant.customDomainConfig?.verificationRecords?.cname?.target }}</code>
                        <button class="copy-btn" (click)="copyToClipboard(tenant.customDomainConfig?.verificationRecords?.cname?.target || '')" title="Copy">
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                }

                @if (tenant.customDomainConfig?.verificationRecords?.txt) {
                  <div class="dns-record">
                    <span class="record-type">TXT</span>
                    <div class="record-details">
                      <div class="record-row">
                        <span class="record-label">Name:</span>
                        <code>{{ tenant.customDomainConfig?.verificationRecords?.txt?.name }}</code>
                        <button class="copy-btn" (click)="copyToClipboard(tenant.customDomainConfig?.verificationRecords?.txt?.name || '')" title="Copy">
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                          </svg>
                        </button>
                      </div>
                      <div class="record-row">
                        <span class="record-label">Value:</span>
                        <code class="txt-value">{{ tenant.customDomainConfig?.verificationRecords?.txt?.value }}</code>
                        <button class="copy-btn" (click)="copyToClipboard(tenant.customDomainConfig?.verificationRecords?.txt?.value || '')" title="Copy">
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                }

                @if (!tenant.customDomainConfig?.verificationRecords) {
                  <div class="no-records">
                    <p>No DNS verification records available. The domain may already be verified or records haven't been generated yet.</p>
                  </div>
                }

                <div class="dns-note">
                  <p>DNS changes may take up to 24-48 hours to propagate. Click "Refresh Status" to check for updates.</p>
                </div>
              }
            </div>
            <div class="modal-footer">
              <button class="btn-secondary" (click)="refreshDomainStatus()" [disabled]="refreshingDns()">
                @if (refreshingDns()) {
                  <div class="spinner-small"></div>
                  <span>Refreshing...</span>
                } @else {
                  <span>Refresh Status</span>
                }
              </button>
              <button class="btn-primary" (click)="closeDnsModal()">
                Close
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Usage Flyout Panel -->
      @if (showUsageFlyout()) {
        <div class="flyout-overlay" (click)="closeUsagePanel()">
          <div class="flyout-panel" (click)="$event.stopPropagation()">
            <div class="flyout-header">
              <div class="flyout-title">
                <h2>Resource Usage</h2>
                @if (usageTenant(); as tenant) {
                  <span class="tenant-name">{{ tenant.businessName }}</span>
                }
              </div>
              <button class="close-btn" (click)="closeUsagePanel()">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>

            @if (usageTenant(); as tenant) {
              <div class="flyout-body">
                <!-- Tier Info -->
                <div class="tier-section">
                  <span class="section-label">Current Plan</span>
                  <span class="tier-badge large" [class]="'tier-' + tenant.subscriptionTier">
                    {{ tenant.subscriptionTier }}
                  </span>
                </div>

                <!-- Usage Metrics -->
                <div class="usage-metrics">
                  <!-- Storage -->
                  <div class="usage-metric">
                    <div class="metric-header">
                      <span class="metric-label">Storage</span>
                      <span class="metric-value">{{ formatTenantStorage(tenant) }}</span>
                    </div>
                    <div class="progress-bar">
                      <div
                        class="progress-fill"
                        [class.warning]="getStoragePercentage(tenant) >= 75"
                        [class.critical]="getStoragePercentage(tenant) >= 90"
                        [style.width.%]="getStoragePercentage(tenant)">
                      </div>
                    </div>
                    <span class="metric-percentage">{{ getStoragePercentage(tenant).toFixed(1) }}% used</span>
                  </div>

                  <!-- Galleries -->
                  <div class="usage-metric">
                    <div class="metric-header">
                      <span class="metric-label">Galleries</span>
                      <span class="metric-value">{{ getGalleriesUsage(tenant) }}</span>
                    </div>
                    <div class="progress-bar">
                      <div
                        class="progress-fill"
                        [class.warning]="getGalleriesPercentage(tenant) >= 75"
                        [class.critical]="getGalleriesPercentage(tenant) >= 90"
                        [style.width.%]="getGalleriesPercentage(tenant)">
                      </div>
                    </div>
                    <span class="metric-percentage">{{ getGalleriesPercentage(tenant).toFixed(1) }}% used</span>
                  </div>

                  <!-- Custom Pages -->
                  <div class="usage-metric">
                    <div class="metric-header">
                      <span class="metric-label">Custom Pages</span>
                      <span class="metric-value">{{ getPagesUsage(tenant) }}</span>
                    </div>
                    <div class="progress-bar">
                      <div
                        class="progress-fill"
                        [class.warning]="getPagesPercentage(tenant) >= 75"
                        [class.critical]="getPagesPercentage(tenant) >= 90"
                        [style.width.%]="getPagesPercentage(tenant)">
                      </div>
                    </div>
                    <span class="metric-percentage">{{ getPagesPercentage(tenant).toFixed(1) }}% used</span>
                  </div>
                </div>

                <!-- Tenant Info -->
                <div class="info-section">
                  <div class="info-row">
                    <span class="section-label">Created</span>
                    <span class="info-value">{{ formatDate(tenant.createdAt) }}</span>
                  </div>
                  <div class="info-row">
                    <span class="section-label">Admins</span>
                    <span class="info-value">{{ tenant.adminEmails.length }}</span>
                  </div>
                </div>

                <!-- Last Updated -->
                @if (tenant.usage?.lastUpdatedAt || tenant.usage?.lastReconciledAt) {
                  <div class="last-updated-section">
                    <span class="section-label">Usage Updated</span>
                    <span class="last-updated-value">
                      {{ formatDate(tenant.usage?.lastUpdatedAt || tenant.usage?.lastReconciledAt) }}
                    </span>
                  </div>
                }
              </div>
            }

            <div class="flyout-footer">
              <button class="btn-primary" (click)="closeUsagePanel()">
                Close
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .super-admin-container {
      max-width: 1400px;
      margin: 0 auto;
      padding: 2rem;
    }

    .admin-header {
      margin-bottom: 2rem;
    }

    .header-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 1rem;
      flex-wrap: wrap;
    }

    .header-title h1 {
      font-size: 2rem;
      margin: 0 0 0.5rem 0;
      color: var(--text-light);
    }

    .admin-subtitle {
      color: var(--text-muted);
      margin: 0;
    }

    .tickets-link {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.5rem 1rem;
      background: rgba(96, 165, 250, 0.1);
      border: 1px solid rgba(96, 165, 250, 0.3);
      border-radius: 8px;
      color: #60a5fa;
      font-size: 0.875rem;
      font-weight: 500;
      text-decoration: none;
      transition: all 0.2s ease;

      svg {
        flex-shrink: 0;
      }

      &:hover {
        background: rgba(96, 165, 250, 0.2);
        border-color: #60a5fa;
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(96, 165, 250, 0.2);
      }
    }

    .ticket-count-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 20px;
      height: 20px;
      padding: 0 6px;
      background: #ef4444;
      color: white;
      font-size: 0.75rem;
      font-weight: 600;
      border-radius: 10px;
    }

    .actions-bar {
      display: flex;
      gap: 1rem;
      margin-bottom: 2rem;
      flex-wrap: wrap;
    }

    .search-box {
      flex: 1;
      min-width: 300px;
      position: relative;
    }

    .search-input {
      width: 100%;
      padding: 0.75rem 1rem 0.75rem 2.5rem;
      background: var(--dark-surface);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      color: var(--text-light);
      font-size: 0.95rem;
    }

    .search-input:focus {
      outline: none;
      border-color: var(--primary-purple);
    }

    .search-icon {
      position: absolute;
      left: 0.75rem;
      top: 50%;
      transform: translateY(-50%);
      color: var(--text-muted);
    }

    .filter-group {
      display: flex;
      gap: 0.5rem;
    }

    .filter-select {
      padding: 0.75rem 1rem;
      background: var(--dark-surface);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      color: var(--text-light);
      cursor: pointer;
    }

    .btn-primary {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.75rem 1.5rem;
      background: var(--primary-purple);
      color: white;
      border: none;
      border-radius: 8px;
      font-weight: 500;
      cursor: pointer;
      text-decoration: none;
      transition: all 0.2s;
    }

    .btn-primary:hover {
      background: var(--secondary-purple);
      transform: translateY(-1px);
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 1rem;
      margin-bottom: 2rem;
    }

    .stat-card {
      background: var(--dark-surface);
      padding: 1.5rem;
      border-radius: 12px;
      border: 1px solid rgba(255, 255, 255, 0.05);
    }

    .stat-label {
      color: var(--text-muted);
      font-size: 0.875rem;
      margin-bottom: 0.5rem;
    }

    .stat-value {
      font-size: 2rem;
      font-weight: 700;
      color: var(--text-light);
    }

    .stat-success { color: #10b981; }
    .stat-warning { color: #f59e0b; }
    .stat-muted { color: var(--text-muted); }

    .loading-state, .error-state, .empty-state {
      text-align: center;
      padding: 4rem 2rem;
      color: var(--text-muted);
    }

    .spinner {
      width: 48px;
      height: 48px;
      border: 4px solid rgba(255, 255, 255, 0.1);
      border-top-color: var(--primary-purple);
      border-radius: 50%;
      animation: spin 1s linear infinite;
      margin: 0 auto 1rem;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    .empty-state svg {
      opacity: 0.3;
      margin-bottom: 1rem;
    }

    .table-container {
      background: var(--dark-surface);
      border-radius: 12px;
      overflow: hidden;
      border: 1px solid rgba(255, 255, 255, 0.05);
    }

    .tenants-table {
      width: 100%;
      border-collapse: collapse;
    }

    .tenants-table th {
      background: rgba(0, 0, 0, 0.3);
      padding: 1rem;
      text-align: left;
      font-size: 0.875rem;
      font-weight: 600;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .tenants-table td {
      padding: 1rem;
      border-top: 1px solid rgba(255, 255, 255, 0.05);
    }

    .tenants-table tbody tr:hover {
      background: rgba(255, 255, 255, 0.02);
    }

    .tenant-name strong {
      color: var(--text-light);
      display: block;
    }

    .domain-cell {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }

    .slug {
      background: rgba(192, 132, 252, 0.1);
      color: var(--primary-purple);
      padding: 0.25rem 0.5rem;
      border-radius: 4px;
      font-size: 0.8rem;
      font-family: monospace;
      display: inline-block;
    }

    .domain {
      color: var(--text-muted);
      font-size: 0.875rem;
    }

    .subdomain-link, .custom-domain-link {
      text-decoration: none;
      display: flex;
      align-items: center;
      gap: 0.5rem;
      transition: opacity 0.2s;
    }

    .subdomain-link:hover, .custom-domain-link:hover {
      opacity: 0.8;
    }

    .custom-domain-link {
      margin-top: 0.25rem;
    }

    .custom-domain-row {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin-top: 0.25rem;
    }

    .custom-badge {
      background: rgba(16, 185, 129, 0.2);
      color: #10b981;
      padding: 0.125rem 0.375rem;
      border-radius: 4px;
      font-size: 0.7rem;
      font-weight: 600;
      text-transform: uppercase;
    }

    .domain-status-badge {
      padding: 0.125rem 0.375rem;
      border-radius: 4px;
      font-size: 0.7rem;
      font-weight: 600;
      text-transform: capitalize;
    }

    .domain-status-pending {
      background: rgba(245, 158, 11, 0.2);
      color: #f59e0b;
    }

    .domain-status-verifying {
      background: rgba(59, 130, 246, 0.2);
      color: #3b82f6;
    }

    .domain-status-active {
      background: rgba(16, 185, 129, 0.2);
      color: #10b981;
    }

    .domain-status-failed {
      background: rgba(239, 68, 68, 0.2);
      color: #ef4444;
    }

    .domain-status-expired {
      background: rgba(239, 68, 68, 0.2);
      color: #ef4444;
    }

    .owner-cell {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }

    .owner-cell small {
      color: var(--text-muted);
      font-size: 0.8rem;
    }

    .status-badge, .tier-badge {
      padding: 0.25rem 0.75rem;
      border-radius: 12px;
      font-size: 0.8rem;
      font-weight: 600;
      text-transform: capitalize;
      display: inline-block;
    }

    .status-active { background: rgba(16, 185, 129, 0.2); color: #10b981; }
    .status-trial { background: rgba(245, 158, 11, 0.2); color: #f59e0b; }
    .status-inactive { background: rgba(107, 114, 128, 0.2); color: #9ca3af; }
    .status-suspended { background: rgba(239, 68, 68, 0.2); color: #ef4444; }

    .tier-basic { background: rgba(148, 163, 184, 0.2); color: #94a3b8; }
    .tier-premium { background: rgba(192, 132, 252, 0.2); color: var(--primary-purple); }
    .tier-enterprise { background: rgba(251, 191, 36, 0.2); color: #fbbf24; }

    .actions-col {
      width: 120px;
    }

    .action-buttons {
      display: flex;
      gap: 0.5rem;
    }

    .btn-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      background: rgba(255, 255, 255, 0.05);
      border-radius: 8px;
      cursor: pointer;
      transition: all 0.2s;
      color: var(--text-light);
      border: 1px solid transparent;
    }

    .btn-icon:hover {
      background: var(--primary-purple);
      transform: translateY(-2px);
    }

    .btn-icon-danger {
      color: #f87171;
      border-color: rgba(239, 68, 68, 0.2);
    }

    .btn-icon-danger:hover {
      background: #ef4444;
      color: white;
      border-color: #ef4444;
    }

    .btn-secondary {
      padding: 0.75rem 1.5rem;
      background: var(--dark-surface);
      color: var(--text-light);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      cursor: pointer;
      font-weight: 500;
      transition: all 0.2s;
    }

    .btn-secondary:hover:not(:disabled) {
      background: rgba(255, 255, 255, 0.1);
    }

    .btn-secondary:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .btn-danger {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.75rem 1.5rem;
      background: #ef4444;
      color: white;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      font-weight: 500;
      transition: all 0.2s;
    }

    .btn-danger:hover:not(:disabled) {
      background: #dc2626;
    }

    .btn-danger:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .spinner-small {
      width: 16px;
      height: 16px;
      border: 2px solid rgba(255, 255, 255, 0.3);
      border-top-color: white;
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }

    /* Modal Styles */
    .modal-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.7);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 10000;
      padding: 2rem;
      animation: fadeIn 0.2s ease;
    }

    @keyframes fadeIn {
      from {
        opacity: 0;
      }
      to {
        opacity: 1;
      }
    }

    .modal-content {
      background: var(--dark-surface);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 16px;
      max-width: 500px;
      width: 100%;
      max-height: 90vh;
      overflow-y: auto;
      animation: slideUp 0.3s ease;
    }

    @keyframes slideUp {
      from {
        opacity: 0;
        transform: translateY(30px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    .modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 1.5rem;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    }

    .modal-header h2 {
      margin: 0;
      color: var(--text-light);
      font-size: 1.5rem;
    }

    .close-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      background: transparent;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      color: var(--text-muted);
      transition: all 0.2s;
    }

    .close-btn:hover {
      background: rgba(255, 255, 255, 0.1);
      color: var(--text-light);
    }

    .modal-body {
      padding: 1.5rem;
      text-align: center;
    }

    .warning-icon {
      color: #f59e0b;
      margin-bottom: 1rem;
    }

    .modal-message {
      color: var(--text-light);
      font-size: 1.1rem;
      margin: 0 0 1.5rem 0;
    }

    .tenant-details {
      background: rgba(0, 0, 0, 0.3);
      padding: 1rem;
      border-radius: 8px;
      text-align: left;
      margin-bottom: 1.5rem;
    }

    .tenant-details p {
      margin: 0.5rem 0;
      color: var(--text-muted);
      font-size: 0.9rem;
    }

    .tenant-details strong {
      color: var(--text-light);
    }

    .warning-message {
      background: rgba(239, 68, 68, 0.1);
      border: 1px solid rgba(239, 68, 68, 0.3);
      padding: 1rem;
      border-radius: 8px;
      color: #f87171;
      font-size: 0.9rem;
      text-align: left;
    }

    .modal-footer {
      display: flex;
      gap: 1rem;
      padding: 1.5rem;
      border-top: 1px solid rgba(255, 255, 255, 0.1);
      justify-content: flex-end;
    }

    /* DNS Button Style */
    .btn-icon-dns {
      color: #60a5fa;
      border-color: rgba(96, 165, 250, 0.2);
    }

    .btn-icon-dns:hover {
      background: #3b82f6;
      color: white;
      border-color: #3b82f6;
    }

    /* DNS Modal Styles */
    .dns-modal {
      max-width: 600px;
    }

    .dns-body {
      text-align: left;
    }

    .dns-header-info {
      background: rgba(0, 0, 0, 0.3);
      padding: 1rem;
      border-radius: 8px;
      margin-bottom: 1.5rem;
    }

    .dns-header-info p {
      margin: 0.5rem 0;
      color: var(--text-light);
    }

    .dns-status {
      padding: 0.25rem 0.5rem;
      border-radius: 4px;
      font-size: 0.85rem;
      font-weight: 600;
      text-transform: capitalize;
    }

    .dns-status-pending { background: rgba(245, 158, 11, 0.2); color: #f59e0b; }
    .dns-status-verifying { background: rgba(59, 130, 246, 0.2); color: #3b82f6; }
    .dns-status-active { background: rgba(16, 185, 129, 0.2); color: #10b981; }
    .dns-status-failed { background: rgba(239, 68, 68, 0.2); color: #ef4444; }
    .dns-status-expired { background: rgba(239, 68, 68, 0.2); color: #ef4444; }

    .dns-instructions {
      margin-bottom: 1rem;
    }

    .dns-instructions h4 {
      margin: 0 0 0.5rem 0;
      color: var(--text-light);
    }

    .dns-instructions p {
      color: var(--text-muted);
      margin: 0;
      font-size: 0.9rem;
    }

    .dns-record {
      display: flex;
      gap: 1rem;
      padding: 1rem;
      background: var(--dark-bg);
      border-radius: 8px;
      margin-bottom: 0.75rem;
    }

    .record-type {
      background: rgba(59, 130, 246, 0.2);
      color: #60a5fa;
      padding: 0.25rem 0.75rem;
      border-radius: 4px;
      font-weight: 600;
      font-size: 0.8rem;
      height: fit-content;
    }

    .record-details {
      flex: 1;
    }

    .record-row {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin-bottom: 0.5rem;
      flex-wrap: wrap;
    }

    .record-row:last-child {
      margin-bottom: 0;
    }

    .record-label {
      color: var(--text-muted);
      font-size: 0.85rem;
      min-width: 60px;
    }

    .record-details code {
      background: rgba(255, 255, 255, 0.05);
      color: var(--text-light);
      padding: 0.25rem 0.5rem;
      border-radius: 4px;
      font-family: monospace;
      font-size: 0.85rem;
      word-break: break-all;
      flex: 1;
    }

    .txt-value {
      max-width: 350px;
    }

    .copy-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      background: rgba(255, 255, 255, 0.05);
      border: none;
      border-radius: 4px;
      cursor: pointer;
      color: var(--text-muted);
      transition: all 0.2s;
      flex-shrink: 0;
    }

    .copy-btn:hover {
      background: var(--primary-purple);
      color: white;
    }

    .no-records {
      padding: 1.5rem;
      background: rgba(245, 158, 11, 0.1);
      border: 1px solid rgba(245, 158, 11, 0.3);
      border-radius: 8px;
      text-align: center;
    }

    .no-records p {
      margin: 0;
      color: #f59e0b;
    }

    .dns-note {
      margin-top: 1rem;
      padding: 0.75rem;
      background: rgba(59, 130, 246, 0.1);
      border-radius: 8px;
    }

    .dns-note p {
      margin: 0;
      color: var(--text-muted);
      font-size: 0.85rem;
      font-style: italic;
    }

    /* Usage Button Style */
    .btn-icon-usage {
      color: #10b981;
      border-color: rgba(16, 185, 129, 0.2);
    }

    .btn-icon-usage:hover {
      background: #10b981;
      color: white;
      border-color: #10b981;
    }

    /* Flyout Panel Styles */
    .flyout-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.5);
      z-index: 10000;
      animation: fadeIn 0.2s ease;
    }

    .flyout-panel {
      position: fixed;
      top: 0;
      right: 0;
      width: 400px;
      max-width: 90vw;
      height: 100vh;
      background: var(--dark-surface);
      border-left: 1px solid rgba(255, 255, 255, 0.1);
      display: flex;
      flex-direction: column;
      animation: slideInRight 0.3s ease;
    }

    @keyframes slideInRight {
      from {
        transform: translateX(100%);
      }
      to {
        transform: translateX(0);
      }
    }

    .flyout-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      padding: 1.5rem;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    }

    .flyout-title h2 {
      margin: 0 0 0.25rem 0;
      color: var(--text-light);
      font-size: 1.5rem;
    }

    .flyout-title .tenant-name {
      color: var(--text-muted);
      font-size: 0.9rem;
    }

    .flyout-body {
      flex: 1;
      padding: 1.5rem;
      overflow-y: auto;
    }

    .tier-section {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 1rem;
      background: rgba(0, 0, 0, 0.2);
      border-radius: 12px;
      margin-bottom: 1.5rem;
    }

    .section-label {
      color: var(--text-muted);
      font-size: 0.9rem;
    }

    .tier-badge.large {
      padding: 0.5rem 1rem;
      font-size: 0.9rem;
    }

    .usage-metrics {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }

    .usage-metric {
      background: rgba(0, 0, 0, 0.2);
      padding: 1rem;
      border-radius: 12px;
    }

    .metric-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.75rem;
    }

    .metric-label {
      color: var(--text-light);
      font-weight: 500;
    }

    .metric-value {
      color: var(--text-muted);
      font-size: 0.9rem;
    }

    .progress-bar {
      height: 8px;
      background: rgba(255, 255, 255, 0.1);
      border-radius: 4px;
      overflow: hidden;
      margin-bottom: 0.5rem;
    }

    .progress-fill {
      height: 100%;
      background: linear-gradient(90deg, #10b981, #34d399);
      border-radius: 4px;
      transition: width 0.3s ease;
    }

    .progress-fill.warning {
      background: linear-gradient(90deg, #f59e0b, #fbbf24);
    }

    .progress-fill.critical {
      background: linear-gradient(90deg, #ef4444, #f87171);
    }

    .metric-percentage {
      color: var(--text-muted);
      font-size: 0.8rem;
    }

    .info-section {
      margin-top: 1.5rem;
      padding: 1rem;
      background: rgba(0, 0, 0, 0.2);
      border-radius: 12px;
    }

    .info-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.5rem 0;
    }

    .info-row:not(:last-child) {
      border-bottom: 1px solid rgba(255, 255, 255, 0.05);
    }

    .info-value {
      color: var(--text-light);
      font-size: 0.9rem;
    }

    .last-updated-section {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 1rem;
      background: rgba(0, 0, 0, 0.2);
      border-radius: 12px;
      margin-top: 1.5rem;
    }

    .last-updated-value {
      color: var(--text-light);
      font-size: 0.9rem;
    }

    .flyout-footer {
      padding: 1.5rem;
      border-top: 1px solid rgba(255, 255, 255, 0.1);
      display: flex;
      justify-content: flex-end;
    }
  `]
})
export class TenantListComponent implements OnInit {
  private tenantService = inject(SuperAdminTenantService);
  private domainManagementService = inject(DomainManagementService);
  private ticketService = inject(TicketService);

  // State
  tenants = signal<Tenant[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);
  searchTerm = signal('');
  statusFilter = signal<string>('all');
  showDeleteModal = signal(false);
  tenantToDelete = signal<Tenant | null>(null);
  deleting = signal(false);
  unresolvedTicketCount = signal(0);

  // DNS Modal State
  showDnsModal = signal(false);
  dnsTenant = signal<Tenant | null>(null);
  refreshingDns = signal(false);

  // Usage Flyout State
  showUsageFlyout = signal(false);
  usageTenant = signal<Tenant | null>(null);

  // Tier limits for usage calculations
  private tierLimits = {
    basic: { storageGB: 2, galleries: 5, pages: 3 },
    premium: { storageGB: 10, galleries: 25, pages: 10 },
    enterprise: { storageGB: 50, galleries: 100, pages: 50 }
  };

  // Computed
  filteredTenants = computed(() => {
    let filtered = this.tenants();

    // Filter by search term
    const search = this.searchTerm().toLowerCase();
    if (search) {
      filtered = filtered.filter(t =>
        t.businessName.toLowerCase().includes(search) ||
        t.slug.toLowerCase().includes(search) ||
        t.domain.toLowerCase().includes(search) ||
        t.ownerEmail.toLowerCase().includes(search)
      );
    }

    // Filter by status
    const status = this.statusFilter();
    if (status !== 'all') {
      filtered = filtered.filter(t => t.status === status);
    }

    return filtered;
  });

  stats = computed(() => {
    const all = this.tenants();
    return {
      total: all.length,
      active: all.filter(t => t.status === 'active').length,
      trial: all.filter(t => t.status === 'trial').length,
      inactive: all.filter(t => t.status === 'inactive').length
    };
  });

  ngOnInit() {
    this.loadTenants();
    this.loadUnresolvedTicketCount();
  }

  loadTenants() {
    this.loading.set(true);
    this.error.set(null);

    this.tenantService.getAllTenants().subscribe({
      next: (tenants) => {
        this.tenants.set(tenants);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error loading tenants:', err);
        this.error.set('Failed to load tenants. Please try again.');
        this.loading.set(false);
      }
    });
  }

  loadUnresolvedTicketCount() {
    this.ticketService.getAllTickets().subscribe({
      next: (tickets) => {
        const unresolvedCount = tickets.filter(
          t => t.status !== 'resolved' && t.status !== 'closed'
        ).length;
        this.unresolvedTicketCount.set(unresolvedCount);
      },
      error: (err) => {
        console.error('Error loading ticket count:', err);
      }
    });
  }

  onSearchChange() {
    // Search is reactive through computed signal
  }

  onFilterChange() {
    // Filter is reactive through computed signal
  }

  formatDate(date: Date | any): string {
    if (!date) return 'N/A';
    // Handle Firestore Timestamp objects
    let d: Date;
    if (date && typeof date.toDate === 'function') {
      d = date.toDate();
    } else if (date instanceof Date) {
      d = date;
    } else {
      d = new Date(date);
    }
    // Check for invalid date
    if (isNaN(d.getTime())) return 'N/A';
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  /**
   * Get storage percentage for a tenant
   */
  getStoragePercentage(tenant: Tenant): number {
    if (!tenant.usage) return 0;
    const limits = { basic: 2, premium: 10, enterprise: 50 };
    const limitGB = limits[tenant.subscriptionTier] || 2;
    const limitBytes = limitGB * 1024 * 1024 * 1024;
    return Math.min(100, (tenant.usage.storageUsedBytes / limitBytes) * 100);
  }

  /**
   * Format tenant storage usage for display
   */
  formatTenantStorage(tenant: Tenant): string {
    if (!tenant.usage) return '-';
    const bytes = tenant.usage.storageUsedBytes;
    const limits = { basic: 2, premium: 10, enterprise: 50 };
    const limitGB = limits[tenant.subscriptionTier] || 2;

    // Format bytes
    let usedStr: string;
    if (bytes === 0) {
      usedStr = '0';
    } else if (bytes < 1024 * 1024) {
      usedStr = `${(bytes / 1024).toFixed(0)} KB`;
    } else if (bytes < 1024 * 1024 * 1024) {
      usedStr = `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    } else {
      usedStr = `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
    }

    return `${usedStr} / ${limitGB} GB`;
  }

  /**
   * Generate URL to view tenant site
   * Uses the tenant's primary domain (custom domain or subdomain)
   */
  getTenantUrl(tenant: Tenant): string {
    // If tenant has a custom domain that's not a subdomain, use it
    if (tenant.domain && !tenant.domain.includes('photodeck.us')) {
      return `https://${tenant.domain}`;
    }
    // Otherwise use the subdomain
    return `https://${tenant.slug}.photodeck.us`;
  }

  /**
   * Get display text for tenant's domain configuration
   */
  getTenantDomainDisplay(tenant: Tenant): { subdomain: string; customDomain?: string } {
    const subdomain = `${tenant.slug}.photodeck.us`;
    const customDomain = tenant.domain && !tenant.domain.includes('photodeck.us')
      ? tenant.domain
      : undefined;
    return { subdomain, customDomain };
  }

  /**
   * Show delete confirmation modal
   */
  confirmDelete(tenant: Tenant) {
    this.tenantToDelete.set(tenant);
    this.showDeleteModal.set(true);
  }

  /**
   * Cancel delete operation
   */
  cancelDelete() {
    this.showDeleteModal.set(false);
    this.tenantToDelete.set(null);
    this.deleting.set(false);
  }

  /**
   * Delete the tenant
   */
  deleteTenant() {
    const tenant = this.tenantToDelete();
    if (!tenant) return;

    this.deleting.set(true);

    this.tenantService.deleteTenant(tenant.id).subscribe({
      next: () => {
        console.log('Tenant deleted successfully:', tenant.id);

        // Remove tenant from the list
        const updatedTenants = this.tenants().filter(t => t.id !== tenant.id);
        this.tenants.set(updatedTenants);

        // Close modal
        this.cancelDelete();
      },
      error: (err) => {
        console.error('Error deleting tenant:', err);
        alert('Failed to delete tenant: ' + (err.message || 'Unknown error'));
        this.deleting.set(false);
      }
    });
  }

  /**
   * Show DNS info modal
   */
  showDnsInfo(tenant: Tenant) {
    this.dnsTenant.set(tenant);
    this.showDnsModal.set(true);
  }

  /**
   * Close DNS modal
   */
  closeDnsModal() {
    this.showDnsModal.set(false);
    this.dnsTenant.set(null);
    this.refreshingDns.set(false);
  }

  /**
   * Refresh domain status from Cloudflare
   */
  refreshDomainStatus() {
    const tenant = this.dnsTenant();
    if (!tenant) return;

    this.refreshingDns.set(true);

    this.domainManagementService.verifyDomainForTenant(tenant.id).subscribe({
      next: (result) => {
        console.log('Domain status refreshed:', result);

        if (result.success) {
          // Reload tenants to get updated data
          this.loadTenants();

          // Update the current tenant in the modal
          const updatedTenant = {
            ...tenant,
            customDomainConfig: tenant.customDomainConfig ? {
              ...tenant.customDomainConfig,
              status: result.status,
              ssl: result.ssl
            } : undefined
          };
          this.dnsTenant.set(updatedTenant);
        }

        this.refreshingDns.set(false);
      },
      error: (err) => {
        console.error('Error refreshing domain status:', err);
        alert('Failed to refresh domain status: ' + (err.message || 'Unknown error'));
        this.refreshingDns.set(false);
      }
    });
  }

  /**
   * Copy text to clipboard
   */
  async copyToClipboard(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      // Could add a toast notification here
      console.log('Copied to clipboard:', text);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  }

  /**
   * Show usage flyout panel
   */
  showUsagePanel(tenant: Tenant) {
    this.usageTenant.set(tenant);
    this.showUsageFlyout.set(true);
  }

  /**
   * Close usage flyout panel
   */
  closeUsagePanel() {
    this.showUsageFlyout.set(false);
    this.usageTenant.set(null);
  }

  /**
   * Get galleries usage string for display
   */
  getGalleriesUsage(tenant: Tenant): string {
    const used = tenant.usage?.galleriesCount || 0;
    const limit = this.tierLimits[tenant.subscriptionTier]?.galleries || 5;
    return `${used} / ${limit}`;
  }

  /**
   * Get galleries percentage for progress bar
   */
  getGalleriesPercentage(tenant: Tenant): number {
    const used = tenant.usage?.galleriesCount || 0;
    const limit = this.tierLimits[tenant.subscriptionTier]?.galleries || 5;
    return Math.min(100, (used / limit) * 100);
  }

  /**
   * Get pages usage string for display
   */
  getPagesUsage(tenant: Tenant): string {
    const used = tenant.usage?.pagesCount || 0;
    const limit = this.tierLimits[tenant.subscriptionTier]?.pages || 3;
    return `${used} / ${limit}`;
  }

  /**
   * Get pages percentage for progress bar
   */
  getPagesPercentage(tenant: Tenant): number {
    const used = tenant.usage?.pagesCount || 0;
    const limit = this.tierLimits[tenant.subscriptionTier]?.pages || 3;
    return Math.min(100, (used / limit) * 100);
  }
}
