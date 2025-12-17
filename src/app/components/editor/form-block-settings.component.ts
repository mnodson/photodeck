import { Component, input, output, effect, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ContentBlock, FormBlockConfig, FormField } from '../../models/page-layout.model';

@Component({
  selector: 'app-form-block-settings',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="block-settings-form">
      <h4>Form Settings</h4>

      <div class="setting-group">
        <label>Form Title (Optional)</label>
        <input
          type="text"
          class="setting-input"
          [(ngModel)]="config.title"
          (ngModelChange)="emitChanges()"
          placeholder="Contact Us">
      </div>

      <div class="setting-group">
        <label>Description (Optional)</label>
        <textarea
          class="setting-textarea"
          [(ngModel)]="config.description"
          (ngModelChange)="emitChanges()"
          placeholder="Fill out the form below..."
          rows="2"></textarea>
      </div>

      <div class="setting-group">
        <label>Form Fields</label>
        <div class="fields-list">
          @for (field of getSortedFields(); track field.id; let i = $index) {
            <div class="field-item">
              <div class="field-header">
                <span class="field-number">{{ i + 1 }}</span>
                <span class="field-summary">{{ field.label || 'New Field' }} ({{ field.type }})</span>
                <button
                  type="button"
                  class="btn-icon btn-danger"
                  (click)="removeField(i)"
                  title="Remove field">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                  </svg>
                </button>
              </div>

              <div class="field-controls">
                <div class="field-row">
                  <div class="field-col">
                    <label class="small-label">Field Type</label>
                    <select
                      class="field-select"
                      [(ngModel)]="field.type"
                      (ngModelChange)="onFieldTypeChange(field); emitChanges()">
                      <option value="text">Text</option>
                      <option value="email">Email</option>
                      <option value="tel">Phone</option>
                      <option value="textarea">Textarea</option>
                      <option value="select">Dropdown</option>
                      <option value="checkbox">Checkbox Group</option>
                      <option value="radio">Radio Group</option>
                    </select>
                  </div>

                  <div class="field-col">
                    <label class="small-label">
                      <input
                        type="checkbox"
                        [(ngModel)]="field.required"
                        (ngModelChange)="emitChanges()">
                      Required
                    </label>
                  </div>
                </div>

                <div class="field-input-wrapper">
                  <input
                    type="text"
                    class="field-input"
                    [(ngModel)]="field.label"
                    (ngModelChange)="emitChanges()"
                    placeholder="Field Label">
                </div>

                <div class="field-input-wrapper">
                  <input
                    type="text"
                    class="field-input"
                    [(ngModel)]="field.placeholder"
                    (ngModelChange)="emitChanges()"
                    placeholder="Placeholder (optional)">
                </div>

                @if (field.type === 'select' || field.type === 'checkbox' || field.type === 'radio') {
                  <div class="options-section">
                    <label class="small-label">Options (one per line)</label>
                    <textarea
                      class="options-textarea"
                      [value]="getOptionsText(field)"
                      (blur)="updateFieldOptions(field, $event)"
                      placeholder="Option 1&#10;Option 2&#10;Option 3"
                      rows="3"></textarea>
                  </div>
                }
              </div>
            </div>
          }
        </div>
        <button
          type="button"
          class="btn-secondary btn-small"
          (click)="addField()">
          + Add Field
        </button>
      </div>

      <div class="setting-group">
        <label>Submit Button Text</label>
        <input
          type="text"
          class="setting-input"
          [(ngModel)]="config.submitButtonText"
          (ngModelChange)="emitChanges()"
          placeholder="Send Message">
      </div>

      <div class="setting-group">
        <label>Success Message</label>
        <input
          type="text"
          class="setting-input"
          [(ngModel)]="config.successMessage"
          (ngModelChange)="emitChanges()"
          placeholder="Thank you! We'll get back to you soon.">
      </div>

      <div class="setting-group">
        <label>Error Message (Optional)</label>
        <input
          type="text"
          class="setting-input"
          [(ngModel)]="config.errorMessage"
          (ngModelChange)="emitChanges()"
          placeholder="Something went wrong...">
      </div>

      <div class="setting-group">
        <label>Form Action</label>
        <select
          class="setting-select"
          [(ngModel)]="config.actionType"
          (ngModelChange)="emitChanges()">
          <option value="email">Send to Email</option>
          <option value="webhook">Send to Webhook</option>
        </select>
      </div>

      @if (config.actionType === 'email') {
        <div class="setting-group">
          <label>Recipient Email</label>
          <input
            type="email"
            class="setting-input"
            [(ngModel)]="config.actionTarget"
            (ngModelChange)="emitChanges()"
            placeholder="contact@example.com">
        </div>
      } @else {
        <div class="setting-group">
          <label>Webhook URL</label>
          <input
            type="url"
            class="setting-input"
            [(ngModel)]="config.actionTarget"
            (ngModelChange)="emitChanges()"
            placeholder="https://...">
        </div>
      }
    </div>
  `,
  styles: [`
    .block-settings-form {
      padding: 0;
    }

    h4 {
      color: var(--primary-purple);
      font-size: 1rem;
      font-weight: 500;
      margin: 0 0 1.5rem 0;
    }

    .setting-group {
      margin-bottom: 1.5rem;

      label {
        display: block;
        color: var(--light-purple);
        font-size: 0.9rem;
        font-weight: 400;
        margin-bottom: 0.5rem;

        input[type="checkbox"] {
          margin-right: 0.5rem;
        }
      }

      .setting-input,
      .setting-textarea,
      .setting-select {
        width: 100%;
        padding: 0.75rem;
        background: rgba(15, 10, 25, 0.6);
        border: 1px solid rgba(192, 132, 252, 0.3);
        border-radius: 6px;
        color: var(--light-purple);
        font-size: 0.95rem;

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

      .setting-textarea {
        resize: vertical;
        font-family: inherit;
        line-height: 1.5;
      }
    }

    .fields-list {
      display: flex;
      flex-direction: column;
      gap: 1rem;
      margin-bottom: 0.75rem;
    }

    .field-item {
      background: rgba(15, 10, 25, 0.4);
      border: 1px solid rgba(192, 132, 252, 0.15);
      border-radius: 8px;
      overflow: hidden;
    }

    .field-header {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.75rem;
      background: rgba(192, 132, 252, 0.05);
      border-bottom: 1px solid rgba(192, 132, 252, 0.1);

      .field-number {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        background: var(--primary-purple);
        color: white;
        border-radius: 50%;
        font-size: 0.75rem;
        font-weight: 600;
      }

      .field-summary {
        flex: 1;
        color: var(--light-purple);
        font-size: 0.9rem;
        font-weight: 500;
      }
    }

    .field-controls {
      padding: 0.75rem;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .field-row {
      display: grid;
      grid-template-columns: 2fr 1fr;
      gap: 0.75rem;
    }

    .field-col {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .small-label {
      color: var(--text-muted);
      font-size: 0.8rem;
      font-weight: 500;
      display: flex;
      align-items: center;
      gap: 0.5rem;

      input[type="checkbox"] {
        cursor: pointer;
      }
    }

    .field-select,
    .field-input {
      width: 100%;
      padding: 0.5rem;
      background: rgba(15, 10, 25, 0.6);
      border: 1px solid rgba(192, 132, 252, 0.3);
      border-radius: 6px;
      color: var(--light-purple);
      font-size: 0.9rem;

      &:focus {
        outline: none;
        border-color: var(--primary-purple);
      }

      &::placeholder {
        color: var(--text-muted);
        opacity: 0.5;
      }
    }

    .field-input-wrapper {
      width: 100%;
    }

    .options-section {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .options-textarea {
      width: 100%;
      padding: 0.5rem;
      background: rgba(15, 10, 25, 0.6);
      border: 1px solid rgba(192, 132, 252, 0.3);
      border-radius: 6px;
      color: var(--light-purple);
      font-size: 0.9rem;
      font-family: monospace;
      line-height: 1.5;
      resize: vertical;

      &:focus {
        outline: none;
        border-color: var(--primary-purple);
      }

      &::placeholder {
        color: var(--text-muted);
        opacity: 0.5;
      }
    }

    .btn-secondary {
      width: 100%;
      padding: 0.5rem 1rem;
      background: transparent;
      color: var(--light-purple);
      border: 1px solid rgba(192, 132, 252, 0.4);
      border-radius: 6px;
      cursor: pointer;
      font-size: 0.9rem;
      transition: all 0.3s;

      &:hover {
        background: rgba(192, 132, 252, 0.1);
        border-color: var(--primary-purple);
      }

      &.btn-small {
        padding: 0.5rem 0.75rem;
        font-size: 0.85rem;
      }
    }

    .btn-icon {
      padding: 0.5rem;
      background: transparent;
      border: none;
      color: var(--text-muted);
      cursor: pointer;
      border-radius: 4px;
      transition: all 0.3s;

      &:hover {
        background: rgba(192, 132, 252, 0.1);
        color: var(--light-purple);
      }

      &.btn-danger:hover {
        background: rgba(239, 68, 68, 0.1);
        color: #ef4444;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class FormBlockSettingsComponent {
  block = input.required<ContentBlock>();
  blockChange = output<ContentBlock>();

  config!: FormBlockConfig;

  constructor() {
    effect(() => {
      const block = this.block();
      this.config = { ...block.config } as FormBlockConfig;
      // Ensure fields is an array
      if (!this.config.fields) {
        this.config.fields = [];
      }
    });
  }

  getSortedFields(): FormField[] {
    return [...this.config.fields].sort((a, b) => a.order - b.order);
  }

  addField() {
    const newField: FormField = {
      id: crypto.randomUUID(),
      type: 'text',
      label: 'New Field',
      placeholder: '',
      required: false,
      order: this.config.fields.length
    };
    this.config.fields.push(newField);
    this.emitChanges();
  }

  removeField(index: number) {
    const sortedFields = this.getSortedFields();
    const fieldToRemove = sortedFields[index];
    const originalIndex = this.config.fields.findIndex(f => f.id === fieldToRemove.id);
    if (originalIndex !== -1) {
      this.config.fields.splice(originalIndex, 1);
      // Reorder remaining fields
      this.config.fields.forEach((f, i) => f.order = i);
      this.emitChanges();
    }
  }

  onFieldTypeChange(field: FormField) {
    // Clear options if switching away from select/checkbox/radio
    if (!['select', 'checkbox', 'radio'].includes(field.type)) {
      delete field.options;
    } else if (!field.options) {
      // Initialize options array if switching to select/checkbox/radio
      field.options = ['Option 1', 'Option 2'];
    }
  }

  getOptionsText(field: FormField): string {
    return field.options?.join('\n') || '';
  }

  updateFieldOptions(field: FormField, event: any) {
    const text = event.target.value;
    field.options = text
      .split('\n')
      .map((line: string) => line.trim())
      .filter((line: string) => line.length > 0);
    this.emitChanges();
  }

  emitChanges() {
    const updatedBlock: ContentBlock = {
      ...this.block(),
      config: this.config,
      updatedAt: new Date()
    };
    this.blockChange.emit(updatedBlock);
  }
}
