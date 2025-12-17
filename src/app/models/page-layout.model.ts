import { Timestamp } from 'firebase/firestore';

/**
 * Portable page export format (tenant-agnostic)
 * Used for exporting/importing pages between tenants
 */
export interface PageExport {
  exportVersion: '1.0';
  exportedAt: string; // ISO date string
  page: {
    pageTitle: string;
    pageSlug: string;
    pageType: 'core' | 'custom';
    layoutMode?: 'linear' | 'grid';
    seo?: PageSEO;
    theme?: PageTheme;
    customCSS?: PageCustomCSS;
    rowStyling?: Record<number, RowStyling>;
    blocks: ExportedBlock[];
  };
}

/**
 * Block format for export (without tenant-specific IDs and timestamps)
 */
export interface ExportedBlock {
  type: BlockType;
  order: number;
  gridRow?: number;
  gridColumn?: number;
  columnSpan?: 1 | 2 | 3;
  horizontalAlignment?: 'left' | 'center' | 'right';
  config: BlockConfig;
  styling?: BlockStyling;
  isVisible: boolean;
}

/**
 * Represents a complete page layout with content blocks
 */
export interface PageLayout {
  id: string;
  tenantId: string;
  pageType: 'core' | 'custom';
  pageSlug: string;
  pageTitle: string;
  blocks: ContentBlock[]; // Published version (visible to public)
  draftBlocks?: ContentBlock[]; // Draft version (working copy for admins)
  layoutMode?: 'linear' | 'grid'; // Default: linear for backward compatibility
  status: 'draft' | 'published';
  isActive: boolean;
  version: number;
  publishedVersion?: number;
  hasDraftChanges?: boolean; // Indicates if draftBlocks differs from blocks
  seo?: PageSEO;
  theme?: PageTheme; // Theme configuration
  customCSS?: PageCustomCSS; // Custom CSS
  rowStyling?: Record<number, RowStyling>; // Row-level styling (key = row number)
  createdAt: Date | Timestamp;
  updatedAt: Date | Timestamp;
  publishedAt?: Date | Timestamp;
  createdBy?: string;
  lastModifiedBy?: string;
}

/**
 * SEO metadata for a page
 */
export interface PageSEO {
  title?: string;
  description?: string;
  keywords?: string[];
  ogImage?: string;
}

/**
 * Theme configuration for a page
 */
export interface PageTheme {
  // Colors
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  backgroundColor?: string;
  textColor?: string;
  headingColor?: string;

  // Typography
  fontFamily?: string;
  headingFontFamily?: string;
  fontSize?: string; // Base font size

  // Spacing
  sectionSpacing?: 'compact' | 'normal' | 'spacious';

  // Border radius
  borderRadius?: 'none' | 'small' | 'medium' | 'large';

  // Custom CSS variables (key-value pairs)
  customVariables?: Record<string, string>;
}

/**
 * Custom CSS for a page
 */
export interface PageCustomCSS {
  enabled?: boolean;
  css?: string; // Raw CSS code
}

/**
 * Individual content block within a page
 */
export interface ContentBlock {
  id: string;
  type: BlockType;
  order: number; // Linear order (for backward compatibility and linear mode)
  // Grid layout properties (optional, used when layoutMode is 'grid')
  gridRow?: number; // Which row in the grid (0-based)
  gridColumn?: number; // Which column to start at (0-2 for 3-column grid)
  columnSpan?: 1 | 2 | 3; // How many columns to span (default: 1)
  horizontalAlignment?: 'left' | 'center' | 'right'; // Alignment within the row (for grid mode)
  config: BlockConfig;
  styling?: BlockStyling;
  isVisible: boolean;
  createdAt: Date | Timestamp;
  updatedAt: Date | Timestamp;
}

/**
 * Available block types
 */
export type BlockType =
  | 'hero'
  | 'text-content'
  | 'image-gallery'
  | 'cta'
  | 'video'
  | 'spacer'
  | 'quote'
  | 'pricing-card'
  | 'form'
  | 'process-steps'
  | 'grid'
  | 'button';

/**
 * Base configuration interface for all blocks
 */
export interface BlockConfig {
  type: BlockType;
}

/**
 * Hero/Banner block configuration
 */
