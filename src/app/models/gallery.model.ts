// ============================================================================
// Gallery Theme - Visual customization for shared galleries
// ============================================================================

/**
 * Gallery layout configuration
 */
export interface GalleryLayoutConfig {
  type: 'masonry' | 'grid' | 'carousel' | 'filmstrip' | 'stacked';
  columns: 2 | 3 | 4 | 5;
  spacing: 'none' | 'compact' | 'small' | 'medium' | 'large';
  borderRadius: 'none' | 'small' | 'medium' | 'large' | 'full';
  /** Aspect ratio hint for masonry layouts */
  aspectHint?: 'portrait' | 'landscape' | 'mixed';
}

/**
 * Gallery hero section configuration
 */
export interface GalleryHeroConfig {
  style: 'fullscreen' | 'split' | 'minimal' | 'none';
  overlayOpacity: number; // 0-100
  textAlign: 'left' | 'center' | 'right';
  showMetadata: boolean;
}

/**
 * Gallery color overrides (optional, falls back to preset colors)
 */
export interface GalleryColorConfig {
  background?: string;
  text?: string;
  accent?: string;
  heroOverlay?: string;
}

/**
 * Gallery visual effects configuration
 */
export interface GalleryEffectsConfig {
  hoverEffect: 'none' | 'zoom' | 'lift' | 'fade' | 'glow';
  loadingStyle: 'shimmer' | 'fade' | 'blur';
  shadows: 'none' | 'subtle' | 'medium' | 'dramatic';
}

/**
 * Gallery lightbox configuration
 */
export interface GalleryLightboxConfig {
  style: 'default' | 'minimal' | 'cinema';
  showSidebar: boolean;
  showThumbnails: boolean;
}

/**
 * Complete gallery theme configuration
 */
export interface GalleryTheme {
  /** Reference to a preset theme ID */
  presetId?: string;

  /** Layout configuration */
  layout: GalleryLayoutConfig;

  /** Hero section configuration */
  hero: GalleryHeroConfig;

  /** Optional color overrides */
  colors?: GalleryColorConfig;

  /** Visual effects configuration */
  effects: GalleryEffectsConfig;

  /** Lightbox configuration */
  lightbox: GalleryLightboxConfig;
}

/**
 * Default gallery theme (classic masonry layout)
 */
export const DEFAULT_GALLERY_THEME: GalleryTheme = {
  layout: {
    type: 'masonry',
    columns: 4,
    spacing: 'small',
    borderRadius: 'small',
  },
  hero: {
    style: 'fullscreen',
    overlayOpacity: 50,
    textAlign: 'center',
    showMetadata: true,
  },
  effects: {
    hoverEffect: 'lift',
    loadingStyle: 'shimmer',
    shadows: 'subtle',
  },
  lightbox: {
    style: 'default',
    showSidebar: true,
    showThumbnails: false,
  },
};

/**
 * Represents a personal gallery with selected images for clients
 */
export interface PersonalGallery {
  /** Unique identifier for the gallery */
  id: string;

  /** Tenant/photographer ID (for multi-tenant isolation) */
  tenantId: string;

  /** Gallery title/name */
  title: string;

  /** Optional description or message for the client */
  description?: string;

  /** Client name or identifier */
  clientName: string;

  /** Client email (optional) */
  clientEmail?: string;

  /** Array of image paths selected from the main portfolio */
  imageUrls: string[];

  /** Optional custom hero image URL for the gallery header */
  heroImageUrl?: string;

  /** Unique shareable link identifier */
  shareToken: string;

  /** Creation timestamp */
  createdAt: Date;

  /** Expiration timestamp */
  expiresAt: Date;

  /** Last accessed timestamp */
  lastAccessedAt?: Date;

  /** Number of times the gallery has been accessed */
  accessCount: number;

  /** Whether the gallery is active (not expired and not manually disabled) */
  isActive: boolean;

  /** Optional password protection */
  password?: string;

  /** Optional metadata */
  metadata?: GalleryMetadata;

  /** Client selections (favorites and cart) */
  clientSelections?: ClientSelections;

