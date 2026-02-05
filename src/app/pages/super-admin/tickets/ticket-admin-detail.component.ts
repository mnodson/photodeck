import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { TicketService } from '../../../services/ticket.service';
import {
  Ticket,
  TicketResponse,
  TicketAuditEntry,
  TicketStatus,
  TicketPriority,
  TICKET_STATUS_LABELS,
  TICKET_PRIORITY_LABELS,
  TICKET_CATEGORY_LABELS
} from '../../../models/ticket.model';

interface TimelineItem {
  type: 'response' | 'audit';
  timestamp: Date;
  response?: TicketResponse;
  audit?: TicketAuditEntry;
}

@Component({
  selector: 'app-ticket-admin-detail',
  imports: [CommonModule, RouterLink, ReactiveFormsModule, FormsModule],
  template: `
    <div class="admin-detail-container">
      <!-- Loading State -->
      @if (loading()) {
        <div class="loading-state">
          <div class="spinner"></div>
          <p>Loading ticket...</p>
        </div>
      }

      <!-- Error State -->
      @if (error()) {
        <div class="error-state">
          <p>{{ error() }}</p>
          <a routerLink="/super-admin/tickets" class="btn-secondary">Back to Tickets</a>
        </div>
      }

      <!-- Ticket Content -->
      @if (!loading() && !error() && ticket()) {
        <div class="page-header">
          <a routerLink="/super-admin/tickets" class="back-link">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="19" y1="12" x2="5" y2="12"></line>
              <polyline points="12 19 5 12 12 5"></polyline>
            </svg>
            Back to Tickets
          </a>
        </div>

        <div class="ticket-layout">
          <!-- Main Content -->
          <div class="ticket-main">
            <div class="ticket-header-card">
              <div class="header-top">
                <h1 class="ticket-subject">{{ ticket()!.subject }}</h1>
                <span class="ticket-id">ID: {{ ticket()!.id.substring(0, 8) }}...</span>
              </div>
              <div class="ticket-meta-row">
                <span class="meta-item">
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                    <circle cx="12" cy="7" r="4"></circle>
                  </svg>
                  {{ ticket()!.userName }} ({{ ticket()!.userEmail }})
                </span>
                <span class="meta-item">
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                  </svg>
                  {{ ticket()!.tenantName }}
                </span>
                <span class="meta-item">
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                    <line x1="16" y1="2" x2="16" y2="6"></line>
                    <line x1="8" y1="2" x2="8" y2="6"></line>
                    <line x1="3" y1="10" x2="21" y2="10"></line>
                  </svg>
                  {{ formatDateTime(ticket()!.createdAt) }}
                </span>
              </div>
            </div>

            <!-- Original Description -->
            <div class="message-card original">
              <div class="message-header">
                <div class="author-info">
                  <div class="author-avatar user">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                      <circle cx="12" cy="7" r="4"></circle>
                    </svg>
                  </div>
                  <div class="author-details">
                    <span class="author-name">{{ ticket()!.userName }}</span>
                    <span class="message-date">{{ formatDateTime(ticket()!.createdAt) }}</span>
                  </div>
                </div>
                <span class="message-label">Original Request</span>
              </div>
              <div class="message-content">
                <p>{{ ticket()!.description }}</p>
              </div>
            </div>

            <!-- Conversation Timeline -->
            @if (timeline().length > 0) {
              <div class="responses-section">
                <h3 class="section-title">
                  Activity ({{ timeline().length }})
                </h3>

                @for (item of timeline(); track $index) {
                  @if (item.type === 'response' && item.response) {
                    <div class="message-card" [class.admin-response]="item.response.isAdminResponse">
                      <div class="message-header">
                        <div class="author-info">
                          <div class="author-avatar" [class.admin]="item.response.isAdminResponse">
                            @if (item.response.isAdminResponse) {
                              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M12 2L2 7l10 5 10-5-10-5z"></path>
                                <path d="M2 17l10 5 10-5"></path>
                                <path d="M2 12l10 5 10-5"></path>
                              </svg>
                            } @else {
                              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                                <circle cx="12" cy="7" r="4"></circle>
                              </svg>
                            }
                          </div>
                          <div class="author-details">
                            <span class="author-name">
                              {{ item.response.isAdminResponse ? 'Support Team' : item.response.authorName }}
                            </span>
                            <span class="message-date">{{ formatDateTime(item.response.createdAt) }}</span>
                          </div>
                        </div>
                        @if (item.response.isAdminResponse) {
                          <span class="admin-badge">Support</span>
                        } @else {
                          <span class="user-badge">Customer</span>
                        }
                      </div>
                      <div class="message-content">
                        <p>{{ item.response.message }}</p>
                      </div>
                    </div>
                  }
                  @if (item.type === 'audit' && item.audit) {
                    <div class="audit-entry" [class]="'audit-' + item.audit.action">
                      <div class="audit-icon">
                        @if (item.audit.action === 'status_change') {
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <circle cx="12" cy="12" r="10"></circle>
                            <polyline points="12 6 12 12 16 14"></polyline>
                          </svg>
                        } @else if (item.audit.action === 'priority_change') {
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                            <line x1="12" y1="9" x2="12" y2="13"></line>
                            <line x1="12" y1="17" x2="12.01" y2="17"></line>
                          </svg>
                        }
                      </div>
                      <div class="audit-content">
                        <span class="audit-text">
                          <strong>{{ item.audit.performedBy }}</strong>
                          @if (item.audit.action === 'status_change') {
                            changed status from <span class="audit-value">{{ item.audit.previousValue }}</span>
                            to <span class="audit-value">{{ item.audit.newValue }}</span>
                          } @else if (item.audit.action === 'priority_change') {
                            changed priority from <span class="audit-value">{{ item.audit.previousValue }}</span>
                            to <span class="audit-value">{{ item.audit.newValue }}</span>
                          }
                        </span>
                        <span class="audit-time">{{ formatDateTime(item.audit.createdAt) }}</span>
                      </div>
                    </div>
                  }
                }
              </div>
            }

            <!-- Admin Reply Form -->
            @if (ticket()!.status !== 'closed') {
              <div class="reply-section">
                <h3 class="section-title">
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
                  </svg>
                  Send Admin Response
                </h3>
                <form [formGroup]="replyForm" (ngSubmit)="submitReply()" class="reply-form">
                  <textarea
                    formControlName="message"
                    rows="5"
                    placeholder="Type your response to the customer..."
                    [class.error]="replyForm.get('message')?.invalid && replyForm.get('message')?.touched"
                  ></textarea>
                  @if (replyForm.get('message')?.invalid && replyForm.get('message')?.touched) {
                    <span class="error-message">Please enter a message (minimum 10 characters)</span>
                  }
                  <div class="reply-actions">
                    <div class="reply-status-update">
                      <label>
                        <input type="checkbox" [(ngModel)]="updateStatusOnReply" [ngModelOptions]="{standalone: true}" />
                        Set status to "Awaiting Response" after sending
                      </label>
                    </div>
                    <button
                      type="submit"
                      class="btn-primary"
                      [disabled]="replyForm.invalid || submitting()"
                    >
                      @if (submitting()) {
                        <div class="spinner-small"></div>
                        <span>Sending...</span>
                      } @else {
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <line x1="22" y1="2" x2="11" y2="13"></line>
                          <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                        </svg>
                        <span>Send Response</span>
                      }
                    </button>
                  </div>
                </form>
              </div>
            }
          </div>

          <!-- Sidebar -->
          <aside class="ticket-sidebar">
            <div class="sidebar-card">
              <h3>Ticket Management</h3>

              <div class="management-section">
                <label>Status</label>
                <select
                  class="management-select"
                  [class]="'status-' + ticket()!.status"
                  [(ngModel)]="currentStatus"
                  (ngModelChange)="onStatusChange($event)"
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="awaiting_response">Awaiting Response</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              </div>

              <div class="management-section">
                <label>Priority</label>
                <select
                  class="management-select"
                  [class]="'priority-' + ticket()!.priority"
                  [(ngModel)]="currentPriority"
                  (ngModelChange)="onPriorityChange($event)"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>

            <div class="sidebar-card details">
              <h3>Ticket Details</h3>
              <div class="detail-row">
                <span class="detail-label">Category</span>
                <span class="detail-value">{{ getCategoryLabel(ticket()!.category) }}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Tenant</span>
                <span class="detail-value">{{ ticket()!.tenantName }}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Customer</span>
                <span class="detail-value">{{ ticket()!.userName }}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Email</span>
                <span class="detail-value small">{{ ticket()!.userEmail }}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Created</span>
                <span class="detail-value">{{ formatDate(ticket()!.createdAt) }}</span>
              </div>
              @if (ticket()!.lastResponseAt) {
                <div class="detail-row">
                  <span class="detail-label">Last Response</span>
                  <span class="detail-value">
                    {{ formatDate(ticket()!.lastResponseAt) }}
                    <span class="response-by">({{ ticket()!.lastResponseBy }})</span>
                  </span>
                </div>
              }
              @if (ticket()!.closedAt) {
                <div class="detail-row">
                  <span class="detail-label">Closed</span>
                  <span class="detail-value">{{ formatDate(ticket()!.closedAt) }}</span>
                </div>
              }
            </div>

            @if (ticket()!.lastResponseBy === 'user' && ticket()!.status !== 'closed' && ticket()!.status !== 'resolved') {
              <div class="alert-card">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="12" y1="8" x2="12" y2="12"></line>
                  <line x1="12" y1="16" x2="12.01" y2="16"></line>
                </svg>
                <span>Customer is waiting for a response</span>
              </div>
            }
          </aside>
        </div>
      }
    </div>
  `,
  styleUrls: ['./ticket-admin-detail.component.scss']
})
export class TicketAdminDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  private ticketService = inject(TicketService);

  ticket = signal<Ticket | null>(null);
  loading = signal(true);
  error = signal<string | null>(null);
  submitting = signal(false);

  currentStatus: TicketStatus = 'open';
  currentPriority: TicketPriority = 'medium';
  updateStatusOnReply = true;

  replyForm: FormGroup = this.fb.group({
    message: ['', [Validators.required, Validators.minLength(10)]]
  });

  // Computed timeline that merges responses and audit entries chronologically
  timeline = computed<TimelineItem[]>(() => {
    const t = this.ticket();
    if (!t) return [];

    const items: TimelineItem[] = [];

    // Add responses to timeline
    for (const response of t.responses || []) {
      const timestamp = response.createdAt?.toDate ? response.createdAt.toDate() : new Date(response.createdAt as any);
      items.push({ type: 'response', timestamp, response });
    }

    // Add audit entries to timeline (skip 'created' as it's shown in ticket header)
    for (const audit of t.auditLog || []) {
      if (audit.action === 'created') continue;
      const timestamp = audit.createdAt?.toDate ? audit.createdAt.toDate() : new Date(audit.createdAt as any);
      items.push({ type: 'audit', timestamp, audit });
    }

    // Sort by timestamp ascending
    return items.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  });

  ngOnInit() {
    const ticketId = this.route.snapshot.paramMap.get('id');
    if (ticketId) {
      this.loadTicket(ticketId);
    } else {
      this.error.set('Invalid ticket ID');
      this.loading.set(false);
    }
  }

  loadTicket(ticketId: string) {
    this.loading.set(true);
    this.error.set(null);

    this.ticketService.getTicketById(ticketId).subscribe({
      next: (ticket) => {
        if (!ticket) {
          this.error.set('Ticket not found');
        } else {
          this.ticket.set(ticket);
          this.currentStatus = ticket.status;
          this.currentPriority = ticket.priority;
        }
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error loading ticket:', err);
        this.error.set('Failed to load ticket. Please try again.');
        this.loading.set(false);
      }
    });
  }

  async submitReply() {
    if (this.replyForm.invalid || !this.ticket()) {
      this.replyForm.markAllAsTouched();
      return;
    }

    this.submitting.set(true);

    try {
      await this.ticketService.addResponse(this.ticket()!.id, {
        message: this.replyForm.value.message
      });

      // Reload ticket to get updated responses
      this.loadTicket(this.ticket()!.id);
      this.replyForm.reset();
    } catch (err: any) {
      console.error('Error adding response:', err);
      alert(err.message || 'Failed to send reply. Please try again.');
    } finally {
      this.submitting.set(false);
    }
  }

  async onStatusChange(newStatus: TicketStatus) {
    if (!this.ticket()) return;

    try {
      await this.ticketService.updateStatus(this.ticket()!.id, newStatus);
      // Reload ticket to get updated audit log
      this.loadTicket(this.ticket()!.id);
    } catch (err: any) {
      console.error('Error updating status:', err);
      alert('Failed to update status');
      this.currentStatus = this.ticket()!.status; // Revert
    }
  }

  async onPriorityChange(newPriority: TicketPriority) {
    if (!this.ticket()) return;

    try {
      await this.ticketService.updatePriority(this.ticket()!.id, newPriority);
      // Reload ticket to get updated audit log
      this.loadTicket(this.ticket()!.id);
    } catch (err: any) {
      console.error('Error updating priority:', err);
      alert('Failed to update priority');
      this.currentPriority = this.ticket()!.priority; // Revert
    }
  }

  getCategoryLabel(category: string): string {
    return TICKET_CATEGORY_LABELS[category as keyof typeof TICKET_CATEGORY_LABELS] || category;
  }

  formatDate(timestamp: any): string {
    if (!timestamp) return '';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  }

  formatDateTime(timestamp: any): string {
    if (!timestamp) return '';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  }
}