export interface HeroBlockConfig extends BlockConfig {
  type: 'hero';
  title: string;
  subtitle?: string;
  backgroundImageUrl?: string;
  overlayOpacity?: number;
  textAlignment: 'left' | 'center' | 'right';
  buttons?: HeroButton[];
  logoUrl?: string;
  height?: 'small' | 'medium' | 'large' | 'fullscreen';
}

/**
 * Button configuration for hero blocks
 */
export interface HeroButton {
  id: string;
  text: string;
  url: string;
  style: 'primary' | 'secondary' | 'outline';
  openInNewTab?: boolean;
}

/**
 * Text/Rich content block configuration
 */
export interface TextContentBlockConfig extends BlockConfig {
  type: 'text-content';
  heading?: string;
  headingLevel?: 'h1' | 'h2' | 'h3' | 'h4';
  content: string;
  columnCount?: 1 | 2 | 3;
  textAlignment?: 'left' | 'center' | 'right' | 'justify';
  maxWidth?: 'small' | 'medium' | 'large' | 'full';
  // Card styling
  cardStyle?: boolean; // Enable card mode
  cardBackground?: string; // Background color
  cardBorderColor?: string; // Border color
  cardBorderWidth?: string; // Border width (e.g., '1px', '2px')
  cardBorderRadius?: string; // Border radius (e.g., '8px', '16px')
  cardPadding?: string; // Internal padding (e.g., '2rem', '3rem')
}

/**
 * Image gallery block configuration
 */
export interface GalleryBlockConfig extends BlockConfig {
  type: 'image-gallery';
  heading?: string;
  layout: 'grid' | 'masonry' | 'carousel' | 'single';
  columns?: 1 | 2 | 3 | 4 | 5;
  spacing?: 'none' | 'compact' | 'small' | 'medium' | 'large';
  borderRadius?: 'none' | 'small' | 'medium' | 'large' | 'full';
  aspectRatio?: 'auto' | 'square' | 'landscape' | 'landscape-wide' | 'portrait' | 'portrait-tall';
  images: GalleryImage[];
  enableLightbox?: boolean;
}

/**
 * Individual image in a gallery
 */
export interface GalleryImage {
  id: string;
  url: string;
  thumbnailUrl?: string;
  alt: string;
  caption?: string;
  order: number;
}

/**
 * Call-to-Action block configuration
 */
export interface CTABlockConfig extends BlockConfig {
  type: 'cta';
  heading: string;
  message: string;
  buttons: CTAButton[];
  backgroundStyle: 'solid' | 'gradient' | 'image';
  backgroundImageUrl?: string;
  textAlignment?: 'left' | 'center' | 'right';
}

/**
 * Button configuration for CTA blocks
 */
export interface CTAButton {
  id: string;
  text: string;
  url: string;
  style: 'primary' | 'secondary';
  openInNewTab?: boolean;
}

/**
 * Video block configuration
 */
export interface VideoBlockConfig extends BlockConfig {
  type: 'video';
  videoUrl: string; // YouTube or Vimeo URL
  videoProvider?: 'youtube' | 'vimeo' | 'custom';
  title?: string;
  description?: string;
  aspectRatio?: '16:9' | '4:3' | '1:1' | '21:9';
  autoplay?: boolean;
  loop?: boolean;
  controls?: boolean;
}

/**
 * Spacer block configuration
 */
export interface SpacerBlockConfig extends BlockConfig {
  type: 'spacer';
  height: 'small' | 'medium' | 'large' | 'xlarge'; // 2rem, 4rem, 6rem, 8rem
  customHeight?: number; // Optional custom height in pixels
}

/**
 * Quote/Testimonial block configuration
 */
export interface QuoteBlockConfig extends BlockConfig {
  type: 'quote';
  quote: string;
  author?: string;
  authorTitle?: string;
  authorImageUrl?: string;
  quoteStyle?: 'default' | 'bordered' | 'highlighted';
  alignment?: 'left' | 'center' | 'right';
}

/**
 * Pricing Card block configuration
 */
