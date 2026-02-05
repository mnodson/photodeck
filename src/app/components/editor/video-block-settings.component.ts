import { Component, input, output, signal, effect, ChangeDetectionStrategy, ElementRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ContentBlock, VideoBlockConfig } from '../../models/page-layout.model';
import { AssetSelectorComponent } from '../asset-selector/asset-selector.component';

@Component({
  selector: 'app-video-block-settings',
  imports: [CommonModule, FormsModule, AssetSelectorComponent],
  template: `
    <div class="settings-form">
      <!-- Video Source Section -->
      <div class="section-card">
        <div class="section-label">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polygon points="5 3 19 12 5 21 5 3"/>
          </svg>
          <span>Video Source</span>
        </div>
        <div class="setting-group">
          <label>URL</label>
          <div class="input-with-button">
            <input
              type="text"
              class="setting-input"
              [(ngModel)]="config.videoUrl"
              (ngModelChange)="emitChanges()"
              placeholder="YouTube, Vimeo URL, or uploaded video">
            <button
              type="button"
              class="btn-asset-picker"
              (click)="openAssetSelector()"
              title="Select from asset library">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polygon points="5 3 19 12 5 21 5 3"></polygon>
              </svg>
            </button>
          </div>
          <small class="help-text">Paste a YouTube/Vimeo URL or select an uploaded video</small>
        </div>
      </div>

      <!-- Content Section -->
      <div class="section-card">
        <div class="section-label">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
          </svg>
          <span>Content</span>
        </div>
        <div class="setting-group">
          <label>Title (Optional)</label>
          <input
            type="text"
            class="setting-input"
            [(ngModel)]="config.title"
            (ngModelChange)="emitChanges()"
            placeholder="Video title">
        </div>
        <div class="setting-group">
          <label>Description (Optional)</label>
          <textarea
            class="setting-input"
            [(ngModel)]="config.description"
            (ngModelChange)="emitChanges()"
            placeholder="Brief description"
            rows="2"></textarea>
        </div>
      </div>

      <!-- Display Section -->
      <div class="section-card">
        <div class="section-label">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="2" y="3" width="20" height="14" rx="2" ry="2"/>
            <line x1="8" y1="21" x2="16" y2="21"/>
            <line x1="12" y1="17" x2="12" y2="21"/>
          </svg>
          <span>Display</span>
        </div>
        <div class="setting-group">
          <label>Aspect Ratio</label>
          <div class="button-group">
            <button type="button" class="option-btn" [class.active]="config.aspectRatio === '16:9'" (click)="config.aspectRatio = '16:9'; emitChanges()">16:9</button>
            <button type="button" class="option-btn" [class.active]="config.aspectRatio === '4:3'" (click)="config.aspectRatio = '4:3'; emitChanges()">4:3</button>
            <button type="button" class="option-btn" [class.active]="config.aspectRatio === '1:1'" (click)="config.aspectRatio = '1:1'; emitChanges()">1:1</button>
            <button type="button" class="option-btn" [class.active]="config.aspectRatio === '21:9'" (click)="config.aspectRatio = '21:9'; emitChanges()">21:9</button>
          </div>
        </div>
      </div>

      <!-- Playback Section -->
      <div class="section-card">
        <div class="section-label">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/>
            <polygon points="10 8 16 12 10 16 10 8"/>
          </svg>
          <span>Playback</span>
        </div>
        <div class="checkbox-group">
          <label class="checkbox-item">
            <input type="checkbox" [(ngModel)]="config.controls" (ngModelChange)="emitChanges()">
            <span>Show controls</span>
          </label>
          <label class="checkbox-item">
            <input type="checkbox" [(ngModel)]="config.autoplay" (ngModelChange)="emitChanges()">
            <span>Autoplay</span>
          </label>
          <label class="checkbox-item">
            <input type="checkbox" [(ngModel)]="config.loop" (ngModelChange)="emitChanges()">
            <span>Loop</span>
          </label>
        </div>
      </div>
    </div>

    @if (showAssetSelector()) {
      <app-asset-selector
        (assetSelected)="onAssetSelected($event)"
        (cancelled)="closeAssetSelector()" />
    }
  `,
  styles: [`
    .settings-form {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .section-card {
      padding: 1rem;
      background: linear-gradient(135deg, rgba(20, 10, 35, 0.85), rgba(30, 15, 50, 0.75));
      border: 1px solid rgba(192, 132, 252, 0.3);
      border-radius: 12px;
      margin-bottom: 0.75rem;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25), inset 0 1px 0 rgba(192, 132, 252, 0.1);

      &:last-child {
        margin-bottom: 0;
      }
    }

    .section-label {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin-bottom: 0.875rem;
      padding-bottom: 0.625rem;
      border-bottom: 1px solid rgba(192, 132, 252, 0.2);

      svg {
        width: 18px;
        height: 18px;
        color: var(--primary-purple);
      }

      span {
        font-size: 0.8rem;
        font-weight: 600;
        color: var(--light-purple);
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }
    }

    .setting-group {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
      margin-bottom: 0.75rem;

      &:last-child { margin-bottom: 0; }

      label {
        color: var(--text-muted);
        font-size: 0.8rem;
        font-weight: 500;
      }

      .setting-input {
        width: 100%;
        padding: 0.6rem 0.75rem;
        background: rgba(15, 10, 25, 0.6);
        border: 1px solid rgba(192, 132, 252, 0.2);
        border-radius: 6px;
        color: var(--light-purple);
        font-size: 0.9rem;
        font-family: inherit;
        resize: vertical;

        &:focus {
          outline: none;
          border-color: var(--primary-purple);
          background: rgba(15, 10, 25, 0.8);
        }

        &::placeholder { color: rgba(184, 169, 209, 0.4); }
      }

      .help-text {
        color: var(--text-muted);
        font-size: 0.75rem;
        opacity: 0.8;
      }

      .input-with-button {
        display: flex;
        gap: 0.5rem;

        .setting-input { flex: 1; }

        .btn-asset-picker {
          padding: 0.6rem;
          background: rgba(192, 132, 252, 0.1);
          border: 1px solid rgba(192, 132, 252, 0.25);
          border-radius: 6px;
          color: var(--primary-purple);
          cursor: pointer;
          transition: all 0.2s;
          display: flex;
          align-items: center;
          justify-content: center;

          &:hover {
            background: rgba(192, 132, 252, 0.2);
            border-color: var(--primary-purple);
          }

          svg { display: block; width: 18px; height: 18px; }
        }
      }
    }

    .button-group {
      display: flex;
      gap: 0.25rem;
      background: rgba(15, 10, 25, 0.5);
      padding: 0.2rem;
      border-radius: 6px;
    }

    .option-btn {
      flex: 1;
      padding: 0.4rem 0.5rem;
      background: transparent;
      border: none;
      border-radius: 4px;
      color: var(--text-muted);
      font-size: 0.75rem;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.15s;

      &:hover {
        background: rgba(192, 132, 252, 0.1);
        color: var(--light-purple);
      }

      &.active {
        background: var(--primary-purple);
        color: white;
      }
    }

    .checkbox-group {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    .checkbox-item {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      padding: 0.4rem 0.6rem;
      background: rgba(15, 10, 25, 0.4);
      border: 1px solid rgba(192, 132, 252, 0.15);
      border-radius: 6px;
      cursor: pointer;
      transition: all 0.2s;

      input[type="checkbox"] {
        width: 14px;
        height: 14px;
        cursor: pointer;
      }

      span {
        color: var(--text-muted);
        font-size: 0.8rem;
      }

      &:has(input:checked) {
        background: rgba(192, 132, 252, 0.1);
        border-color: rgba(192, 132, 252, 0.3);

        span { color: var(--light-purple); }
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class VideoBlockSettingsComponent {
  private elementRef = inject(ElementRef);

  block = input.required<ContentBlock>();
  blockChange = output<ContentBlock>();
  assetSelectorVisibilityChange = output<boolean>();

  config!: VideoBlockConfig;
  showAssetSelector = signal(false);

  constructor() {
    effect(() => {
      const block = this.block();
      this.config = { ...block.config } as VideoBlockConfig;
    });
  }

  emitChanges() {
    const updatedBlock: ContentBlock = {
      ...this.block(),
      config: this.config,
      updatedAt: new Date()
    };
    this.blockChange.emit(updatedBlock);
  }

  openAssetSelector() {
    this.showAssetSelector.set(true);
    this.assetSelectorVisibilityChange.emit(true);
    // Scroll to the top of the settings panel
    setTimeout(() => {
      this.elementRef.nativeElement.closest('.editor-sidebar-right')?.scrollTo({ top: 0, behavior: 'smooth' });
    }, 50);
  }

  closeAssetSelector() {
    this.showAssetSelector.set(false);
    this.assetSelectorVisibilityChange.emit(false);
  }

  onAssetSelected(url: string) {
    this.config.videoUrl = url;
    this.emitChanges();
    this.closeAssetSelector();
  }
}
