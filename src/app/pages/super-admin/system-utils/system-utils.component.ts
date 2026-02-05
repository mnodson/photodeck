import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ThumbnailMigrationService, MigrationStatus, MigrationResult } from '../../../services/thumbnail-migration.service';

@Component({
  selector: 'app-system-utils',
  imports: [CommonModule],
  template: `
    <div class="system-utils">
      <header class="page-header">
        <h1>System Utilities</h1>
        <p>Administrative tools for system maintenance</p>
      </header>

      <section class="util-section">
        <h2>Thumbnail Migration</h2>
        <p class="description">
          Generate thumbnails for existing images that don't have them.
          New uploads automatically get thumbnails.
        </p>

        <div class="status-card" [class.loading]="loading()">
          @if (status()) {
            <div class="status-grid">
              <div class="stat">
                <span class="value">{{ status()!.totalImages }}</span>
                <span class="label">Total Images</span>
              </div>
              <div class="stat">
                <span class="value success">{{ status()!.withThumbnails }}</span>
                <span class="label">With Thumbnails</span>
              </div>
              <div class="stat">
                <span class="value" [class.warning]="status()!.withoutThumbnails > 0">
                  {{ status()!.withoutThumbnails }}
                </span>
                <span class="label">Need Thumbnails</span>
              </div>
              <div class="stat">
                <span class="value">{{ status()!.percentComplete }}%</span>
                <span class="label">Complete</span>
              </div>
            </div>
            <div class="progress-bar">
              <div class="progress-fill" [style.width.%]="status()!.percentComplete"></div>
            </div>
          }
        </div>

        <div class="actions">
          <button
            class="btn btn-secondary"
            (click)="checkStatus()"
            [disabled]="loading()">
            {{ loading() ? 'Checking...' : 'Check Status' }}
          </button>

          <button
            class="btn btn-primary"
            (click)="runMigration()"
            [disabled]="loading() || !status() || status()!.withoutThumbnails === 0">
            {{ migrating() ? 'Migrating...' : 'Run Migration' }}
          </button>
        </div>

        @if (result()) {
          <div class="result-card" [class.success]="result()!.success">
            <h4>{{ result()!.success ? 'Migration Complete' : 'Migration Failed' }}</h4>
            <p>{{ result()!.message }}</p>
            @if (result()!.succeeded !== undefined) {
              <div class="result-stats">
                <span>Processed: {{ result()!.processed }}</span>
                <span>Succeeded: {{ result()!.succeeded }}</span>
                <span>Failed: {{ result()!.failed }}</span>
              </div>
            }
            @if (result()!.errors && result()!.errors!.length > 0) {
              <details class="errors">
                <summary>Errors ({{ result()!.errors!.length }})</summary>
                <ul>
                  @for (err of result()!.errors; track err.file) {
                    <li><code>{{ err.file }}</code>: {{ err.error }}</li>
                  }
                </ul>
              </details>
            }
          </div>
        }

        @if (error()) {
          <div class="error-card">
            <p>{{ error() }}</p>
          </div>
        }
      </section>
    </div>
  `,
  styles: [`
    .system-utils {
      padding: 2rem;
      max-width: 800px;
      margin: 0 auto;
    }

    .page-header {
      margin-bottom: 2rem;

      h1 {
        font-size: 1.75rem;
        font-weight: 600;
        color: var(--light-purple);
        margin: 0 0 0.5rem;
      }

      p {
        color: var(--text-muted);
        margin: 0;
      }
    }

    .util-section {
      background: linear-gradient(135deg, rgba(20, 10, 35, 0.9), rgba(30, 15, 50, 0.8));
      border: 1px solid rgba(192, 132, 252, 0.3);
      border-radius: 12px;
      padding: 1.5rem;

      h2 {
        font-size: 1.25rem;
        font-weight: 600;
        color: var(--light-purple);
        margin: 0 0 0.5rem;
      }

      .description {
        color: var(--text-muted);
        font-size: 0.9rem;
        margin: 0 0 1.5rem;
      }
    }

    .status-card {
      background: rgba(10, 5, 20, 0.5);
      border: 1px solid rgba(192, 132, 252, 0.2);
      border-radius: 8px;
      padding: 1rem;
      margin-bottom: 1rem;

      &.loading {
        opacity: 0.6;
      }
    }

    .status-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 1rem;
      margin-bottom: 1rem;
    }

    .stat {
      text-align: center;

      .value {
        display: block;
        font-size: 1.5rem;
        font-weight: 700;
        color: var(--light-purple);

        &.success { color: #22c55e; }
        &.warning { color: #f59e0b; }
      }

      .label {
        font-size: 0.75rem;
        color: var(--text-muted);
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }
    }

    .progress-bar {
      height: 6px;
      background: rgba(192, 132, 252, 0.2);
      border-radius: 3px;
      overflow: hidden;
    }

    .progress-fill {
      height: 100%;
      background: linear-gradient(90deg, var(--primary-purple), #a855f7);
      border-radius: 3px;
      transition: width 0.3s ease;
    }

    .actions {
      display: flex;
      gap: 1rem;
    }

    .btn {
      padding: 0.75rem 1.5rem;
      border-radius: 8px;
      font-weight: 600;
      font-size: 0.9rem;
      cursor: pointer;
      transition: all 0.2s;
      border: none;

      &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    }

    .btn-primary {
      background: var(--primary-purple);
      color: white;

      &:hover:not(:disabled) {
        background: #7c3aed;
      }
    }

    .btn-secondary {
      background: rgba(192, 132, 252, 0.15);
      color: var(--light-purple);
      border: 1px solid rgba(192, 132, 252, 0.3);

      &:hover:not(:disabled) {
        background: rgba(192, 132, 252, 0.25);
      }
    }

    .result-card {
      margin-top: 1rem;
      padding: 1rem;
      border-radius: 8px;
      background: rgba(239, 68, 68, 0.1);
      border: 1px solid rgba(239, 68, 68, 0.3);

      &.success {
        background: rgba(34, 197, 94, 0.1);
        border-color: rgba(34, 197, 94, 0.3);
      }

      h4 {
        margin: 0 0 0.5rem;
        color: var(--light-purple);
      }

      p {
        margin: 0;
        color: var(--text-muted);
      }

      .result-stats {
        display: flex;
        gap: 1rem;
        margin-top: 0.75rem;
        font-size: 0.85rem;
        color: var(--text-muted);
      }

      .errors {
        margin-top: 1rem;
        font-size: 0.85rem;

        summary {
          cursor: pointer;
          color: var(--text-muted);
        }

        ul {
          margin: 0.5rem 0 0;
          padding-left: 1.5rem;
        }

        li {
          color: var(--text-muted);
          margin-bottom: 0.25rem;
        }

        code {
          font-size: 0.8rem;
          color: #f59e0b;
        }
      }
    }

    .error-card {
      margin-top: 1rem;
      padding: 1rem;
      border-radius: 8px;
      background: rgba(239, 68, 68, 0.1);
      border: 1px solid rgba(239, 68, 68, 0.3);

      p {
        margin: 0;
        color: #ef4444;
      }
    }
  `]
})
export class SystemUtilsComponent {
  private migrationService = inject(ThumbnailMigrationService);

  status = signal<MigrationStatus | null>(null);
  result = signal<MigrationResult | null>(null);
  error = signal<string | null>(null);
  loading = signal(false);
  migrating = signal(false);

  async checkStatus() {
    this.loading.set(true);
    this.error.set(null);

    try {
      const status = await this.migrationService.getStatus();
      this.status.set(status);
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'Failed to check status');
    } finally {
      this.loading.set(false);
    }
  }

  async runMigration() {
    this.migrating.set(true);
    this.loading.set(true);
    this.error.set(null);
    this.result.set(null);

    try {
      // Run migration with large batch to process everything
      const result = await this.migrationService.migrate(undefined, 1000);
      this.result.set(result);

      // Refresh status
      await this.checkStatus();
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'Migration failed');
    } finally {
      this.migrating.set(false);
      this.loading.set(false);
    }
  }
}