export interface PricingCardBlockConfig extends BlockConfig {
  type: 'pricing-card';
  packageName: string;
  category?: string; // e.g., "Portrait Session"
  duration?: string; // e.g., "30 Min"
  price: string;
  packageId: string; // Auto-generated unique ID for promotion matching
  currency?: string;
  description?: string;
  features: PricingFeature[];
  buttonText: string;
  buttonUrl: string;
  badge?: string; // e.g., "Popular", "Best Value"
  isHighlighted?: boolean; // Highlight this card
  cardStyle?: 'default' | 'highlighted' | 'minimal';
}

/**
 * Individual feature in a pricing card
 */
export interface PricingFeature {
  id: string;
  text: string;
  order: number;
}

/**
 * Form block configuration
 */
export interface FormBlockConfig extends BlockConfig {
  type: 'form';
  title?: string;
  description?: string;
  fields: FormField[];
  submitButtonText: string;
  successMessage: string;
  errorMessage?: string;
  actionType: 'email' | 'webhook'; // Where to send form data
  actionTarget?: string; // Email address or webhook URL
  enableCaptcha?: boolean;
}

/**
 * Individual form field configuration
 */
export interface FormField {
  id: string;
  type: 'text' | 'email' | 'tel' | 'textarea' | 'select' | 'checkbox' | 'radio';
  label: string;
  placeholder?: string;
  required: boolean;
  options?: string[]; // For select, checkbox, radio
  order: number;
  validation?: {
    minLength?: number;
    maxLength?: number;
    pattern?: string; // Regex pattern
  };
}

/**
 * Process Steps block configuration
 */
export interface ProcessStepsBlockConfig extends BlockConfig {
  type: 'process-steps';
  heading?: string;
  layout: 'vertical' | 'horizontal'; // vertical = stacked, horizontal = grid wrap
  steps: ProcessStep[];
}

/**
 * Individual step in a process steps block
 */
export interface ProcessStep {
  id: string;
  number: number; // Step number (1, 2, 3, etc.)
  title: string;
  description: string;
  order: number;
}

/**
 * Child block within a grid block with optional placement
 */
export interface GridChildBlock {
  block: ContentBlock;
  // Optional explicit placement (auto-flow if not specified)
  gridColumnStart?: number;
  gridColumnEnd?: number;
  gridRowStart?: number;
  gridRowEnd?: number;
  // Simplified span options (alternative to start/end)
  columnSpan?: number;
  rowSpan?: number;
}

/**
 * Grid block configuration for CSS Grid layouts
 */
export interface GridBlockConfig extends BlockConfig {
  type: 'grid';
  columns: number; // 1-12
  rows?: number; // Optional, auto if not specified
  columnGap?: 'none' | 'small' | 'medium' | 'large';
  rowGap?: 'none' | 'small' | 'medium' | 'large';
  alignItems?: 'start' | 'center' | 'end' | 'stretch';
  justifyItems?: 'start' | 'center' | 'end' | 'stretch';
  children: GridChildBlock[];
}

/**
 * Button block configuration
 */
export interface ButtonBlockConfig extends BlockConfig {
  type: 'button';
  text: string;
  variant: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'small' | 'medium' | 'large';
  buttonAlign?: 'left' | 'center' | 'right'; // Alignment of button within the block (when not full width)
  linkType: 'page' | 'url' | 'anchor';
  pageRoute?: string; // Route to another page (e.g., '/about', '/contact')
  externalUrl?: string; // External URL
  anchorId?: string; // Anchor ID for same-page navigation
  openInNewTab?: boolean;
  fullWidth?: boolean;
  icon?: 'none' | 'arrow-right' | 'external-link' | 'download';
  iconPosition?: 'left' | 'right';
}

/**
 * Styling options for blocks
 */
export interface BlockStyling {
  textColor?: string;
  paddingTop?: 'none' | 'small' | 'medium' | 'large';
  paddingBottom?: 'none' | 'small' | 'medium' | 'large';
  marginTop?: 'none' | 'small' | 'medium' | 'large';
  marginBottom?: 'none' | 'small' | 'medium' | 'large';
  customClasses?: string[];
}

/**
 * Styling options for rows (full-width sections)
 */
export interface RowStyling {
  backgroundColor?: string;
  backgroundImage?: string; // Future: background images
  paddingTop?: 'none' | 'small' | 'medium' | 'large';
  paddingBottom?: 'none' | 'small' | 'medium' | 'large';
  fullHeight?: boolean; // Makes row cover full viewport height (100vh)
  verticalAlignment?: 'top' | 'center' | 'bottom'; // Vertical alignment when fullHeight is true
}