  /** Visual theme customization */
  theme?: GalleryTheme;

  /** Upload source tracking */
  uploadSources?: GalleryUploadSources;
}

/**
 * Client selections for a gallery
 */
export interface ClientSelections {
  /** Array of image URLs marked as favorites */
  favorites: string[];

  /** Array of image URLs added to cart */
  cart: string[];

  /** Whether selections have been submitted */
  isSubmitted: boolean;

  /** Submission timestamp */
  submittedAt?: Date;

  /** Optional notes from client */
  notes?: string;

  /** Delivery confirmation timestamp */
  deliveredAt?: Date;

  /** Delivery information with full-size files */
  delivery?: GalleryDelivery;
}

// ============================================================================
// Delivery Feature - Full-size image delivery for client downloads
// ============================================================================

/** Maximum file size for delivery uploads (50MB) */
export const MAX_DELIVERY_FILE_SIZE = 50 * 1024 * 1024;

/** Allowed MIME types for delivery files */
export const ALLOWED_DELIVERY_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/tiff',
  'image/webp',
  'image/heic',
  'image/heif',
];

/** Default download expiration period in days */
export const DEFAULT_DELIVERY_EXPIRATION_DAYS = 30;

/**
 * Represents a full-size deliverable file for a client gallery
 */
export interface DeliveryFile {
  /** Unique identifier */
  id: string;

  /** Original compressed image URL this delivery file corresponds to */
  originalImageUrl: string;

  /** Full-size file storage path */
  storagePath: string;

  /** Download URL (Firebase Storage) */
  downloadUrl: string;

  /** Original filename */
  originalFilename: string;

  /** File size in bytes */
  fileSize: number;

  /** MIME type (e.g., 'image/jpeg', 'image/png') */
  mimeType: string;

  /** Upload timestamp */
  uploadedAt: Date;

  /** Number of times downloaded */
  downloadCount: number;

  /** First download timestamp */
  firstDownloadedAt?: Date;
}

/**
 * Delivery status for a gallery
 */
export type DeliveryStatus = 'pending' | 'partial' | 'ready' | 'expired';

/**
 * Delivery configuration and status for a gallery
 */
export interface GalleryDelivery {
  /** Delivery status */
  status: DeliveryStatus;

  /** Array of delivery files */
  files: DeliveryFile[];

  /** Custom expiration date for downloads (separate from gallery expiration) */
  downloadExpiresAt: Date;

  /** When the delivery was marked as ready */
  readyAt?: Date;

  /** When the client first downloaded */
  clientDownloadedAt?: Date;

  /** Total download count across all files */
  totalDownloads: number;

  /** Optional message to client about the delivery */
  message?: string;

  /** Created timestamp */
  createdAt: Date;

  /** Last updated timestamp */
  updatedAt: Date;
}

/**
 * Additional metadata for a gallery
 */
export interface GalleryMetadata {
  /** Category or event type (e.g., 'wedding', 'senior', 'family') */
  category?: string;

  /** Shoot date */
  shootDate?: Date;

  /** Location of the shoot */
  location?: string;

  /** Any additional notes */
  notes?: string;

  /** Source of gallery creation ('web' | 'lightroom') */
  createdFrom?: 'web' | 'lightroom';
}

/**
 * Upload source tracking for galleries
 */
export interface GalleryUploadSources {
  /** Whether any images were uploaded from Lightroom Classic */
  hasLightroomUploads?: boolean;

  /** Timestamp of last Lightroom upload */
  lastLightroomUploadAt?: Date;
}

/**
 * Represents a gallery category for tenant organization
 */
export interface GalleryCategory {
  /** Unique identifier (slugified name) */
  id: string;

  /** Display name for the category */
  name: string;

  /** Sort order for display */
  order: number;

  /** Whether this is a system default (cannot be deleted, only hidden) */
  isDefault?: boolean;

  /** Whether the category is visible for selection */
  isActive: boolean;
}

/**
 * Default gallery categories seeded for new tenants
 */
