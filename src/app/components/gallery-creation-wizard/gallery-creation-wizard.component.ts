import {
  Component,
  signal,
  output,
  computed,
  input,
  ChangeDetectionStrategy,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GalleryTheme, CreateGalleryRequest } from '../../models/gallery.model';
import { GALLERY_PRESET_THEMES, GalleryPresetTheme } from '../../config/gallery-preset-themes';
import { ImageService } from '../../services/image.service';
import { FirebaseStorageService } from '../../services/firebase-storage.service';

export interface GalleryCreationData {
  title: string;
  clientName: string;
  clientEmail: string;
  description: string;
  expirationDays: number;
  password: string;
  files: File[];
  heroIndex: number;
  theme?: GalleryTheme;
}

@Component({
  selector: 'app-gallery-creation-wizard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="wizard-overlay" (click)="close.emit()">
      <div class="wizard-panel" (click)="$event.stopPropagation()">
        <!-- Header -->
        <div class="wizard-header">
          <h2>Create New Gallery</h2>
          <button class="btn-close" (click)="close.emit()">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <!-- Progress Steps -->
        <div class="wizard-progress">
          @for (step of steps; track step.id; let i = $index) {
            <div
              class="progress-step"
              [class.active]="currentStep() === i"
              [class.completed]="currentStep() > i"
              [class.clickable]="currentStep() > i"
              (click)="goToStep(i)">
              <div class="step-indicator">
                @if (currentStep() > i) {
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                } @else {
                  <span>{{ i + 1 }}</span>
                }
              </div>
              <span class="step-label">{{ step.label }}</span>
            </div>
            @if (i < steps.length - 1) {
              <div class="step-connector" [class.completed]="currentStep() > i"></div>
            }
          }
        </div>

        <!-- Content Area -->
        <div class="wizard-content">
          <!-- Step 1: Basic Info -->
          @if (currentStep() === 0) {
            <div class="step-content">
              <h3>Gallery Details</h3>
              <p class="step-description">Enter the basic information for your client gallery.</p>

              <div class="form-grid">
                <div class="form-group">
                  <label for="title">Gallery Title *</label>
                  <input
                    type="text"
                    id="title"
                    [(ngModel)]="galleryData.title"
                    placeholder="e.g., Smith Family Session">
                </div>

                <div class="form-group">
                  <label for="clientName">Client Name *</label>
                  <input
                    type="text"
                    id="clientName"
                    [(ngModel)]="galleryData.clientName"
                    placeholder="e.g., John Smith">
                </div>

                <div class="form-group">
                  <label for="clientEmail">Client Email</label>
                  <input
                    type="email"
                    id="clientEmail"
                    [(ngModel)]="galleryData.clientEmail"
                    placeholder="e.g., john&#64;example.com">
                </div>

                <div class="form-group">
                  <label for="expirationDays">Expires After</label>
                  <select id="expirationDays" [(ngModel)]="galleryData.expirationDays">
                    <option [value]="7">7 days</option>
                    <option [value]="14">14 days</option>
                    <option [value]="30">30 days</option>
                    <option [value]="60">60 days</option>
                    <option [value]="90">90 days</option>
                  </select>
                </div>

                <div class="form-group full-width">
                  <label for="description">Description</label>
                  <textarea
                    id="description"
                    [(ngModel)]="galleryData.description"
                    rows="3"
                    placeholder="Optional message for your client..."></textarea>
                </div>

                <div class="form-group">
                  <label for="password">Password Protection</label>
                  <input
                    type="text"
                    id="password"
                    [(ngModel)]="galleryData.password"
                    placeholder="Leave blank for no password"
                    autocomplete="off">
                </div>
              </div>
            </div>
          }

          <!-- Step 2: Upload Images -->
          @if (currentStep() === 1) {
            <div class="step-content">
              <h3>Upload Images</h3>
              <p class="step-description">Select the images for this gallery. They will be converted to WebP for optimal performance.</p>

              <div
                class="upload-zone"
                [class.dragover]="isDragging()"
                (dragover)="onDragOver($event)"
                (dragleave)="onDragLeave($event)"
                (drop)="onDrop($event)">
                <input
                  type="file"
                  id="imageFiles"
                  accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                  multiple
                  (change)="onFilesSelected($event)"
                  #fileInput
                  style="display: none">
                <div class="upload-zone-content" (click)="fileInput.click()">
                  <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                    <polyline points="17 8 12 3 7 8"></polyline>
                    <line x1="12" y1="3" x2="12" y2="15"></line>
                  </svg>
                  <p>Drag and drop images here</p>
                  <span class="upload-hint">or click to browse</span>
                  <span class="upload-formats">JPEG, PNG, GIF, WebP (max 25MB each)</span>
                </div>
              </div>

              @if (converting()) {
                <div class="conversion-progress">
                  <div class="progress-spinner"></div>
                  <span>{{ conversionProgress() }}</span>
                </div>
              }

              @if (imagePreviews().length > 0 && !converting()) {
                <div class="images-preview">
                  <div class="preview-header">
                    <span class="preview-count">{{ imagePreviews().length }} images selected</span>
                    <button class="btn-clear" (click)="clearImages()">Clear All</button>
                  </div>
                  <div class="preview-grid">
                    @for (preview of imagePreviews(); track preview; let i = $index) {
                      <div class="preview-item">
                        <img [src]="preview" [alt]="'Image ' + (i + 1)">
                        <button class="btn-remove" (click)="removeImage(i)">
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                          </svg>
                        </button>
                      </div>
                    }
                  </div>
                </div>
              }
            </div>
          }

          <!-- Step 3: Choose Style -->
          @if (currentStep() === 2) {
            <div class="step-content">
              <h3>Gallery Style</h3>
              <p class="step-description">Select a visual theme for your client's gallery experience.</p>

              <!-- Header Style Tabs -->
              <div class="style-tabs">
                @for (cat of styleCategories; track cat.id) {
                  <button
                    class="style-tab"
                    [class.active]="selectedCategory() === cat.id"
                    (click)="selectCategory(cat.id)">
                    <div class="tab-icon" [innerHTML]="cat.icon"></div>
                    <span>{{ cat.label }}</span>
                  </button>
                }
              </div>

              <!-- Layout Filter -->
              <div class="layout-filters">
                @for (layout of layoutTypes; track layout.id) {
                  <button
                    class="layout-filter"
                    [class.active]="selectedLayout() === layout.id"
                    (click)="selectLayout(layout.id)">
                    <div class="filter-icon" [innerHTML]="layout.icon"></div>
                    <span>{{ layout.label }}</span>
                  </button>
                }
              </div>

              <!-- Theme Grid -->
              <div class="themes-grid">
                @for (preset of filteredPresets(); track preset.id) {
                  <button
                    class="theme-card"
                    [class.selected]="selectedPresetId() === preset.id"
                    (click)="selectPreset(preset)">
                    <div class="theme-preview" [style.background]="preset.preview.background">
                      <!-- Header Preview -->
                      @if (preset.category === 'cover') {
                        <div class="preview-header cover" [style.background]="'linear-gradient(180deg, ' + preset.preview.text + '15 0%, transparent 100%)'">
                          <div class="header-bar" [style.background]="preset.preview.text"></div>
                        </div>
                      } @else {
                        <div class="preview-header minimal">
                          <div class="header-bar" [style.background]="preset.preview.text"></div>
                        </div>
                      }
                      <!-- Layout Preview -->
                      <div class="preview-layout" [class]="'layout-' + preset.layoutType">
                        @switch (preset.layoutType) {
                          @case ('masonry-portrait') {
                            <div class="masonry portrait">
                              @for (h of [32, 24, 36, 28]; track h) {
                                <div class="block" [style.height.px]="h" [style.background]="preset.preview.text"></div>
                              }
                            </div>
                          }
                          @case ('masonry-landscape') {
                            <div class="masonry landscape">
                              @for (h of [18, 16, 20]; track h) {
                                <div class="block" [style.height.px]="h" [style.background]="preset.preview.text"></div>
                              }
                            </div>
                          }
                          @case ('grid') {
                            <div class="grid-layout">
                              @for (i of [1,2,3,4,5,6]; track i) {
                                <div class="block" [style.background]="preset.preview.text"></div>
                              }
                            </div>
                          }
                          @case ('stacked') {
                            <div class="stacked-layout">
                              @for (i of [1,2]; track i) {
                                <div class="block" [style.background]="preset.preview.text"></div>
                              }
                            </div>
                          }
                        }
                      </div>
                      <div class="preview-accent" [style.background]="preset.preview.accent"></div>
                    </div>
                    <div class="theme-info">
                      <span class="theme-name">{{ preset.name }}</span>
                      <span class="theme-color">{{ getColorName(preset) }}</span>
                    </div>
                    @if (selectedPresetId() === preset.id) {
                      <div class="selected-check">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                          <polyline points="20 6 9 17 4 12"></polyline>
                        </svg>
                      </div>
                    }
                  </button>
                }
              </div>

              <!-- Default Option -->
              <button
                class="theme-card default-theme"
                [class.selected]="!selectedPresetId()"
                (click)="selectDefault()">
                <div class="theme-preview default">
                  <div class="preview-header minimal">
                    <div class="header-bar"></div>
                  </div>
                  <div class="preview-layout layout-masonry-portrait">
                    <div class="masonry portrait">
                      @for (h of [32, 24, 36, 28]; track h) {
                        <div class="block default-block" [style.height.px]="h"></div>
                      }
                    </div>
                  </div>
                </div>
                <div class="theme-info">
                  <span class="theme-name">Default</span>
                  <span class="theme-color">Classic layout</span>
                </div>
                @if (!selectedPresetId()) {
                  <div class="selected-check">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                      <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                  </div>
                }
              </button>
            </div>
          }

          <!-- Step 4: Select Cover (only if style uses cover) -->
          @if (currentStep() === 3) {
            <div class="step-content">
              @if (needsCoverImage()) {
                <h3>Select Cover Image</h3>
                <p class="step-description">Choose the main image that will appear as the gallery header.</p>

                <div class="hero-selection-grid">
                  @for (preview of imagePreviews(); track preview; let i = $index) {
                    <div
                      class="hero-option"
                      [class.selected]="galleryData.heroIndex === i"
                      (click)="selectHero(i)">
                      <img [src]="preview" [alt]="'Image ' + (i + 1)">
                      @if (galleryData.heroIndex === i) {
                        <div class="selected-badge">
                          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                          </svg>
                          <span>Cover</span>
                        </div>
                      }
                    </div>
                  }
                </div>
              } @else {
                <h3>No Cover Image Needed</h3>
                <p class="step-description">The "Title Only" style you selected doesn't use a cover image. Your gallery will display with a minimal header.</p>
                <div class="no-cover-info">
                  <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <rect x="3" y="3" width="18" height="18" rx="2"/>
                    <line x1="3" y1="9" x2="21" y2="9"/>
                    <line x1="9" y1="21" x2="9" y2="9"/>
                  </svg>
                  <p>Your gallery will start directly with the image grid.</p>
                </div>
              }
            </div>
          }

          <!-- Step 5: Review -->
          @if (currentStep() === 4) {
            <div class="step-content">
              <h3>Review & Create</h3>
              <p class="step-description">Review your gallery details before creating.</p>

              <div class="review-section">
                <div class="review-card">
                  <h4>Gallery Details</h4>
                  <div class="review-grid">
                    <div class="review-item">
                      <span class="review-label">Title</span>
                      <span class="review-value">{{ galleryData.title }}</span>
                    </div>
                    <div class="review-item">
                      <span class="review-label">Client</span>
                      <span class="review-value">{{ galleryData.clientName }}</span>
                    </div>
                    <div class="review-item">
                      <span class="review-label">Email</span>
                      <span class="review-value">{{ galleryData.clientEmail || 'Not provided' }}</span>
                    </div>
                    <div class="review-item">
                      <span class="review-label">Expires</span>
                      <span class="review-value">{{ galleryData.expirationDays }} days</span>
                    </div>
                    <div class="review-item">
                      <span class="review-label">Password</span>
                      <span class="review-value">{{ galleryData.password ? 'Protected' : 'None' }}</span>
                    </div>
                  </div>
                </div>

                <div class="review-card">
                  <h4>Images</h4>
                  <div class="review-images">
                    @if (needsCoverImage()) {
                      <div class="hero-preview">
                        <img [src]="imagePreviews()[galleryData.heroIndex]" alt="Cover image">
                        <span class="hero-label">Cover Image</span>
                      </div>
                    }
                    <div class="images-count">
                      <span class="count">{{ galleryData.files.length }}</span>
                      <span class="label">Total Images</span>
                    </div>
                  </div>
                </div>

                <div class="review-card">
                  <h4>Style</h4>
                  <div class="review-style">
                    @if (selectedPreset()) {
                      <div class="style-preview-mini" [style.background]="selectedPreset()!.preview.background">
                        <div class="accent-bar" [style.background]="selectedPreset()!.preview.accent"></div>
                      </div>
                      <div class="style-info">
                        <span class="style-name">{{ selectedPreset()!.name }}</span>
                        <span class="style-desc">{{ selectedPreset()!.description }}</span>
                      </div>
                    } @else {
                      <div class="style-preview-mini default">
                        <div class="accent-bar"></div>
                      </div>
                      <div class="style-info">
                        <span class="style-name">Default</span>
                        <span class="style-desc">Classic masonry layout</span>
                      </div>
                    }
                  </div>
                </div>
              </div>
            </div>
          }
        </div>

        <!-- Footer -->
        <div class="wizard-footer">
          <button
            class="btn-secondary"
            (click)="previousStep()"
            [disabled]="currentStep() === 0">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
            Back
          </button>

          <div class="step-indicator-text">
            Step {{ currentStep() + 1 }} of {{ steps.length }}
          </div>

          @if (currentStep() < steps.length - 1) {
            <button
              class="btn-primary"
              (click)="nextStep()"
              [disabled]="!canProceed()">
              Next
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="9 18 15 12 9 6"></polyline>
              </svg>
            </button>
          } @else {
            <button
              class="btn-create"
              (click)="createGallery()"
              [disabled]="creating()">
              @if (creating()) {
                <div class="btn-spinner"></div>
                Creating...
              } @else {
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
                Create Gallery
              }
            </button>
          }
        </div>
      </div>
    </div>
  `,
  styleUrls: ['./gallery-creation-wizard.component.scss'],
})
export class GalleryCreationWizardComponent {
  close = output<void>();
  create = output<GalleryCreationData>();

  private imageService = inject(ImageService);
  private storageService = inject(FirebaseStorageService);

  currentStep = signal(0);
  creating = signal(false);
  converting = signal(false);
  conversionProgress = signal('');
  isDragging = signal(false);

  // Gallery data
  galleryData: GalleryCreationData = {
    title: '',
    clientName: '',
    clientEmail: '',
    description: '',
    expirationDays: 30,
    password: '',
    files: [],
    heroIndex: 0,
    theme: undefined,
  };

  // Image previews
  imagePreviews = signal<string[]>([]);

  // Theme selection
  selectedPresetId = signal<string | undefined>(undefined);
  selectedCategory = signal<'cover' | 'minimal'>('cover');
  selectedLayout = signal<'all' | 'masonry-portrait' | 'masonry-landscape' | 'grid' | 'stacked'>('all');

  presets = GALLERY_PRESET_THEMES;

  steps = [
    { id: 'details', label: 'Details' },
    { id: 'upload', label: 'Upload' },
    { id: 'style', label: 'Style' },
    { id: 'hero', label: 'Cover' },
    { id: 'review', label: 'Review' },
  ];

  // Computed: whether the current style needs a cover image
  needsCoverImage = computed(() => {
    const preset = this.selectedPreset();
    if (!preset) return true; // Default theme uses cover
    return preset.category === 'cover';
  });

  styleCategories = [
    {
      id: 'cover' as const,
      label: 'With Cover',
      icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><circle cx="12" cy="6" r="1"/></svg>',
    },
    {
      id: 'minimal' as const,
      label: 'Title Only',
      icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="16" y2="12"/><rect x="3" y="16" width="18" height="5" rx="1"/></svg>',
    },
  ];

  layoutTypes = [
    {
      id: 'all' as const,
      label: 'All',
      icon: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><rect x="1" y="1" width="6" height="6" rx="1"/><rect x="9" y="1" width="6" height="6" rx="1"/><rect x="1" y="9" width="6" height="6" rx="1"/><rect x="9" y="9" width="6" height="6" rx="1"/></svg>',
    },
    {
      id: 'masonry-portrait' as const,
      label: 'Portrait',
      icon: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><rect x="1" y="1" width="4" height="7" rx="1"/><rect x="6" y="1" width="4" height="5" rx="1"/><rect x="11" y="1" width="4" height="8" rx="1"/><rect x="1" y="9" width="4" height="6" rx="1"/><rect x="6" y="7" width="4" height="8" rx="1"/></svg>',
    },
    {
      id: 'masonry-landscape' as const,
      label: 'Landscape',
      icon: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><rect x="1" y="1" width="7" height="4" rx="1"/><rect x="9" y="1" width="6" height="4" rx="1"/><rect x="1" y="6" width="5" height="4" rx="1"/><rect x="7" y="6" width="8" height="4" rx="1"/><rect x="1" y="11" width="14" height="4" rx="1"/></svg>',
    },
    {
      id: 'grid' as const,
      label: 'Grid',
      icon: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><rect x="1" y="1" width="4" height="4" rx="1"/><rect x="6" y="1" width="4" height="4" rx="1"/><rect x="11" y="1" width="4" height="4" rx="1"/><rect x="1" y="6" width="4" height="4" rx="1"/><rect x="6" y="6" width="4" height="4" rx="1"/><rect x="11" y="6" width="4" height="4" rx="1"/></svg>',
    },
    {
      id: 'stacked' as const,
      label: 'Stacked',
      icon: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><rect x="2" y="1" width="12" height="6" rx="1"/><rect x="2" y="9" width="12" height="6" rx="1"/></svg>',
    },
  ];

  filteredPresets = computed(() => {
    let filtered = this.presets.filter((p) => p.category === this.selectedCategory());
    if (this.selectedLayout() !== 'all') {
      filtered = filtered.filter((p) => p.layoutType === this.selectedLayout());
    }
    return filtered;
  });

  selectedPreset = computed(() => {
    const id = this.selectedPresetId();
    return id ? this.presets.find((p) => p.id === id) : undefined;
  });

  canProceed(): boolean {
    switch (this.currentStep()) {
      case 0:
        return !!this.galleryData.title && !!this.galleryData.clientName;
      case 1:
        return this.galleryData.files.length > 0;
      case 2:
        return true;
      case 3:
        return true;
      case 4:
        return true;
      default:
        return false;
    }
  }

  nextStep() {
    if (this.canProceed() && this.currentStep() < this.steps.length - 1) {
      this.currentStep.set(this.currentStep() + 1);
    }
  }

  previousStep() {
    if (this.currentStep() > 0) {
      this.currentStep.set(this.currentStep() - 1);
    }
  }

  goToStep(step: number) {
    if (step < this.currentStep()) {
      this.currentStep.set(step);
    }
  }

  // File handling
  onDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(true);
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);

    const files = event.dataTransfer?.files;
    if (files) {
      this.processFiles(Array.from(files));
    }
  }

  onFilesSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files) {
      this.processFiles(Array.from(input.files));
      input.value = '';
    }
  }

  private async processFiles(files: File[]) {
    const validFiles: File[] = [];

    for (const file of files) {
      const validation = this.storageService.validateImageFile(file);
      if (validation.valid) {
        validFiles.push(file);
      }
    }

    if (validFiles.length === 0) return;

    this.converting.set(true);
    this.conversionProgress.set('Converting images to WebP...');

    try {
      const webpFiles = await this.imageService.convertMultipleToWebP(
        validFiles,
        0.85,
        (current: number, total: number) => {
          this.conversionProgress.set(`Converting: ${current}/${total}`);
        }
      );

      this.galleryData.files = [...this.galleryData.files, ...webpFiles];
      this.converting.set(false);
      this.generatePreviews();
    } catch (error) {
      console.error('Error converting files:', error);
      this.galleryData.files = [...this.galleryData.files, ...validFiles];
      this.converting.set(false);
      this.generatePreviews();
    }
  }

  private generatePreviews() {
    const previews: string[] = [];
    for (const file of this.galleryData.files) {
      previews.push(URL.createObjectURL(file));
    }
    this.imagePreviews.set(previews);
  }

  removeImage(index: number) {
    URL.revokeObjectURL(this.imagePreviews()[index]);
    this.galleryData.files.splice(index, 1);
    this.generatePreviews();

    if (this.galleryData.heroIndex >= this.galleryData.files.length) {
      this.galleryData.heroIndex = Math.max(0, this.galleryData.files.length - 1);
    }
  }

  clearImages() {
    this.imagePreviews().forEach((url) => URL.revokeObjectURL(url));
    this.galleryData.files = [];
    this.imagePreviews.set([]);
    this.galleryData.heroIndex = 0;
  }

  selectHero(index: number) {
    this.galleryData.heroIndex = index;
  }

  // Theme selection
  selectCategory(category: 'cover' | 'minimal') {
    this.selectedCategory.set(category);
  }

  selectLayout(layout: 'all' | 'masonry-portrait' | 'masonry-landscape' | 'grid' | 'stacked') {
    this.selectedLayout.set(layout);
  }

  selectPreset(preset: GalleryPresetTheme) {
    this.selectedPresetId.set(preset.id);
    this.galleryData.theme = preset.theme;
  }

  selectDefault() {
    this.selectedPresetId.set(undefined);
    this.galleryData.theme = undefined;
  }

  getColorName(preset: GalleryPresetTheme): string {
    const bg = preset.preview.background.toLowerCase();
    if (bg === '#ffffff') return 'White';
    if (bg === '#f0f0f0' || bg === '#f5f5f5') return 'Grey';
    if (bg === '#faf8f5') return 'Cream';
    if (bg === '#0f0f0f' || bg === '#1a1a1a') return 'Black';
    return 'Custom';
  }

  createGallery() {
    if (!this.canProceed()) return;

    this.creating.set(true);
    this.create.emit(this.galleryData);
  }
}
