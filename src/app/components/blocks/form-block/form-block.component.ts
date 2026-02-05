import { Component, input, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ContentBlock, FormBlockConfig, FormField } from '../../../models/page-layout.model';

@Component({
  selector: 'app-form-block',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="form-block">
      <div class="form-container">
        @if (config().title) {
          <h2 class="form-title">{{ config().title }}</h2>
        }

        @if (config().description) {
          <p class="form-description">{{ config().description }}</p>
        }

        @if (submitted()) {
          <div class="form-message success">
            {{ config().successMessage }}
          </div>
        } @else if (error()) {
          <div class="form-message error">
            {{ config().errorMessage || 'Something went wrong. Please try again.' }}
          </div>
        } @else {
          <form class="contact-form" (ngSubmit)="onSubmit()" #contactForm="ngForm">
            @for (field of getSortedFields(); track field.id) {
              <div class="form-field">
                <label [for]="field.id" class="field-label">
                  {{ field.label }}
                  @if (field.required) {
                    <span class="required">*</span>
                  }
                </label>

                @switch (field.type) {
                  @case ('textarea') {
                    <textarea
                      [id]="field.id"
                      [name]="field.id"
                      class="field-input"
                      [placeholder]="field.placeholder || ''"
                      [required]="field.required"
                      [(ngModel)]="formData[field.id]"
                      rows="5"></textarea>
                  }
                  @case ('select') {
                    <select
                      [id]="field.id"
                      [name]="field.id"
                      class="field-input"
                      [required]="field.required"
                      [(ngModel)]="formData[field.id]">
                      <option value="">Select an option</option>
                      @for (option of field.options; track option) {
                        <option [value]="option">{{ option }}</option>
                      }
                    </select>
                  }
                  @case ('checkbox') {
                    <div class="checkbox-group">
                      @for (option of field.options; track option) {
                        <label class="checkbox-label">
                          <input
                            type="checkbox"
                            [name]="field.id + '-' + option"
                            [value]="option"
                            (change)="onCheckboxChange(field.id, option, $event)">
                          {{ option }}
                        </label>
                      }
                    </div>
                  }
                  @case ('radio') {
                    <div class="radio-group">
                      @for (option of field.options; track option) {
                        <label class="radio-label">
                          <input
                            type="radio"
                            [name]="field.id"
                            [value]="option"
                            [(ngModel)]="formData[field.id]"
                            [required]="field.required">
                          {{ option }}
                        </label>
                      }
                    </div>
                  }
                  @default {
                    <input
                      [id]="field.id"
                      [name]="field.id"
                      [type]="field.type"
                      class="field-input"
                      [placeholder]="field.placeholder || ''"
                      [required]="field.required"
                      [(ngModel)]="formData[field.id]">
                  }
                }
              </div>
            }

            <button
              type="submit"
              class="submit-button"
              [disabled]="!contactForm.valid || submitting()">
              @if (submitting()) {
                <span class="spinner"></span>
                Sending...
              } @else {
                {{ config().submitButtonText }}
              }
            </button>
          </form>
        }
      </div>
    </div>
  `,
  styles: [`
    .form-block {
      width: 100%;
      padding: 3rem 2rem;
    }

    .form-container {
      max-width: 600px;
      margin: 0 auto;
    }

    .form-title {
      font-size: 2rem;
      font-weight: 600;
      color: var(--page-heading-color, var(--light-purple));
      margin: 0 0 1rem 0;
      text-align: center;
    }

    .form-description {
      color: var(--page-text-color, var(--text-muted));
      font-size: 1rem;
      line-height: 1.6;
      margin: 0 0 2rem 0;
      text-align: center;
    }

    .contact-form {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }

    .form-field {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .field-label {
      color: var(--page-heading-color, var(--light-purple));
      font-size: 0.95rem;
      font-weight: 500;

      .required {
        color: var(--error-color, #ef4444);
        margin-left: 0.25rem;
      }
    }

    .field-input {
      width: 100%;
      padding: 0.875rem;
      background: color-mix(in srgb, var(--page-bg-color, #0f0a19) 60%, transparent);
      border: 1px solid color-mix(in srgb, var(--primary-color, #c084fc) 30%, transparent);
      border-radius: var(--page-border-radius, 8px);
      color: var(--page-heading-color, var(--light-purple));
      font-size: 1rem;
      font-family: inherit;
      transition: all 0.3s;

      &:focus {
        outline: none;
        border-color: var(--primary-color, var(--primary-purple));
        background: color-mix(in srgb, var(--page-bg-color, #0f0a19) 80%, transparent);
        box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary-color, #c084fc) 10%, transparent);
      }

      &::placeholder {
        color: var(--page-text-color, var(--text-muted));
        opacity: 0.6;
      }

      &:invalid {
        border-color: color-mix(in srgb, var(--error-color, #ef4444) 40%, transparent);
      }
    }

    textarea.field-input {
      resize: vertical;
      min-height: 120px;
      line-height: 1.5;
    }

    select.field-input {
      cursor: pointer;
    }

    .checkbox-group,
    .radio-group {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      padding: 0.5rem 0;
    }

    .checkbox-label,
    .radio-label {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      color: var(--page-heading-color, var(--light-purple));
      font-size: 0.95rem;
      cursor: pointer;

      input[type="checkbox"],
      input[type="radio"] {
        cursor: pointer;
        width: 18px;
        height: 18px;
      }
    }

    .submit-button {
      padding: 1rem 2rem;
      background: linear-gradient(135deg, var(--primary-color, #c084fc), var(--accent-color, #8b5cf6));
      border: none;
      border-radius: var(--page-border-radius, 8px);
      color: white;
      font-size: 1rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;

      &:hover:not(:disabled) {
        transform: translateY(-2px);
        box-shadow: 0 6px 20px color-mix(in srgb, var(--primary-color, #c084fc) 40%, transparent);
      }

      &:disabled {
        opacity: 0.6;
        cursor: not-allowed;
        transform: none;
      }

      .spinner {
        width: 16px;
        height: 16px;
        border: 2px solid rgba(255, 255, 255, 0.3);
        border-top-color: white;
        border-radius: 50%;
        animation: spin 0.6s linear infinite;
      }
    }

    .form-message {
      padding: 1.5rem;
      border-radius: var(--page-border-radius, 8px);
      text-align: center;
      font-size: 1rem;
      font-weight: 500;

      &.success {
        background: color-mix(in srgb, var(--success-color, #10b981) 10%, transparent);
        border: 1px solid color-mix(in srgb, var(--success-color, #10b981) 30%, transparent);
        color: var(--success-color, #10b981);
      }

      &.error {
        background: color-mix(in srgb, var(--error-color, #ef4444) 10%, transparent);
        border: 1px solid color-mix(in srgb, var(--error-color, #ef4444) 30%, transparent);
        color: var(--error-color, #ef4444);
      }
    }

    @keyframes spin {
      to {
        transform: rotate(360deg);
      }
    }

    @media (max-width: 768px) {
      .form-block {
        padding: 2rem 1rem;
      }

      .form-title {
        font-size: 1.5rem;
      }

      .form-description {
        font-size: 0.95rem;
      }

      .field-input {
        font-size: 0.95rem;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class FormBlockComponent {
  block = input.required<ContentBlock>();

  config = () => this.block().config as FormBlockConfig;

  formData: { [key: string]: any } = {};
  submitting = signal(false);
  submitted = signal(false);
  error = signal(false);

  getSortedFields(): FormField[] {
    return [...this.config().fields].sort((a, b) => a.order - b.order);
  }

  onCheckboxChange(fieldId: string, option: string, event: any) {
    if (!this.formData[fieldId]) {
      this.formData[fieldId] = [];
    }
    if (event.target.checked) {
      this.formData[fieldId].push(option);
    } else {
      const index = this.formData[fieldId].indexOf(option);
      if (index > -1) {
        this.formData[fieldId].splice(index, 1);
      }
    }
  }

  async onSubmit() {
    this.submitting.set(true);
    this.error.set(false);

    try {
      // Simulate form submission
      await new Promise(resolve => setTimeout(resolve, 1500));

      // In a real implementation, you would send the data to your backend
      console.log('Form submitted:', this.formData);
      console.log('Action type:', this.config().actionType);
      console.log('Action target:', this.config().actionTarget);

      this.submitted.set(true);
    } catch (err) {
      console.error('Form submission error:', err);
      this.error.set(true);
    } finally {
      this.submitting.set(false);
    }
  }
}
