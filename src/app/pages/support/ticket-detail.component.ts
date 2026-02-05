import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TicketService } from '../../services/ticket.service';
import { AuthService } from '../../services/auth.service';
import { AdminSubnavComponent } from '../../components/admin-subnav.component';
import {
  Ticket,
  TicketResponse,
  TICKET_STATUS_LABELS,
  TICKET_PRIORITY_LABELS,
  TICKET_CATEGORY_LABELS
} from '../../models/ticket.model';

@Component({
  selector: 'app-ticket-detail',
  imports: [CommonModule, RouterLink, ReactiveFormsModule, AdminSubnavComponent],
  template: `
    <app-admin-subnav></app-admin-subnav>

    <div class="ticket-detail-container">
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
          <a routerLink="/support" class="btn-secondary">Back to Support</a>
        </div>
      }

      <!-- Ticket Content -->
      @if (!loading() && !error() && ticket()) {
        <div class="page-header">
          <a routerLink="/support" class="back-link">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="19" y1="12" x2="5" y2="12"></line>
              <polyline points="12 19 5 12 12 5"></polyline>
            </svg>
            Back to Support
          </a>
        </div>

        <div class="ticket-layout">
          <!-- Main Content -->
          <div class="ticket-main">
            <div class="ticket-header-card">
              <div class="ticket-badges">
                <span class="status-badge" [class]="'status-' + ticket()!.status">
                  {{ getStatusLabel(ticket()!.status) }}
                </span>
                <span class="priority-badge" [class]="'priority-' + ticket()!.priority">
                  {{ getPriorityLabel(ticket()!.priority) }}
                </span>
                <span class="category-badge">
                  {{ getCategoryLabel(ticket()!.category) }}
                </span>
              </div>
              <h1 class="ticket-subject">{{ ticket()!.subject }}</h1>
              <div class="ticket-meta">
                <span>Created {{ formatDate(ticket()!.createdAt) }}</span>
                @if (ticket()!.updatedAt) {
                  <span class="separator">-</span>
                  <span>Updated {{ formatDate(ticket()!.updatedAt) }}</span>
                }
              </div>
            </div>

            <!-- Original Description -->
            <div class="message-card original">
              <div class="message-header">
                <div class="author-info">
                  <div class="author-avatar">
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

            <!-- Responses -->
            @if (ticket()!.responses.length > 0) {
              <div class="responses-section">
                <h3 class="section-title">
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                  </svg>
                  Responses ({{ ticket()!.responses.length }})
                </h3>

                @for (response of ticket()!.responses; track response.id) {
                  <div class="message-card" [class.admin-response]="response.isAdminResponse">
                    <div class="message-header">
                      <div class="author-info">
                        <div class="author-avatar" [class.admin]="response.isAdminResponse">
                          @if (response.isAdminResponse) {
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
                            {{ response.isAdminResponse ? 'Support Team' : response.authorName }}
                          </span>
                          <span class="message-date">{{ formatDateTime(response.createdAt) }}</span>
                        </div>
                      </div>
                      @if (response.isAdminResponse) {
                        <span class="admin-badge">Support</span>
                      }
                    </div>
                    <div class="message-content">
                      <p>{{ response.message }}</p>
                    </div>
                  </div>
                }
              </div>
            }

            <!-- Reply Form -->
            @if (ticket()!.status !== 'closed') {
              <div class="reply-section">
                <h3 class="section-title">
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
                  </svg>
                  Add a Reply
                </h3>
                <form [formGroup]="replyForm" (ngSubmit)="submitReply()" class="reply-form">
                  <textarea
                    formControlName="message"
                    rows="4"
                    placeholder="Type your response here..."
                    [class.error]="replyForm.get('message')?.invalid && replyForm.get('message')?.touched"
                  ></textarea>
                  @if (replyForm.get('message')?.invalid && replyForm.get('message')?.touched) {
                    <span class="error-message">Please enter a message (minimum 10 characters)</span>
                  }
                  <div class="reply-actions">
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
                        <span>Send Reply</span>
                      }
                    </button>
                  </div>
                </form>
              </div>
            } @else {
              <div class="closed-notice">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                </svg>
                <div>
                  <h4>This ticket is closed</h4>
                  <p>If you need further assistance, please create a new ticket.</p>
                </div>
              </div>
            }
          </div>

          <!-- Sidebar -->
          <aside class="ticket-sidebar">
            <div class="sidebar-card">
              <h3>Ticket Details</h3>
              <div class="detail-row">
                <span class="detail-label">Ticket ID</span>
                <span class="detail-value mono">{{ ticket()!.id.substring(0, 8) }}...</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Status</span>
                <span class="status-badge small" [class]="'status-' + ticket()!.status">
                  {{ getStatusLabel(ticket()!.status) }}
                </span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Priority</span>
                <span class="priority-badge small" [class]="'priority-' + ticket()!.priority">
                  {{ getPriorityLabel(ticket()!.priority) }}
                </span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Category</span>
                <span class="detail-value">{{ getCategoryLabel(ticket()!.category) }}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Created</span>
                <span class="detail-value">{{ formatDate(ticket()!.createdAt) }}</span>
              </div>
              @if (ticket()!.responses.length > 0) {
                <div class="detail-row">
                  <span class="detail-label">Last Response</span>
                  <span class="detail-value">{{ formatDate(ticket()!.lastResponseAt) }}</span>
                </div>
              }
            </div>

            @if (ticket()!.status === 'resolved') {
              <button (click)="closeTicket()" class="btn-secondary full-width" [disabled]="submitting()">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                  <polyline points="22 4 12 14.01 9 11.01"></polyline>
                </svg>
                Mark as Closed
              </button>
            }
          </aside>
        </div>
      }
    </div>
  `,
  styleUrls: ['./ticket-detail.component.scss']
})
export class TicketDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  private ticketService = inject(TicketService);
  private authService = inject(AuthService);

  ticket = signal<Ticket | null>(null);
  loading = signal(true);
  error = signal<string | null>(null);
  submitting = signal(false);

  replyForm: FormGroup = this.fb.group({
    message: ['', [Validators.required, Validators.minLength(10)]]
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

  async closeTicket() {
    if (!this.ticket()) return;

    this.submitting.set(true);

    try {
      await this.ticketService.updateStatus(this.ticket()!.id, 'closed');
      this.loadTicket(this.ticket()!.id);
    } catch (err: any) {
      console.error('Error closing ticket:', err);
      alert(err.message || 'Failed to close ticket. Please try again.');
    } finally {
      this.submitting.set(false);
    }
  }

  getStatusLabel(status: string): string {
    return TICKET_STATUS_LABELS[status as keyof typeof TICKET_STATUS_LABELS] || status;
  }

  getPriorityLabel(priority: string): string {
    return TICKET_PRIORITY_LABELS[priority as keyof typeof TICKET_PRIORITY_LABELS] || priority;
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
