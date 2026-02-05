import { Component, OnInit, OnDestroy, signal, inject, computed, ChangeDetectionStrategy, ViewChild, ElementRef, AfterViewInit, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { InstagramService } from '../../services/instagram.service';
import { AnalyticsService } from '../../services/analytics.service';
import { PortfolioAdminService } from '../../services/portfolio-admin.service';
import { AdminSubnavComponent } from '../../components/admin-subnav.component';
import { InstagramPost, HashtagGroup, CropAspectRatio } from '../../models/instagram.model';

// Lazy-loaded to avoid blocking main thread
type CropperType = typeof import('cropperjs').default;

interface PortfolioImage {
  id: string;
  url: string;
  thumbnailUrl?: string;
  filename: string;
}

@Component({
  selector: 'app-instagram-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, AdminSubnavComponent],
  templateUrl: './instagram-admin.component.html',
  styleUrl: './instagram-admin.component.scss'
})
export class InstagramAdminComponent implements OnInit, OnDestroy, AfterViewInit {
  @ViewChild('cropperImage') cropperImageRef!: ElementRef<HTMLImageElement>;

  private instagramService = inject(InstagramService);
  private analyticsService = inject(AnalyticsService);
  private portfolioService = inject(PortfolioAdminService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private destroyRef = inject(DestroyRef);

  // Cropper instance (lazy-loaded)
  private cropper: InstanceType<CropperType> | null = null;
  private cropperInitTimeout: ReturnType<typeof setTimeout> | null = null;
  private CropperClass: CropperType | null = null;

  // State signals
  selectedImage = signal<PortfolioImage | null>(null);
  caption = signal('');
  portfolioImages = signal<PortfolioImage[]>([]);
  successMessage = signal<string | null>(null);
  errorMessage = signal<string | null>(null);
  showPostModal = signal(false);
  posting = signal(false);
  uploading = signal(false);
  uploadProgress = signal(0);
  uploadComplete = signal(false);
  loadingPosts = signal(false);
  loadingImages = signal(false);
  refreshingPostId = signal<string | null>(null);

  // Editor state
  currentStep = signal<1 | 2>(1);
  cropAspectRatio = signal<CropAspectRatio>('square');
  croppedImageUrl = signal<string | null>(null);
  cropperReady = signal(false);

  // Hashtag state
  showHashtagModal = signal(false);
  editingHashtagGroup = signal<HashtagGroup | null>(null);
  newGroupName = signal('');
  newGroupHashtags = signal('');

  // From service
  loading = this.instagramService.loading;
  error = this.instagramService.error;
  canUseInstagram = this.instagramService.canUseInstagram;
  currentTier = this.instagramService.currentTier;
  connection = this.instagramService.connection;
  isConnected = this.instagramService.isConnected;
  posts = this.instagramService.posts;
  hashtagGroups = this.instagramService.hashtagGroups;

  // Computed
  charCount = computed(() => this.caption().length);
  hashtagCount = computed(() => {
    const matches = this.caption().match(/#\w+/g);
    return matches ? matches.length : 0;
  });

  ngOnInit() {
    this.analyticsService.trackCustomEvent('admin_page_view', { page: 'instagram_admin' });

    // Check for OAuth callback parameters
    this.route.queryParams.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      if (params['success'] === 'true') {
        this.successMessage.set('Instagram connected successfully!');
        this.instagramService.loadConnection();
        this.instagramService.loadPosts();
        this.router.navigate([], { queryParams: {} });
      } else if (params['error']) {
        const detail = params['detail'];
        const errorMsg = detail
          ? `${this.getErrorMessage(params['error'])}: ${detail}`
          : this.getErrorMessage(params['error']);
        this.errorMessage.set(errorMsg);
        this.router.navigate([], { queryParams: {} });
      }
    });

    if (this.canUseInstagram()) {
      // Load connection first, then posts - don't await, let page render
      this.instagramService.initialize().then(() => {
        if (this.isConnected()) {
          this.loadPostsAsync();
        }
      });
      // Load portfolio images and hashtags in parallel, non-blocking
      this.loadPortfolioImagesAsync();
      this.instagramService.loadHashtagGroups();
    }
  }

  private async loadPostsAsync() {
    this.loadingPosts.set(true);
    try {
      await this.instagramService.loadPosts();
    } finally {
      this.loadingPosts.set(false);
    }
  }

  private async loadPortfolioImagesAsync() {
    this.loadingImages.set(true);
    this.portfolioService.queryImages({ visibleOnly: true })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (images) => {
          this.portfolioImages.set(images.map(img => ({
            id: img.id || '',
            url: img.url,
            thumbnailUrl: img.thumbnailUrl,
            filename: img.caption || img.filename || 'photo.jpg'
          })));
          this.loadingImages.set(false);
        },
        error: (err) => {
          console.error('Error loading portfolio images:', err);
          this.errorMessage.set('Failed to load portfolio images');
          this.loadingImages.set(false);
        }
      });
  }

  ngAfterViewInit() {
    // Cropper will be initialized when modal opens
  }

  ngOnDestroy() {
    this.clearCropperTimeout();
    this.destroyCropper();
  }

  private clearCropperTimeout() {
    if (this.cropperInitTimeout) {
      clearTimeout(this.cropperInitTimeout);
      this.cropperInitTimeout = null;
    }
  }

  // Connection methods
  connectInstagram() {
    this.instagramService.initiateOAuth();
  }

  disconnectInstagram() {
    if (confirm('Are you sure you want to disconnect your Instagram account?')) {
      this.instagramService.disconnect().then(() => {
        this.successMessage.set('Instagram disconnected successfully');
      });
    }
  }

  // Post modal methods
  openPostModal(image: PortfolioImage) {
    this.selectedImage.set(image);
    this.caption.set('');
    this.currentStep.set(1);
    this.cropAspectRatio.set('square');
    this.cropperReady.set(false);
    this.showPostModal.set(true);

    // Initialize cropper after modal renders
    this.clearCropperTimeout();
    this.cropperInitTimeout = setTimeout(() => this.initCropper(), 100);
  }

  closePostModal() {
    this.clearCropperTimeout();
    this.destroyCropper();
    this.showPostModal.set(false);
    this.selectedImage.set(null);
    this.caption.set('');
    this.currentStep.set(1);
    this.croppedImageUrl.set(null);
    this.cropperReady.set(false);
    this.uploading.set(false);
    this.uploadProgress.set(0);
    this.uploadComplete.set(false);
  }

  // Step navigation
  goToNextStep() {
    if (this.currentStep() === 1 && this.cropper) {
      // Capture the cropped image as a data URL
      const canvas = this.cropper.getCroppedCanvas({
        maxWidth: 1080,
        maxHeight: 1350,
        imageSmoothingEnabled: true,
        imageSmoothingQuality: 'high',
      });

      if (canvas) {
        const croppedUrl = canvas.toDataURL('image/jpeg', 0.92);
        this.croppedImageUrl.set(croppedUrl);
      }

      this.destroyCropper();
      this.currentStep.set(2);
    }
  }

  goToPreviousStep() {
    if (this.currentStep() === 2) {
      this.currentStep.set(1);
      this.croppedImageUrl.set(null);
      this.cropperReady.set(false);
      // Re-initialize cropper when going back
      this.clearCropperTimeout();
      this.cropperInitTimeout = setTimeout(() => this.initCropper(), 100);
    }
  }

  // Cropper methods
  private cropperCSSLoaded = false;

  private loadCropperCSS(): void {
    if (this.cropperCSSLoaded) return;

    // Load cropper CSS from CDN
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://unpkg.com/cropperjs@1/dist/cropper.min.css';
    document.head.appendChild(link);

    // Add custom overrides
    const style = document.createElement('style');
    style.textContent = `
      .cropper-container { max-width: 100% !important; max-height: 100% !important; }
      .cropper-view-box { outline: 1px solid rgba(192, 132, 252, 0.75); }
      .cropper-line { background-color: #c084fc; }
      .cropper-point { background-color: #c084fc; width: 10px; height: 10px; opacity: 1; }
      .cropper-modal { background-color: rgba(0, 0, 0, 0.6); }
    `;
    document.head.appendChild(style);

    this.cropperCSSLoaded = true;
  }

  private async initCropper() {
    if (!this.cropperImageRef?.nativeElement) return;

    this.destroyCropper();

    // Lazy load cropper CSS and JS only when needed
    this.loadCropperCSS();
    if (!this.CropperClass) {
      const module = await import('cropperjs');
      this.CropperClass = module.default;
    }

    const aspectRatios: Record<CropAspectRatio, number | undefined> = {
      'square': 1,
      'portrait': 4 / 5,
      'landscape': 1.91,
      'free': undefined
    };

    this.cropper = new this.CropperClass(this.cropperImageRef.nativeElement, {
      aspectRatio: aspectRatios[this.cropAspectRatio()],
      viewMode: 2,
      dragMode: 'move',
      autoCropArea: 1,
      responsive: true,
      background: false,
      guides: true,
      center: true,
      highlight: false,
      cropBoxMovable: true,
      cropBoxResizable: true,
      toggleDragModeOnDblclick: false,
      zoomOnWheel: false,
      zoomOnTouch: false,
      minContainerWidth: 200,
      minContainerHeight: 200,
      ready: () => {
        this.cropperReady.set(true);
      },
    });
  }

  private destroyCropper() {
    if (this.cropper) {
      this.cropper.destroy();
      this.cropper = null;
    }
  }

  setCropAspectRatio(ratio: CropAspectRatio) {
    this.cropAspectRatio.set(ratio);

    if (this.cropper) {
      const aspectRatios: Record<CropAspectRatio, number | undefined> = {
        'square': 1,
        'portrait': 4 / 5,
        'landscape': 1.91,
        'free': NaN
      };
      this.cropper.setAspectRatio(aspectRatios[ratio] || NaN);
    }
  }

  // Hashtag methods
  openHashtagModal(group?: HashtagGroup) {
    if (group) {
      this.editingHashtagGroup.set(group);
      this.newGroupName.set(group.name);
      this.newGroupHashtags.set(group.hashtags.join(' '));
    } else {
      this.editingHashtagGroup.set(null);
      this.newGroupName.set('');
      this.newGroupHashtags.set('');
    }
    this.showHashtagModal.set(true);
  }

  closeHashtagModal() {
    this.showHashtagModal.set(false);
    this.editingHashtagGroup.set(null);
    this.newGroupName.set('');
    this.newGroupHashtags.set('');
  }

  async saveHashtagGroup() {
    const name = this.newGroupName().trim();
    const hashtagsText = this.newGroupHashtags().trim();

    if (!name || !hashtagsText) return;

    // Parse hashtags - extract words starting with # or add # if missing
    const hashtags = hashtagsText
      .split(/[\s,]+/)
      .map(tag => tag.startsWith('#') ? tag : `#${tag}`)
      .filter(tag => tag.length > 1);

    const editing = this.editingHashtagGroup();
    if (editing) {
      await this.instagramService.updateHashtagGroup(editing.id, name, hashtags);
    } else {
      await this.instagramService.createHashtagGroup(name, hashtags);
    }

    this.closeHashtagModal();
  }

  async deleteHashtagGroup(group: HashtagGroup) {
    if (confirm(`Delete hashtag group "${group.name}"?`)) {
      await this.instagramService.deleteHashtagGroup(group.id);
    }
  }

  insertHashtags(group: HashtagGroup) {
    const currentCaption = this.caption();
    const hashtags = group.hashtags.join(' ');
    const separator = currentCaption && !currentCaption.endsWith(' ') && !currentCaption.endsWith('\n') ? '\n\n' : '';
    this.caption.set(currentCaption + separator + hashtags);
  }

  // Post creation
  async createPost() {
    const image = this.selectedImage();
    if (!image) return;

    // Use cropped image if available, otherwise fall back to original
    const imageUrl = this.croppedImageUrl() || image.url;

    // Start upload animation
    this.uploading.set(true);
    this.uploadProgress.set(0);
    this.uploadComplete.set(false);

    // Animate progress (simulated visual feedback while actual upload happens)
    const progressInterval = setInterval(() => {
      const current = this.uploadProgress();
      if (current < 90) {
        // Slow down as we approach 90%
        const increment = Math.max(1, Math.floor((90 - current) / 10));
        this.uploadProgress.set(Math.min(90, current + increment));
      }
    }, 150);

    try {
      const result = await this.instagramService.createPost(
        imageUrl,
        this.caption(),
        image.id,
        image.url // Pass original portfolio image URL as fallback
      );

      clearInterval(progressInterval);

      if (result.success) {
        // Complete the progress animation
        this.uploadProgress.set(100);
        this.uploadComplete.set(true);

        // Wait for success animation to play
        await new Promise(resolve => setTimeout(resolve, 1500));

        this.successMessage.set('Posted to Instagram successfully!');
        this.closePostModal();
        this.analyticsService.trackCustomEvent('instagram_post_created', {
          post_id: result.postId,
        });
      } else {
        this.uploading.set(false);
        this.errorMessage.set(result.error || 'Failed to post to Instagram');
      }
    } catch (err: any) {
      clearInterval(progressInterval);
      this.uploading.set(false);
      this.errorMessage.set(err.message || 'Failed to create post');
    }
  }

  // Post list methods
  async refreshPostStats(post: InstagramPost) {
    this.refreshingPostId.set(post.id);
    try {
      await this.instagramService.refreshPostStats(post.id);
    } finally {
      this.refreshingPostId.set(null);
    }
  }

  openPostOnInstagram(post: InstagramPost) {
    window.open(post.permalink, '_blank');
  }

  async removeDeletedPost(post: InstagramPost) {
    if (confirm('Remove this post from your list? This will remove the record of this deleted Instagram post.')) {
      const success = await this.instagramService.removeDeletedPost(post.id);
      if (success) {
        this.successMessage.set('Post removed from list');
      } else {
        this.errorMessage.set('Failed to remove post');
      }
    }
  }

  // Handle image load errors - fall back to portfolio image when Instagram CDN URL expires
  handlePostImageError(event: Event, post: InstagramPost) {
    const img = event.target as HTMLImageElement;
    const fallback = post.fallbackImageUrl || post.originalImageUrl;

    // Only try fallback once - check if we're already on the fallback
    if (fallback && img.src !== fallback) {
      img.src = fallback;
    }
  }

  // Utility methods
  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  clearMessages() {
    this.successMessage.set(null);
    this.errorMessage.set(null);
    this.instagramService.clearError();
  }

  navigateToBilling() {
    this.router.navigate(['/billing']);
  }

  private getErrorMessage(errorCode: string): string {
    const errorMessages: Record<string, string> = {
      'no_facebook_pages': 'No Facebook Pages found',
      'no_instagram_business_account': 'No Instagram Business account found',
      'missing_parameters': 'OAuth parameters missing',
      'invalid_state': 'Invalid OAuth state',
      'invalid_state_token': 'OAuth session expired, please try again',
      'access_denied': 'Access was denied',
    };
    return errorMessages[errorCode] || `Connection failed: ${errorCode}`;
  }
}
