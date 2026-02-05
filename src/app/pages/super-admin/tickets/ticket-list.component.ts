import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TicketService } from '../../../services/ticket.service';
import {
  Ticket,
  TicketStatus,
  TicketPriority,
  TicketCategory,
  TICKET_STATUS_LABELS,
  TICKET_PRIORITY_LABELS,
  TICKET_CATEGORY_LABELS
} from '../../../models/ticket.model';

@Component({
  selector: 'app-ticket-list',
  imports: [CommonModule, RouterLink, FormsModule],
  template: `
    <div class="super-admin-container">
      <div class="admin-header">
        <div class="header-left">
          <a routerLink="/super-admin/tenants" class="back-link">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="19" y1="12" x2="5" y2="12"></line>
              <polyline points="12 19 5 12 12 5"></polyline>
            </svg>
            Tenants
          </a>
          <h1>Support Tickets</h1>
          <p class="admin-subtitle">Manage support tickets across all tenants</p>
        </div>
      </div>

      <!-- Stats Cards -->
      <div class="stats-grid">
        <div class="stat-card" (click)="setStatusFilter('open')">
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
        <div class="stat-card" (click)="setStatusFilter('in_progress')">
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
        <div class="stat-card" (click)="setStatusFilter('awaiting_response')">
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
        <div class="stat-card" (click)="setStatusFilter('urgent')">
          <div class="stat-icon urgent">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
              <line x1="12" y1="9" x2="12" y2="13"></line>
              <line x1="12" y1="17" x2="12.01" y2="17"></line>
            </svg>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ stats().urgent }}</div>
            <div class="stat-label">Urgent</div>
          </div>
        </div>
      </div>

      <!-- Filters -->
      <div class="filters-bar">
        <div class="search-box">
          <svg class="search-icon" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input
            type="text"
            class="search-input"
            placeholder="Search by subject, user, or tenant..."
            [(ngModel)]="searchTerm"
            (ngModelChange)="onSearchChange()"
          />
        </div>

        <div class="filter-group">
          <select class="filter-select" [(ngModel)]="statusFilter" (ngModelChange)="onFilterChange()">
            <option value="all">All Status</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="awaiting_response">Awaiting Response</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>

          <select class="filter-select" [(ngModel)]="priorityFilter" (ngModelChange)="onFilterChange()">
            <option value="all">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <select class="filter-select" [(ngModel)]="categoryFilter" (ngModelChange)="onFilterChange()">
            <option value="all">All Categories</option>
            <option value="technical">Technical</option>
            <option value="billing">Billing</option>
            <option value="feature_request">Feature Request</option>
            <option value="account">Account</option>
            <option value="general">General</option>
          </select>
        </div>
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
          <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
          </svg>
          <h3>No tickets found</h3>
          <p>{{ hasFilters() ? 'Try adjusting your filters' : 'No support tickets have been submitted yet' }}</p>
          @if (hasFilters()) {
            <button (click)="clearFilters()" class="btn-secondary">Clear Filters</button>
          }
        </div>
      }

      <!-- Tickets Table -->
      @if (!loading() && !error() && filteredTickets().length > 0) {
        <div class="table-container">
          <table class="tickets-table">
            <thead>
              <tr>
                <th>Subject</th>
                <th>Tenant</th>
                <th>User</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Category</th>
                <th>Created</th>
                <th class="actions-col">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (ticket of filteredTickets(); track ticket.id) {
                <tr [class.urgent]="ticket.priority === 'urgent'" [class.needs-response]="ticket.lastResponseBy === 'user'">
                  <td class="subject-cell">
                    <a [routerLink]="['/super-admin/tickets', ticket.id]" class="ticket-link">
                      {{ ticket.subject }}
                    </a>
                    @if (ticket.responses.length > 0) {
                      <span class="response-count">
                        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                        </svg>
                        {{ ticket.responses.length }}
                      </span>
                    }
                    @if (ticket.lastResponseBy === 'user' && ticket.status !== 'closed' && ticket.status !== 'resolved') {
                      <span class="needs-reply-badge">Needs Reply</span>
                    }
                  </td>
                  <td>
                    <div class="tenant-cell">
                      <span class="tenant-name">{{ ticket.tenantName }}</span>
                    </div>
                  </td>
                  <td>
                    <div class="user-cell">
                      <span class="user-name">{{ ticket.userName }}</span>
                      <small>{{ ticket.userEmail }}</small>
                    </div>
                  </td>
                  <td>
                    <select
                      class="status-select"
                      [class]="'status-' + ticket.status"
                      [value]="ticket.status"
                      (change)="updateStatus(ticket.id, $event)"
                    >
                      <option value="open">Open</option>
                      <option value="in_progress">In Progress</option>
                      <option value="awaiting_response">Awaiting Response</option>
                      <option value="resolved">Resolved</option>
                      <option value="closed">Closed</option>
                    </select>
                  </td>
                  <td>
                    <select
                      class="priority-select"
                      [class]="'priority-' + ticket.priority"
                      [value]="ticket.priority"
                      (change)="updatePriority(ticket.id, $event)"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </td>
                  <td>
                    <span class="category-badge">{{ getCategoryLabel(ticket.category) }}</span>
                  </td>
                  <td>
                    <span class="date">{{ formatDate(ticket.createdAt) }}</span>
                  </td>
                  <td class="actions-cell">
                    <a [routerLink]="['/super-admin/tickets', ticket.id]" class="btn-icon" title="View Ticket">
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                        <circle cx="12" cy="12" r="3"></circle>
                      </svg>
                    </a>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
  styleUrls: ['./ticket-list.component.scss']
})
export class TicketListComponent implements OnInit {
  private ticketService = inject(TicketService);

  tickets = signal<Ticket[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);

  searchTerm = '';
  statusFilter = 'all';
  priorityFilter = 'all';
  categoryFilter = 'all';

  filteredTickets = computed(() => {
    let filtered = this.tickets();

    // Search
    const search = this.searchTerm.toLowerCase();
    if (search) {
      filtered = filtered.filter(t =>
        t.subject.toLowerCase().includes(search) ||
        t.userName.toLowerCase().includes(search) ||
        t.userEmail.toLowerCase().includes(search) ||
        t.tenantName.toLowerCase().includes(search)
      );
    }

    // Status filter
    if (this.statusFilter !== 'all') {
      filtered = filtered.filter(t => t.status === this.statusFilter);
    }

    // Priority filter
    if (this.priorityFilter !== 'all') {
      if (this.priorityFilter === 'urgent') {
        filtered = filtered.filter(t => t.priority === 'urgent');
      } else {
        filtered = filtered.filter(t => t.priority === this.priorityFilter);
      }
    }

    // Category filter
    if (this.categoryFilter !== 'all') {
      filtered = filtered.filter(t => t.category === this.categoryFilter);
    }

    return filtered;
  });

  stats = computed(() => {
    const all = this.tickets();
    return {
      open: all.filter(t => t.status === 'open').length,
      inProgress: all.filter(t => t.status === 'in_progress').length,
      awaiting: all.filter(t => t.status === 'awaiting_response').length,
      urgent: all.filter(t => t.priority === 'urgent' && t.status !== 'closed' && t.status !== 'resolved').length
    };
  });

  ngOnInit() {
    this.loadTickets();
  }

  loadTickets() {
    this.loading.set(true);
    this.error.set(null);

    this.ticketService.getAllTickets().subscribe({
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

  setStatusFilter(status: string) {
    this.statusFilter = status;
  }

  onSearchChange() {
    // Reactive through computed
  }

  onFilterChange() {
    // Reactive through computed
  }

  hasFilters(): boolean {
    return this.searchTerm !== '' ||
           this.statusFilter !== 'all' ||
           this.priorityFilter !== 'all' ||
           this.categoryFilter !== 'all';
  }

  clearFilters() {
    this.searchTerm = '';
    this.statusFilter = 'all';
    this.priorityFilter = 'all';
    this.categoryFilter = 'all';
  }

  async updateStatus(ticketId: string, event: Event) {
    const select = event.target as HTMLSelectElement;
    const newStatus = select.value as TicketStatus;

    try {
      await this.ticketService.updateStatus(ticketId, newStatus);
      // Update local state
      this.tickets.update(tickets =>
        tickets.map(t => t.id === ticketId ? { ...t, status: newStatus } : t)
      );
    } catch (err: any) {
      console.error('Error updating status:', err);
      alert('Failed to update status');
      this.loadTickets(); // Reload to reset
    }
  }

  async updatePriority(ticketId: string, event: Event) {
    const select = event.target as HTMLSelectElement;
    const newPriority = select.value as TicketPriority;

    try {
      await this.ticketService.updatePriority(ticketId, newPriority);
      // Update local state
      this.tickets.update(tickets =>
        tickets.map(t => t.id === ticketId ? { ...t, priority: newPriority } : t)
      );
    } catch (err: any) {
      console.error('Error updating priority:', err);
      alert('Failed to update priority');
      this.loadTickets(); // Reload to reset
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
      day: 'numeric'
    });
  }
}
