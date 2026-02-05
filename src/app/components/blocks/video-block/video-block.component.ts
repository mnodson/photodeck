import { Component, input, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ContentBlock, VideoBlockConfig } from '../../../models/page-layout.model';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

@Component({
  selector: 'app-video-block',
  imports: [CommonModule],
  template: `
    <div class="video-block" [class]="'aspect-' + config().aspectRatio?.replace(':', '-')">
      @if (config().title) {
        <h3 class="video-title">{{ config().title }}</h3>
      }

      @if (config().description) {
        <p class="video-description">{{ config().description }}</p>
      }

      @if (embedUrl()) {
        <div class="video-container">
          <iframe
            [src]="embedUrl()"
            [title]="config().title || 'Video'"
            frameborder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowfullscreen>
          </iframe>
        </div>
      } @else {
        <div class="video-placeholder">
          <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polygon points="5 3 19 12 5 21 5 3"></polygon>
          </svg>
          <p>No video URL provided</p>
        </div>
      }
    </div>
  `,
  styles: [`
    .video-block {
      width: 100%;
      padding: 2rem 0;
    }

    .video-title {
      font-size: 1.8rem;
      font-weight: 300;
      color: var(--page-heading-color, var(--light-purple));
      margin-bottom: 0.5rem;
      text-align: center;
    }

    .video-description {
      color: var(--page-text-color, var(--text-muted));
      text-align: center;
      margin-bottom: 1.5rem;
    }

    .video-container {
      position: relative;
      width: 100%;
      max-width: 900px;
      margin: 0 auto;
      border-radius: var(--page-border-radius, 12px);
      overflow: hidden;
      box-shadow: 0 8px 25px color-mix(in srgb, var(--primary-color, #c084fc) 20%, transparent);

      iframe {
        width: 100%;
        height: 100%;
        position: absolute;
        top: 0;
        left: 0;
      }
    }

    .aspect-16-9 .video-container {
      padding-bottom: 56.25%;
    }

    .aspect-4-3 .video-container {
      padding-bottom: 75%;
    }

    .aspect-1-1 .video-container {
      padding-bottom: 100%;
    }

    .aspect-21-9 .video-container {
      padding-bottom: 42.857%;
    }

    .video-placeholder {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 300px;
      background: color-mix(in srgb, var(--surface-color, #1e1428) 40%, transparent);
      border: 2px dashed color-mix(in srgb, var(--primary-color, #c084fc) 30%, transparent);
      border-radius: var(--page-border-radius, 12px);
      color: var(--page-text-color, var(--text-muted));

      svg {
        margin-bottom: 1rem;
        opacity: 0.5;
      }

      p {
        margin: 0;
        font-size: 0.95rem;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class VideoBlockComponent {
  block = input.required<ContentBlock>();

  private sanitizer = inject(DomSanitizer);

  config = () => this.block().config as VideoBlockConfig;

  embedUrl = (): SafeResourceUrl | null => {
    const url = this.config().videoUrl;
    if (!url) return null;

    let embedUrl = '';

    // YouTube
    if (url.includes('youtube.com') || url.includes('youtu.be')) {
      const videoId = this.extractYouTubeId(url);
      if (videoId) {
        embedUrl = `https://www.youtube.com/embed/${videoId}`;
      }
    }
    // Vimeo
    else if (url.includes('vimeo.com')) {
      const videoId = this.extractVimeoId(url);
      if (videoId) {
        embedUrl = `https://player.vimeo.com/video/${videoId}`;
      }
    }
    // Direct URL
    else {
      embedUrl = url;
    }

    return embedUrl ? this.sanitizer.bypassSecurityTrustResourceUrl(embedUrl) : null;
  };

  private extractYouTubeId(url: string): string | null {
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/,
      /youtube\.com\/embed\/([^&\n?#]+)/
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match && match[1]) return match[1];
    }

    return null;
  }

  private extractVimeoId(url: string): string | null {
    const match = url.match(/vimeo\.com\/(\d+)/);
    return match && match[1] ? match[1] : null;
  }
}
