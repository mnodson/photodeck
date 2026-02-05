import { Component, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TicketService } from '../../services/ticket.service';
import { AdminSubnavComponent } from '../../components/admin-subnav.component';
import {
  TicketCategory,
  TicketPriority,
  TICKET_CATEGORY_LABELS,
  TICKET_PRIORITY_LABELS
} from '../../models/ticket.model';

@Component({
  selector: 'app-create-ticket',
  imports: [CommonModule, RouterLink, ReactiveFormsModule, AdminSubnavComponent],
  template: `
    <app-admin-subnav></app-admin-subnav>

    <div class="create-ticket-container">
      <div class="page-header">
        <a routerLink="/support" class="back-link">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="19" y1="12" x2="5" y2="12"></line>
            <polyline points="12 19 5 12 12 5"></polyline>
          </svg>
          Back to Support
        </a>
        <h1>Create Support Ticket</h1>
        <p class="subtitle">Describe your issue and we'll get back to you as soon as possible</p>
      </div>

      <form [formGroup]="ticketForm" (ngSubmit)="submitTicket()" class="ticket-form">
        <div class="form-section">
          <div class="form-group">
            <label for="subject">Subject *</label>
            <input
              type="text"
              id="subject"
              formControlName="subject"
              placeholder="Brief summary of your issue"
              [class.error]="ticketForm.get('subject')?.invalid && ticketForm.get('subject')?.touched"
            />
            @if (ticketForm.get('subject')?.invalid && ticketForm.get('subject')?.touched) {
              <span class="error-message">Subject is required</span>
            }
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="category">Category *</label>
              <select
                id="category"
                formControlName="category"
                [class.error]="ticketForm.get('category')?.invalid && ticketForm.get('category')?.touched"
              >
                <option value="">Select a category</option>
                @for (cat of categories; track cat.value) {
                  <option [value]="cat.value">{{ cat.label }}</option>
                }
              </select>
              @if (ticketForm.get('category')?.invalid && ticketForm.get('category')?.touched) {
                <span class="error-message">Category is required</span>
              }
            </div>

            <div class="form-group">
              <label for="priority">Priority *</label>
              <select
                id="priority"
                formControlName="priority"
                [class.error]="ticketForm.get('priority')?.invalid && ticketForm.get('priority')?.touched"
              >
                @for (pri of priorities; track pri.value) {
                  <option [value]="pri.value">{{ pri.label }}</option>
                }
              </select>
            </div>
          </div>

          <div class="form-group">
            <label for="description">Description *</label>
            <textarea
              id="description"
              formControlName="description"
              rows="8"
              placeholder="Please provide as much detail as possible about your issue..."
              [class.error]="ticketForm.get('description')?.invalid && ticketForm.get('description')?.touched"
            ></textarea>
            @if (ticketForm.get('description')?.invalid && ticketForm.get('description')?.touched) {
              <span class="error-message">Description is required (minimum 20 characters)</span>
            }
            <span class="char-count">{{ ticketForm.get('description')?.value?.length || 0 }} characters</span>
          </div>
        </div>

        <div class="form-actions">
          <a routerLink="/support" class="btn-secondary">Cancel</a>
          <button
            type="submit"
            class="btn-primary"
            [disabled]="ticketForm.invalid || submitting()"
          >
            @if (submitting()) {
              <div class="spinner-small"></div>
              <span>Creating...</span>
            } @else {
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="22" y1="2" x2="11" y2="13"></line>
                <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
              </svg>
              <span>Submit Ticket</span>
            }
          </button>
        </div>

        @if (error()) {
          <div class="form-error">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="15" y1="9" x2="9" y2="15"></line>
              <line x1="9" y1="9" x2="15" y2="15"></line>
            </svg>
            <span>{{ error() }}</span>
          </div>
        }
      </form>

      <div class="tips-section">
        <h3>Tips for a great support ticket</h3>
        <ul>
          <li>Be specific about the issue you're experiencing</li>
          <li>Include any error messages you've seen</li>
          <li>Describe the steps to reproduce the problem</li>
          <li>Mention when the issue started occurring</li>
        </ul>
      </div>
    </div>
  `,
  styleUrls: ['./create-ticket.component.scss']
})
export class CreateTicketComponent {
  private fb = inject(FormBuilder);
  private ticketService = inject(TicketService);
  private router = inject(Router);

  submitting = signal(false);
  error = signal<string | null>(null);

  categories: { value: TicketCategory; label: string }[] = [
    { value: 'technical', label: TICKET_CATEGORY_LABELS.technical },
    { value: 'billing', label: TICKET_CATEGORY_LABELS.billing },
    { value: 'feature_request', label: TICKET_CATEGORY_LABELS.feature_request },
    { value: 'account', label: TICKET_CATEGORY_LABELS.account },
    { value: 'general', label: TICKET_CATEGORY_LABELS.general }
  ];

  priorities: { value: TicketPriority; label: string }[] = [
    { value: 'low', label: TICKET_PRIORITY_LABELS.low },
    { value: 'medium', label: TICKET_PRIORITY_LABELS.medium },
    { value: 'high', label: TICKET_PRIORITY_LABELS.high },
    { value: 'urgent', label: TICKET_PRIORITY_LABELS.urgent }
  ];

  ticketForm: FormGroup = this.fb.group({
    subject: ['', [Validators.required, Validators.minLength(5)]],
    category: ['', Validators.required],
    priority: ['medium', Validators.required],
    description: ['', [Validators.required, Validators.minLength(20)]]
  });

  async submitTicket() {
    if (this.ticketForm.invalid) {
      this.ticketForm.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.error.set(null);

    try {
      const formValue = this.ticketForm.value;
      await this.ticketService.createTicket({
        subject: formValue.subject,
        category: formValue.category,
        priority: formValue.priority,
        description: formValue.description
      });

      this.router.navigate(['/support']);
    } catch (err: any) {
      console.error('Error creating ticket:', err);
      this.error.set(err.message || 'Failed to create ticket. Please try again.');
      this.submitting.set(false);
    }
  }
}
