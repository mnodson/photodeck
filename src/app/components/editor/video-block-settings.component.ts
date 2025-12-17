import { Component, input, output, signal, effect, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ContentBlock, VideoBlockConfig } from '../../models/page-layout.model';
import { AssetSelectorComponent } from '../asset-selector/asset-selector.component';

@Component({
  selector: 'app-video-block-settings',
  imports: [CommonModule, FormsModule, AssetSelectorComponent],
  template: `
    <div class="block-settings-form">
      <h4>Video Settings</h4>

      <div class="setting-group">
        <label>Video URL</label>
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
        <small class="help-text">
          Paste a YouTube/Vimeo URL or select an uploaded video
        </small>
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
          class="setting-textarea"
          [(ngModel)]="config.description"
          (ngModelChange)="emitChanges()"
          placeholder="Brief description"
          rows="3"></textarea>
      </div>

      <div class="setting-group">
        <label>Aspect Ratio</label>
        <select
          class="setting-select"
          [(ngModel)]="config.aspectRatio"
          (ngModelChange)="emitChanges()">
          <option value="16:9">16:9 (Widescreen)</option>
          <option value="4:3">4:3 (Standard)</option>
          <option value="1:1">1:1 (Square)</option>
          <option value="21:9">21:9 (Ultrawide)</option>
        </select>
      </div>

      <div class="setting-group">
        <label class="checkbox-label">
          <input
            type="checkbox"
            [(ngModel)]="config.controls"
            (ngModelChange)="emitChanges()">
          <span>Show video controls</span>
        </label>
      </div>

      <div class="setting-group">
        <label class="checkbox-label">
          <input
            type="checkbox"
            [(ngModel)]="config.autoplay"
            (ngModelChange)="emitChanges()">
          <span>Autoplay video</span>
        </label>
      </div>

      <div class="setting-group">
        <label class="checkbox-label">
          <input
            type="checkbox"
            [(ngModel)]="config.loop"
            (ngModelChange)="emitChanges()">
          <span>Loop video</span>
        </label>
      </div>
    </div>

    @if (showAssetSelector()) {
      <app-asset-selector
        (assetSelected)="onAssetSelected($event)"
        (cancelled)="closeAssetSelector()" />
    }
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

      .checkbox-label {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        cursor: pointer;
        margin-bottom: 0;

        input[type="checkbox"] {
          width: 18px;
          height: 18px;
          cursor: pointer;
        }

        span {
          color: var(--light-purple);
          font-size: 0.95rem;
        }
      }

      .help-text {
        display: block;
        color: var(--text-muted);
        font-size: 0.75rem;
        margin-top: 0.5rem;
        line-height: 1.4;
      }

      .input-with-button {
        display: flex;
        gap: 0.5rem;

        .setting-input {
          flex: 1;
        }

        .btn-asset-picker {
          padding: 0.75rem;
          background: rgba(192, 132, 252, 0.1);
          border: 1px solid rgba(192, 132, 252, 0.3);
          border-radius: 6px;
          color: var(--primary-purple);
          cursor: pointer;
          transition: all 0.3s;
          display: flex;
          align-items: center;
          justify-content: center;

          &:hover {
            background: rgba(192, 132, 252, 0.2);
            border-color: var(--primary-purple);
          }

          svg {
            display: block;
          }
        }
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class VideoBlockSettingsComponent {
  block = input.required<ContentBlock>();
  blockChange = output<ContentBlock>();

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
  }

  closeAssetSelector() {
    this.showAssetSelector.set(false);
  }

  onAssetSelected(url: string) {
    this.config.videoUrl = url;
    this.emitChanges();
    this.closeAssetSelector();
  }
}