/**
 * Type guards for block configurations
 */
export function isHeroBlock(config: BlockConfig): config is HeroBlockConfig {
  return config.type === 'hero';
}

export function isTextContentBlock(config: BlockConfig): config is TextContentBlockConfig {
  return config.type === 'text-content';
}

export function isGalleryBlock(config: BlockConfig): config is GalleryBlockConfig {
  return config.type === 'image-gallery';
}

export function isCTABlock(config: BlockConfig): config is CTABlockConfig {
  return config.type === 'cta';
}

export function isVideoBlock(config: BlockConfig): config is VideoBlockConfig {
  return config.type === 'video';
}

export function isSpacerBlock(config: BlockConfig): config is SpacerBlockConfig {
  return config.type === 'spacer';
}

export function isQuoteBlock(config: BlockConfig): config is QuoteBlockConfig {
  return config.type === 'quote';
}

export function isPricingCardBlock(config: BlockConfig): config is PricingCardBlockConfig {
  return config.type === 'pricing-card';
}

export function isFormBlock(config: BlockConfig): config is FormBlockConfig {
  return config.type === 'form';
}

export function isProcessStepsBlock(config: BlockConfig): config is ProcessStepsBlockConfig {
  return config.type === 'process-steps';
}

export function isGridBlock(config: BlockConfig): config is GridBlockConfig {
  return config.type === 'grid';
}

export function isButtonBlock(config: BlockConfig): config is ButtonBlockConfig {
  return config.type === 'button';
}

/**
 * Factory functions for creating default block configurations
 */
export function createDefaultHeroBlock(): ContentBlock {
  const config: HeroBlockConfig = {
    type: 'hero',
    title: 'Welcome',
    subtitle: 'Add your subtitle here',
    textAlignment: 'center',
    height: 'large',
    buttons: []
  };

  return {
    id: crypto.randomUUID(),
    type: 'hero',
    order: 0,
    columnSpan: 3, // Hero blocks always span full width
    horizontalAlignment: 'left', // Full-width blocks default to left
    isVisible: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    config
  };
}

export function createDefaultTextContentBlock(): ContentBlock {
  const config: TextContentBlockConfig = {
    type: 'text-content',
    heading: 'New Section',
    headingLevel: 'h2',
    content: '<p>Add your content here...</p>',
    columnCount: 1,
    textAlignment: 'left',
    maxWidth: 'large'
  };

  return {
    id: crypto.randomUUID(),
    type: 'text-content',
    order: 0,
    columnSpan: 1, // Text content uses single column for readability (can be adjusted)
    horizontalAlignment: 'left', // 1-column blocks default to left for readability
    isVisible: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    config
  };
}

export function createDefaultGalleryBlock(): ContentBlock {
  const config: GalleryBlockConfig = {
    type: 'image-gallery',
    heading: 'Gallery',
    layout: 'grid',
    columns: 3,
    spacing: 'medium',
    images: [],
    enableLightbox: true
  };

  return {
    id: crypto.randomUUID(),
    type: 'image-gallery',
    order: 0,
    columnSpan: 3, // Galleries need full width to display images properly
    horizontalAlignment: 'left', // Full-width blocks default to left
    isVisible: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    config
  };
}

export function createDefaultCTABlock(): ContentBlock {
  const config: CTABlockConfig = {
    type: 'cta',
    heading: 'Ready to Get Started?',
    message: 'Contact us today to learn more',
    buttons: [],
    backgroundStyle: 'gradient',
    textAlignment: 'center'
  };

  return {
    id: crypto.randomUUID(),
    type: 'cta',
    order: 0,
    columnSpan: 3, // CTA blocks span full width for maximum impact
    horizontalAlignment: 'left', // Full-width blocks default to left
    isVisible: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    config
  };
}

export function createDefaultVideoBlock(): ContentBlock {
  const config: VideoBlockConfig = {
    type: 'video',
    videoUrl: '',
    videoProvider: 'youtube',
    title: 'Video',
    aspectRatio: '16:9',
    autoplay: false,
    loop: false,
    controls: true
  };

  return {
    id: crypto.randomUUID(),
    type: 'video',
    order: 0,
    columnSpan: 2, // Videos look better with 2 columns (medium-large width)
    horizontalAlignment: 'center', // 2-column blocks default to center for visual balance
    isVisible: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    config
  };
}

