import { Component, input, output, effect, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ContentBlock, ProcessStepsBlockConfig, ProcessStep } from '../../models/page-layout.model';

@Component({
  selector: 'app-process-steps-block-settings',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="block-settings-form">
      <h4>Process Steps Settings</h4>

      <div class="setting-group">
        <label>Heading (Optional)</label>
        <input
          type="text"
          class="setting-input"
          [(ngModel)]="config.heading"
          (ngModelChange)="emitChanges()"
          placeholder="Our Process">
      </div>

      <div class="setting-group">
        <label>Layout</label>
        <select
          class="setting-select"
          [(ngModel)]="config.layout"
          (ngModelChange)="emitChanges()">
          <option value="horizontal">Horizontal Grid (wraps on mobile)</option>
          <option value="vertical">Vertical List</option>
        </select>
      </div>

      <div class="setting-group">
        <label>Steps</label>
        <div class="steps-list">
          @for (step of getSortedSteps(); track step.id; let i = $index) {
            <div class="step-item">
              <div class="step-header">
                <div class="step-badge">{{ step.number }}</div>
                <button
                  type="button"
                  class="btn-icon btn-danger"
                  (click)="removeStep(i)"
                  title="Remove step">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                  </svg>
                </button>
              </div>
              <div class="step-controls">
                <input
                  type="text"
                  class="step-input"
                  [(ngModel)]="step.title"
                  (ngModelChange)="emitChanges()"
                  placeholder="Step title">
                <textarea
                  class="step-textarea"
                  [(ngModel)]="step.description"
                  (ngModelChange)="emitChanges()"
                  placeholder="Step description"
                  rows="2"></textarea>
              </div>
            </div>
          }
        </div>
        <button
          type="button"
          class="btn-secondary btn-small"
          (click)="addStep()">
          + Add Step
        </button>
      </div>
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
      }

      .setting-input,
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
    }

    .steps-list {
      display: flex;
      flex-direction: column;
      gap: 1rem;
      margin-bottom: 1rem;
    }

    .step-item {
      background: rgba(30, 20, 40, 0.4);
      border: 1px solid rgba(192, 132, 252, 0.2);
      border-radius: 8px;
      padding: 1rem;
    }

    .step-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 0.75rem;
    }

    .step-badge {
      width: 2rem;
      height: 2rem;
      border-radius: 50%;
      background: var(--primary-purple);
      color: #0f0a19;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.9rem;
      font-weight: 700;
    }

    .step-controls {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .step-input,
    .step-textarea {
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

    .step-textarea {
      resize: vertical;
      font-family: inherit;
      line-height: 1.5;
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
export class ProcessStepsBlockSettingsComponent {
  block = input.required<ContentBlock>();
  blockChange = output<ContentBlock>();

  config!: ProcessStepsBlockConfig;

  constructor() {
    effect(() => {
      const block = this.block();
      this.config = { ...block.config } as ProcessStepsBlockConfig;
      // Ensure steps is an array
      if (!this.config.steps) {
        this.config.steps = [];
      }
    });
  }

  getSortedSteps(): ProcessStep[] {
    return [...this.config.steps].sort((a, b) => a.order - b.order);
  }

  addStep() {
    const newStep: ProcessStep = {
      id: crypto.randomUUID(),
      number: this.config.steps.length + 1,
      title: `Step ${this.config.steps.length + 1}`,
      description: 'Description for this step',
      order: this.config.steps.length
    };
    this.config.steps.push(newStep);
    this.emitChanges();
  }

  removeStep(index: number) {
    const sortedSteps = this.getSortedSteps();
    const stepToRemove = sortedSteps[index];
    const originalIndex = this.config.steps.findIndex(s => s.id === stepToRemove.id);
    if (originalIndex !== -1) {
      this.config.steps.splice(originalIndex, 1);
      // Reorder remaining steps and renumber them
      this.config.steps.forEach((s, i) => {
        s.order = i;
        s.number = i + 1;
      });
      this.emitChanges();
    }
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
