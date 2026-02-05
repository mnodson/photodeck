import { Component, input, output, effect, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RowStyling } from '../../models/page-layout.model';
import { ColorPickerAlphaComponent } from './color-picker-alpha.component';

@Component({
  selector: 'app-row-styling-control',
  imports: [CommonModule, FormsModule, ColorPickerAlphaComponent],
  template: `
    <div class="row-styling-control">
      <h4>Row Background</h4>
      <p class="help-text">Full-width background for this row</p>

      <!-- Background Color -->
      <div class="styling-section">
        <app-color-picker-alpha
          [value]="localStyling.backgroundColor"
          [label]="'Background Color'"
          [defaultColor]="'transparent'"
          [helpText]="''"
          [clearable]="true"
          (valueChange)="onBackgroundColorChange($event)">
        </app-color-picker-alpha>
      </div>

      <!-- Background Image -->
      <div class="styling-section">
        <label class="section-label">Background Image</label>
        <input
          type="text"
          class="styling-input"
          [(ngModel)]="localStyling.backgroundImage"
          (ngModelChange)="emitChanges()"
          placeholder="Enter image URL">
        <small class="help-text">URL to background image</small>
      </div>

      <!-- Full Height -->
      <div class="styling-section">
        <label class="section-label">Row Height</label>

        <label class="checkbox-option">
          <input
            type="checkbox"
            [(ngModel)]="localStyling.fullHeight"
            (ngModelChange)="emitChanges()">
          <span>Full viewport height (100vh)</span>
        </label>
        <small class="help-text">Makes the row cover the entire screen height</small>

        @if (localStyling.fullHeight) {
          <div class="spacing-row" style="margin-top: 0.75rem;">
            <label>Vertical Align</label>
            <select
              class="spacing-select"
              [(ngModel)]="localStyling.verticalAlignment"
              (ngModelChange)="emitChanges()">
              <option value="top">Top</option>
              <option value="center">Center</option>
              <option value="bottom">Bottom</option>
            </select>
          </div>
        }
      </div>

      <!-- Padding -->
      <div class="styling-section">
        <label class="section-label">Row Padding</label>

        <div class="spacing-row">
          <label>Top</label>
          <select
            class="spacing-select"
            [(ngModel)]="localStyling.paddingTop"
            (ngModelChange)="emitChanges()">
            <option value="none">None</option>
            <option value="small">Small (1rem)</option>
            <option value="medium">Medium (2rem)</option>
            <option value="large">Large (4rem)</option>
          </select>
        </div>

        <div class="spacing-row">
          <label>Bottom</label>
          <select
            class="spacing-select"
            [(ngModel)]="localStyling.paddingBottom"
            (ngModelChange)="emitChanges()">
            <option value="none">None</option>
            <option value="small">Small (1rem)</option>
            <option value="medium">Medium (2rem)</option>
            <option value="large">Large (4rem)</option>
          </select>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .row-styling-control {
      padding: 0;
    }

    h4 {
      color: var(--primary-purple);
      font-size: 1rem;
      font-weight: 500;
      margin: 0 0 0.5rem 0;
    }

    .help-text {
      display: block;
      color: var(--text-muted);
      font-size: 0.75rem;
      margin-bottom: 1rem;
    }

    .styling-section {
      margin-bottom: 1.5rem;

      .section-label {
        display: block;
        color: var(--light-purple);
        font-size: 0.9rem;
        font-weight: 500;
        margin-bottom: 0.75rem;
      }
    }


    .styling-input {
      width: 100%;
      padding: 0.75rem;
      background: rgba(15, 10, 25, 0.6);
      border: 1px solid rgba(192, 132, 252, 0.3);
      border-radius: 6px;
      color: var(--light-purple);
      font-size: 0.85rem;
      margin-bottom: 0.5rem;

      &:focus {
        outline: none;
        border-color: var(--primary-purple);
        background: rgba(15, 10, 25, 0.8);
      }

      &::placeholder {
        color: var(--text-muted);
      }
    }

    .spacing-row {
      display: flex;
      align-items: center;
      gap: 1rem;
      margin-bottom: 0.75rem;

      label {
        flex: 0 0 70px;
        color: var(--text-muted);
        font-size: 0.85rem;
      }

      .spacing-select {
        flex: 1;
        padding: 0.5rem;
        background: rgba(15, 10, 25, 0.6);
        border: 1px solid rgba(192, 132, 252, 0.3);
        border-radius: 6px;
        color: var(--light-purple);
        font-size: 0.85rem;

        &:focus {
          outline: none;
          border-color: var(--primary-purple);
          background: rgba(15, 10, 25, 0.8);
        }
      }
    }

    .checkbox-option {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      cursor: pointer;
      margin-bottom: 0.5rem;

      input[type="checkbox"] {
        width: 18px;
        height: 18px;
        cursor: pointer;
        accent-color: var(--primary-purple);
      }

      span {
        color: var(--light-purple);
        font-size: 0.9rem;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RowStylingControlComponent {
  styling = input.required<RowStyling>();
  stylingChange = output<RowStyling>();

  // Initialize with empty object to avoid undefined errors
  localStyling: RowStyling = {};

  constructor() {
    effect(() => {
      const styling = this.styling();
      // Merge with defaults to ensure all fields exist
      this.localStyling = {
        backgroundColor: styling.backgroundColor || '',
        backgroundImage: styling.backgroundImage || '',
        fullHeight: styling.fullHeight || false,
        verticalAlignment: styling.verticalAlignment || 'center',
        paddingTop: styling.paddingTop || 'none',
        paddingBottom: styling.paddingBottom || 'none',
        ...styling
      };
    });
  }

  emitChanges() {
    this.stylingChange.emit(this.localStyling);
  }

  onBackgroundColorChange(color: string | undefined) {
    if (color) {
      this.localStyling.backgroundColor = color;
    } else {
      delete this.localStyling.backgroundColor;
    }
    this.emitChanges();
  }
}