export function createDefaultSpacerBlock(): ContentBlock {
  const config: SpacerBlockConfig = {
    type: 'spacer',
    height: 'medium'
  };

  return {
    id: crypto.randomUUID(),
    type: 'spacer',
    order: 0,
    columnSpan: 3, // Spacers span full width
    horizontalAlignment: 'left', // Full-width blocks default to left
    isVisible: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    config
  };
}

export function createDefaultQuoteBlock(): ContentBlock {
  const config: QuoteBlockConfig = {
    type: 'quote',
    quote: 'Add your quote here...',
    author: 'Author Name',
    authorTitle: 'Title or Company',
    quoteStyle: 'default',
    alignment: 'center'
  };

  return {
    id: crypto.randomUUID(),
    type: 'quote',
    order: 0,
    columnSpan: 2, // Quotes look best with 2 columns (centered, medium-large width)
    horizontalAlignment: 'center', // 2-column blocks default to center for visual balance
    isVisible: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    config
  };
}

export function createDefaultPricingCardBlock(): ContentBlock {
  const config: PricingCardBlockConfig = {
    type: 'pricing-card',
    packageName: 'Basic Package',
    price: '299',
    packageId: crypto.randomUUID(), // Auto-generated unique ID
    currency: '$',
    description: 'Perfect for getting started',
    features: [
      { id: crypto.randomUUID(), text: 'Feature 1', order: 0 },
      { id: crypto.randomUUID(), text: 'Feature 2', order: 1 },
      { id: crypto.randomUUID(), text: 'Feature 3', order: 2 }
    ],
    buttonText: 'Get Started',
    buttonUrl: '#',
    cardStyle: 'default',
    isHighlighted: false
  };

  return {
    id: crypto.randomUUID(),
    type: 'pricing-card',
    order: 0,
    columnSpan: 1, // Pricing cards are designed to be displayed side-by-side
    horizontalAlignment: 'left', // 1-column blocks default to left for readability
    isVisible: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    config
  };
}

export function createDefaultFormBlock(): ContentBlock {
  const config: FormBlockConfig = {
    type: 'form',
    title: 'Contact Us',
    description: 'Fill out the form below and we\'ll get back to you soon.',
    fields: [
      {
        id: crypto.randomUUID(),
        type: 'text',
        label: 'Name',
        placeholder: 'Your name',
        required: true,
        order: 0
      },
      {
        id: crypto.randomUUID(),
        type: 'email',
        label: 'Email',
        placeholder: 'your@email.com',
        required: true,
        order: 1
      },
      {
        id: crypto.randomUUID(),
        type: 'textarea',
        label: 'Message',
        placeholder: 'Your message',
        required: true,
        order: 2
      }
    ],
    submitButtonText: 'Send Message',
    successMessage: 'Thank you! We\'ll get back to you soon.',
    errorMessage: 'Something went wrong. Please try again.',
    actionType: 'email',
    enableCaptcha: false
  };

  return {
    id: crypto.randomUUID(),
    type: 'form',
    order: 0,
    columnSpan: 2, // Forms benefit from medium-large width for better readability
    horizontalAlignment: 'center', // 2-column blocks default to center for visual balance
    isVisible: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    config
  };
}

export function createDefaultProcessStepsBlock(): ContentBlock {
  const config: ProcessStepsBlockConfig = {
    type: 'process-steps',
    heading: 'Our Process',
    layout: 'horizontal',
    steps: [
      {
        id: crypto.randomUUID(),
        number: 1,
        title: 'Step One',
        description: 'Description for step one',
        order: 0
      },
      {
        id: crypto.randomUUID(),
        number: 2,
        title: 'Step Two',
        description: 'Description for step two',
        order: 1
      },
      {
        id: crypto.randomUUID(),
        number: 3,
        title: 'Step Three',
        description: 'Description for step three',
        order: 2
      }
    ]
  };

  return {
    id: crypto.randomUUID(),
    type: 'process-steps',
    order: 0,
    columnSpan: 3, // Process steps span full width
    horizontalAlignment: 'left',
    isVisible: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    config
  };
}