export const DEFAULT_GALLERY_CATEGORIES: Omit<GalleryCategory, 'order'>[] = [
  { id: 'Events', name: 'Events', isDefault: true, isActive: true },
  { id: 'FamilyPortraits', name: 'Family Portraits', isDefault: true, isActive: true },
  { id: 'Headshots', name: 'Headshots', isDefault: true, isActive: true },
  { id: 'HolidayMiniSessions', name: 'Holiday Mini Sessions', isDefault: true, isActive: true },
  { id: 'Newborns', name: 'Newborns', isDefault: true, isActive: true },
  { id: 'Seniors', name: 'Seniors', isDefault: true, isActive: true },
  { id: 'Sports', name: 'Sports', isDefault: true, isActive: true },
  { id: 'BabiesChildren', name: 'Babies & Children', isDefault: true, isActive: true },
];

/**
 * Data Transfer Object for creating a new gallery
 */
export interface CreateGalleryRequest {
  title: string;
  description?: string;
  clientName: string;
  clientEmail?: string;
  imageUrls: string[];
  heroImageUrl?: string;
  expirationDays: number;
  password?: string;
  metadata?: GalleryMetadata;
  theme?: GalleryTheme;
}

/**
 * Response when a gallery is created
 */
export interface CreateGalleryResponse {
  gallery: PersonalGallery;
  shareUrl: string;
}

/**
 * Options for querying galleries
 */
export interface GalleryQueryOptions {
  /** Filter by active status */
  activeOnly?: boolean;

  /** Filter by client name */
  clientName?: string;

  /** Limit number of results */
  limit?: number;

  /** Order by field */
  orderBy?: 'createdAt' | 'expiresAt' | 'accessCount' | 'lastAccessedAt';

  /** Order direction */
  orderDirection?: 'asc' | 'desc';
}

/**
 * Statistics for a gallery
 */
export interface GalleryStats {
  totalGalleries: number;
  activeGalleries: number;
  expiredGalleries: number;
  totalViews: number;
  averageViewsPerGallery: number;
}

/**
 * Portfolio category - now dynamic, stored as category ID string
 * Categories are managed per-tenant via GalleryCategoryService
 */
export type PortfolioCategory = string;

/**
 * Represents a portfolio image in Firestore
 */
export interface PortfolioImage {
  /** Unique identifier for the image */
  id: string;

  /** Tenant/photographer ID (for multi-tenant isolation) */
  tenantId: string;

  /** Category the image belongs to */
  category: PortfolioCategory;

  /** Filename of the image */
  filename: string;

  /** Full path in GitHub repo (e.g., 'portfolio/Newborns/Newborns001.webp') */
  path: string;

  /** Full URL to the image */
  url: string;

  /** Thumbnail URL for grid displays (400px) */
  thumbnailUrl?: string;

  /** Whether the image is visible in the portfolio gallery */
  isVisible: boolean;

  /** Display order within the category */
  order: number;

  /** Upload timestamp */
  uploadedAt: Date;

  /** Optional caption or description */
  caption?: string;

  /** File size in bytes */
  fileSize?: number;

  /** Image dimensions */
  dimensions?: {
    width: number;
    height: number;
  };
}

/**
 * Data Transfer Object for creating portfolio images
 */
export interface CreatePortfolioImageRequest {
  category: PortfolioCategory;
  filename: string;
  path: string;
  url: string;
  thumbnailUrl?: string;
  isVisible?: boolean;
  order?: number;
  caption?: string;
  fileSize?: number;
  dimensions?: {
    width: number;
    height: number;
  };
}

/**
 * Options for querying portfolio images
 */
export interface PortfolioImageQueryOptions {
  /** Filter by category */
  category?: PortfolioCategory;

  /** Filter by visibility */
  visibleOnly?: boolean;

  /** Limit number of results */
  limit?: number;

  /** Order by field */
  orderBy?: 'order' | 'uploadedAt' | 'filename';

  /** Order direction */
  orderDirection?: 'asc' | 'desc';
}

/**
 * Statistics for portfolio images
 */
export interface PortfolioStats {
  totalImages: number;
  visibleImages: number;
  hiddenImages: number;
  imagesByCategory: Record<PortfolioCategory, number>;
}
