import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TicketService } from '../../services/ticket.service';
import { AdminSubnavComponent } from '../../components/admin-subnav.component';
import {
  Ticket,
  TicketStatus,
  TICKET_STATUS_LABELS,
  TICKET_PRIORITY_LABELS,
  TICKET_CATEGORY_LABELS
} from '../../models/ticket.model';

@Component({
  selector: 'app-support-dashboard',
  imports: [CommonModule, RouterLink, AdminSubnavComponent],
  template: `
    <app-admin-subnav></app-admin-subnav>

    <div class="support-container">
      <div class="support-header">
        <div class="header-content">
          <h1>Support Center</h1>
          <p class="subtitle">View and manage your support tickets</p>
        </div>
        <a routerLink="/support/create" class="btn-primary">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
          New Ticket
        </a>
      </div>

      <!-- Stats -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon open">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ stats().open }}</div>
            <div class="stat-label">Open</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon in-progress">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ stats().inProgress }}</div>
            <div class="stat-label">In Progress</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon awaiting">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
            </svg>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ stats().awaiting }}</div>
            <div class="stat-label">Awaiting Response</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon resolved">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
              <polyline points="22 4 12 14.01 9 11.01"></polyline>
            </svg>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ stats().resolved }}</div>
            <div class="stat-label">Resolved</div>
          </div>
        </div>
      </div>

      <!-- Filter Tabs -->
      <div class="filter-tabs">
        <button
          class="filter-tab"
          [class.active]="statusFilter() === 'all'"
          (click)="statusFilter.set('all')">
          All ({{ tickets().length }})
        </button>
        <button
          class="filter-tab"
          [class.active]="statusFilter() === 'open'"
          (click)="statusFilter.set('open')">
          Open
        </button>
        <button
          class="filter-tab"
          [class.active]="statusFilter() === 'in_progress'"
          (click)="statusFilter.set('in_progress')">
          In Progress
        </button>
        <button
          class="filter-tab"
          [class.active]="statusFilter() === 'awaiting_response'"
          (click)="statusFilter.set('awaiting_response')">
          Awaiting Response
        </button>
        <button
          class="filter-tab"
          [class.active]="statusFilter() === 'resolved'"
          (click)="statusFilter.set('resolved')">
          Resolved
        </button>
      </div>

      <!-- Loading State -->
      @if (loading()) {
        <div class="loading-state">
          <div class="spinner"></div>
          <p>Loading tickets...</p>
        </div>
      }

      <!-- Error State -->
      @if (error()) {
        <div class="error-state">
          <p>{{ error() }}</p>
          <button (click)="loadTickets()" class="btn-secondary">Retry</button>
        </div>
      }

      <!-- Empty State -->
      @if (!loading() && !error() && filteredTickets().length === 0) {
        <div class="empty-state">
          <div class="empty-icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
            </svg>
          </div>
          <h3>No tickets found</h3>
          @if (statusFilter() === 'all') {
            <p>You haven't created any support tickets yet.</p>
            <a routerLink="/support/create" class="btn-primary">Create Your First Ticket</a>
          } @else {
            <p>No tickets with status "{{ getStatusLabel(statusFilter()) }}"</p>
            <button (click)="statusFilter.set('all')" class="btn-secondary">View All Tickets</button>
          }
        </div>
      }

      <!-- Tickets List -->
      @if (!loading() && !error() && filteredTickets().length > 0) {
        <div class="tickets-list">
          @for (ticket of filteredTickets(); track ticket.id) {
            <a [routerLink]="['/support', ticket.id]" class="ticket-card">
              <div class="ticket-header">
                <span class="status-badge" [class]="'status-' + ticket.status">
                  {{ getStatusLabel(ticket.status) }}
                </span>
                <span class="priority-badge" [class]="'priority-' + ticket.priority">
                  {{ getPriorityLabel(ticket.priority) }}
                </span>
              </div>
              <h3 class="ticket-subject">{{ ticket.subject }}</h3>
              <p class="ticket-description">{{ truncateDescription(ticket.description) }}</p>
              <div class="ticket-footer">
                <div class="ticket-meta">
                  <span class="category">{{ getCategoryLabel(ticket.category) }}</span>
                  <span class="separator">-</span>
                  <span class="date">{{ formatDate(ticket.createdAt) }}</span>
                </div>
                <div class="ticket-responses">
                  @if (ticket.responses.length > 0) {
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                    </svg>
                    <span>{{ ticket.responses.length }} response{{ ticket.responses.length === 1 ? '' : 's' }}</span>
                  }
                </div>
              </div>
              @if (ticket.lastResponseBy === 'admin' && ticket.status === 'awaiting_response') {
                <div class="new-response-indicator">
                  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                    <circle cx="12" cy="12" r="10"></circle>
                  </svg>
                  New response from support
                </div>
              }
            </a>
          }
        </div>
      }
    </div>
  `,
  styleUrls: ['./support-dashboard.component.scss']
})
export class SupportDashboardComponent implements OnInit {
  private ticketService = inject(TicketService);

  tickets = signal<Ticket[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);
  statusFilter = signal<TicketStatus | 'all'>('all');

  filteredTickets = computed(() => {
    const filter = this.statusFilter();
    if (filter === 'all') {
      return this.tickets();
    }
    return this.tickets().filter(t => t.status === filter);
  });

  stats = computed(() => {
    const all = this.tickets();
    return {
      open: all.filter(t => t.status === 'open').length,
      inProgress: all.filter(t => t.status === 'in_progress').length,
      awaiting: all.filter(t => t.status === 'awaiting_response').length,
      resolved: all.filter(t => t.status === 'resolved' || t.status === 'closed').length
    };
  });

  ngOnInit() {
    this.loadTickets();
  }

  loadTickets() {
    this.loading.set(true);
    this.error.set(null);

    this.ticketService.getUserTickets().subscribe({
      next: (tickets) => {
        this.tickets.set(tickets);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error loading tickets:', err);
        this.error.set('Failed to load tickets. Please try again.');
        this.loading.set(false);
      }
    });
  }

  getStatusLabel(status: TicketStatus | 'all'): string {
    if (status === 'all') return 'All';
    return TICKET_STATUS_LABELS[status];
  }

  getPriorityLabel(priority: string): string {
    return TICKET_PRIORITY_LABELS[priority as keyof typeof TICKET_PRIORITY_LABELS] || priority;
  }

  getCategoryLabel(category: string): string {
    return TICKET_CATEGORY_LABELS[category as keyof typeof TICKET_CATEGORY_LABELS] || category;
  }

  truncateDescription(description: string): string {
    if (description.length <= 150) return description;
    return description.substring(0, 150) + '...';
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
}