export function createDefaultGridBlock(): ContentBlock {
  const config: GridBlockConfig = {
    type: 'grid',
    columns: 2,
    columnGap: 'medium',
    rowGap: 'medium',
    alignItems: 'stretch',
    justifyItems: 'stretch',
    children: []
  };

  return {
    id: crypto.randomUUID(),
    type: 'grid',
    order: 0,
    columnSpan: 3, // Grid blocks span full width by default
    horizontalAlignment: 'left',
    isVisible: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    config
  };
}

export function createDefaultButtonBlock(): ContentBlock {
  const config: ButtonBlockConfig = {
    type: 'button',
    text: 'Click Me',
    variant: 'primary',
    size: 'medium',
    buttonAlign: 'center',
    linkType: 'page',
    pageRoute: '/',
    openInNewTab: false,
    fullWidth: false,
    icon: 'none',
    iconPosition: 'right'
  };

  return {
    id: crypto.randomUUID(),
    type: 'button',
    order: 0,
    columnSpan: 1, // Button blocks are typically narrow
    horizontalAlignment: 'center', // Center by default for standalone buttons
    isVisible: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    config
  };
}

/**
 * Helper function to create a new page layout
 */
export function createNewPageLayout(
  tenantId: string,
  pageType: 'core' | 'custom',
  pageSlug: string,
  pageTitle: string
): Omit<PageLayout, 'id'> {
  return {
    tenantId,
    pageType,
    pageSlug,
    pageTitle,
    blocks: [],
    status: 'draft',
    isActive: true,
    version: 1,
    createdAt: new Date(),
    updatedAt: new Date()
  };
}

/**
 * Export a page layout to a portable JSON format
 * Strips tenant-specific data and timestamps
 */
export function exportPageLayout(page: PageLayout): PageExport {
  const exportedBlocks: ExportedBlock[] = page.blocks.map(block => ({
    type: block.type,
    order: block.order,
    gridRow: block.gridRow,
    gridColumn: block.gridColumn,
    columnSpan: block.columnSpan,
    horizontalAlignment: block.horizontalAlignment,
    config: sanitizeBlockConfig(block.config),
    styling: block.styling,
    isVisible: block.isVisible
  }));

  return {
    exportVersion: '1.0',
    exportedAt: new Date().toISOString(),
    page: {
      pageTitle: page.pageTitle,
      pageSlug: page.pageSlug,
      pageType: page.pageType,
      layoutMode: page.layoutMode,
      seo: page.seo,
      theme: page.theme,
      customCSS: page.customCSS,
      rowStyling: page.rowStyling,
      blocks: exportedBlocks
    }
  };
}

/**
 * Sanitize block config to remove any internal IDs that should be regenerated
 * (e.g., feature IDs in pricing cards, field IDs in forms)
 */
function sanitizeBlockConfig(config: BlockConfig): BlockConfig {
  const sanitized = { ...config };

  // For pricing cards, keep feature structure but IDs will be regenerated on import
  // For forms, keep field structure but IDs will be regenerated on import
  // Most configs don't need special handling

  return sanitized;
}

/**
 * Import a page from exported JSON format
 * Generates new IDs and assigns to the specified tenant
 */
export function importPageLayout(
  exportData: PageExport,
  tenantId: string,
  options?: {
    newSlug?: string;
    newTitle?: string;
    asCustomPage?: boolean;
  }
): Omit<PageLayout, 'id'> {
  const now = new Date();

  // Convert exported blocks to full ContentBlocks with new IDs
  const blocks: ContentBlock[] = exportData.page.blocks.map(exportedBlock => {
    const block: ContentBlock = {
      id: crypto.randomUUID(),
      type: exportedBlock.type,
      order: exportedBlock.order,
      config: regenerateBlockConfigIds(exportedBlock.config),
      isVisible: exportedBlock.isVisible,
      createdAt: now,
      updatedAt: now
    };

    // Only add optional properties if they have values
    if (exportedBlock.gridRow !== undefined) block.gridRow = exportedBlock.gridRow;
    if (exportedBlock.gridColumn !== undefined) block.gridColumn = exportedBlock.gridColumn;
    if (exportedBlock.columnSpan !== undefined) block.columnSpan = exportedBlock.columnSpan;
    if (exportedBlock.horizontalAlignment !== undefined) block.horizontalAlignment = exportedBlock.horizontalAlignment;
    if (exportedBlock.styling !== undefined) block.styling = exportedBlock.styling;

    return block;
  });

  // Build the page layout, only including defined properties
  const pageLayout: Omit<PageLayout, 'id'> = {
    tenantId,
    pageType: options?.asCustomPage ? 'custom' : exportData.page.pageType,
    pageSlug: options?.newSlug || exportData.page.pageSlug,
    pageTitle: options?.newTitle || exportData.page.pageTitle,
    blocks,
    layoutMode: exportData.page.layoutMode || 'linear',
    status: 'draft',
    isActive: true,
    version: 1,
    createdAt: now,
    updatedAt: now
  };

  // Only add optional properties if they have values
  if (exportData.page.seo) pageLayout.seo = exportData.page.seo;
  if (exportData.page.theme) pageLayout.theme = exportData.page.theme;
  if (exportData.page.customCSS) pageLayout.customCSS = exportData.page.customCSS;
  if (exportData.page.rowStyling) pageLayout.rowStyling = exportData.page.rowStyling;

  return pageLayout;
}

/**
 * Regenerate internal IDs within block configs
 * (e.g., feature IDs in pricing cards, field IDs in forms, step IDs in process-steps)
 */
function regenerateBlockConfigIds(config: BlockConfig): BlockConfig {
  const newConfig = { ...config };

  // Handle pricing card features
  if (config.type === 'pricing-card' && 'features' in config) {
    const pricingConfig = newConfig as PricingCardBlockConfig;
    pricingConfig.packageId = crypto.randomUUID();
    pricingConfig.features = pricingConfig.features.map(feature => ({
      ...feature,
      id: crypto.randomUUID()
    }));
  }

  // Handle form fields
  if (config.type === 'form' && 'fields' in config) {
    const formConfig = newConfig as FormBlockConfig;
    formConfig.fields = formConfig.fields.map(field => ({
      ...field,
      id: crypto.randomUUID()
    }));
  }

  // Handle process steps
  if (config.type === 'process-steps' && 'steps' in config) {
    const stepsConfig = newConfig as ProcessStepsBlockConfig;
    stepsConfig.steps = stepsConfig.steps.map(step => ({
      ...step,
      id: crypto.randomUUID()
    }));
  }

  // Handle hero buttons
  if (config.type === 'hero' && 'buttons' in config) {
    const heroConfig = newConfig as HeroBlockConfig;
    if (heroConfig.buttons) {
      heroConfig.buttons = heroConfig.buttons.map(button => ({
        ...button,
        id: crypto.randomUUID()
      }));
    }
  }

  // Handle CTA buttons
  if (config.type === 'cta' && 'buttons' in config) {
    const ctaConfig = newConfig as CTABlockConfig;
    if (ctaConfig.buttons) {
      ctaConfig.buttons = ctaConfig.buttons.map(button => ({
        ...button,
        id: crypto.randomUUID()
      }));
    }
  }

  // Handle gallery images
  if (config.type === 'image-gallery' && 'images' in config) {
    const galleryConfig = newConfig as GalleryBlockConfig;
    galleryConfig.images = galleryConfig.images.map(image => ({
      ...image,
      id: crypto.randomUUID()
    }));
  }

  // Handle grid children (GridChildBlock has a 'block' property containing the ContentBlock)
  if (config.type === 'grid' && 'children' in config) {
    const gridConfig = newConfig as GridBlockConfig;
    gridConfig.children = gridConfig.children.map(child => ({
      ...child,
      block: {
        ...child.block,
        id: crypto.randomUUID(),
        config: regenerateBlockConfigIds(child.block.config)
      }
    }));
  }

  return newConfig;
}

/**
 * Validate imported page data
 */
export function validatePageExport(data: unknown): data is PageExport {
  if (!data || typeof data !== 'object') return false;

  const exp = data as PageExport;

  if (exp.exportVersion !== '1.0') return false;
  if (!exp.page) return false;
  if (!exp.page.pageTitle || !exp.page.pageSlug) return false;
  if (!Array.isArray(exp.page.blocks)) return false;

  return true;
}
