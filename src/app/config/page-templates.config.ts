import {
  ContentBlock,
  HeroBlockConfig,
  TextContentBlockConfig,
  GalleryBlockConfig,
  CTABlockConfig,
  QuoteBlockConfig,
  PricingCardBlockConfig,
  FormBlockConfig,
  ProcessStepsBlockConfig,
  SpacerBlockConfig,
  GridBlockConfig,
  GridChildBlock,
  ButtonBlockConfig
} from '../models/page-layout.model';

/**
 * Page Template Definition
 */
export interface PageTemplate {
  id: string;
  name: string;
  description: string;
  category: 'core' | 'custom';
  thumbnail?: string;
  suggestedFor?: string[]; // Suggested page slugs this template works well for
  blocks: TemplateBlock[];
}

/**
 * Block definition within a template (without IDs - they're generated on apply)
 */
export interface TemplateBlock {
  type: string;
  order: number;
  row?: number; // Which row this block should appear in (defaults to order if not specified)
  columnSpan?: 1 | 2 | 3;
  config: any;
}

/**
 * Helper to generate unique IDs
 */
function generateId(): string {
  return crypto.randomUUID();
}

/**
 * Helper to create a GridChildBlock for templates
 */
function createGridChild(
  type: string,
  config: any,
  options?: {
    columnSpan?: number;
    rowSpan?: number;
    gridColumnStart?: number;
    gridRowStart?: number;
  }
): GridChildBlock {
  return {
    block: {
      id: '', // Will be regenerated
      type: type as any,
      order: 0,
      columnSpan: 3,
      horizontalAlignment: 'left',
      isVisible: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      config
    },
    ...options
  };
}

/**
 * Helper to create a ContentBlock from a TemplateBlock
 */
export function createBlockFromTemplate(templateBlock: TemplateBlock, index: number): ContentBlock {
  const config = JSON.parse(JSON.stringify(templateBlock.config));

  // Regenerate IDs for nested items
  if (config.buttons) {
    config.buttons = config.buttons.map((btn: any) => ({ ...btn, id: generateId() }));
  }
  if (config.features) {
    config.features = config.features.map((f: any) => ({ ...f, id: generateId() }));
  }
  if (config.fields) {
    config.fields = config.fields.map((f: any) => ({ ...f, id: generateId() }));
  }
  if (config.steps) {
    config.steps = config.steps.map((s: any) => ({ ...s, id: generateId() }));
  }
  if (config.images) {
    config.images = config.images.map((img: any) => ({ ...img, id: generateId() }));
  }
  if (config.packageId) {
    config.packageId = generateId();
  }
  // Handle grid children
  if (config.children) {
    config.children = config.children.map((child: GridChildBlock) => ({
      ...child,
      block: {
        ...child.block,
        id: generateId(),
        config: regenerateChildConfig(child.block.config)
      }
    }));
  }

  // Determine the row for this block:
  // - Use explicit row if specified in template
  // - Otherwise use the block's order as the row (each block gets its own row)
  const gridRow = templateBlock.row !== undefined ? templateBlock.row : templateBlock.order;

  return {
    id: generateId(),
    type: templateBlock.type as any,
    order: index,
    gridRow, // Assign blocks to logical rows
    columnSpan: templateBlock.columnSpan || 3,
    horizontalAlignment: 'left',
    isVisible: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    config
  };
}

/**
 * Regenerate IDs within child block configs
 */
function regenerateChildConfig(config: any): any {
  const newConfig = { ...config };
  if (newConfig.buttons) {
    newConfig.buttons = newConfig.buttons.map((btn: any) => ({ ...btn, id: generateId() }));
  }
  if (newConfig.features) {
    newConfig.features = newConfig.features.map((f: any) => ({ ...f, id: generateId() }));
  }
  if (newConfig.fields) {
    newConfig.fields = newConfig.fields.map((f: any) => ({ ...f, id: generateId() }));
  }
  if (newConfig.steps) {
    newConfig.steps = newConfig.steps.map((s: any) => ({ ...s, id: generateId() }));
  }
  if (newConfig.images) {
    newConfig.images = newConfig.images.map((img: any) => ({ ...img, id: generateId() }));
  }
  if (newConfig.packageId) {
    newConfig.packageId = generateId();
  }
  return newConfig;
}

/**
 * Apply a template to create blocks
 */
export function applyTemplate(template: PageTemplate): ContentBlock[] {
  return template.blocks.map((block, index) => createBlockFromTemplate(block, index));
}

// =============================================================================
// CORE PAGE TEMPLATES
// =============================================================================

export const homePageTemplate: PageTemplate = {
  id: 'home-classic',
  name: 'Classic Home',
  description: 'A welcoming homepage with hero, about preview, gallery showcase, and call-to-action',
  category: 'core',
  suggestedFor: ['home', ''],
  blocks: [
    {
      type: 'hero',
      order: 0,
      config: {
        type: 'hero',
        title: 'Capturing Your Most Precious Moments',
        subtitle: 'Professional photography services for weddings, portraits, and special events',
        textAlignment: 'center',
        height: 'fullscreen',
        overlayOpacity: 0.4,
        buttons: [
          { id: '', text: 'View Portfolio', url: '/gallery', style: 'primary' },
          { id: '', text: 'Book a Session', url: '/contact', style: 'outline' }
        ]
      } as HeroBlockConfig
    },
    {
      type: 'text-content',
      order: 1,
      config: {
        type: 'text-content',
        heading: 'Welcome to Our Studio',
        headingLevel: 'h2',
        content: '<p>We are passionate about telling your story through stunning imagery. With years of experience and a keen eye for detail, we specialize in capturing authentic moments that you\'ll treasure forever.</p><p>Whether it\'s your wedding day, a family portrait, or a corporate event, we bring creativity and professionalism to every shoot.</p>',
        textAlignment: 'center',
        maxWidth: 'medium'
      } as TextContentBlockConfig
    },
    {
      type: 'image-gallery',
      order: 2,
      config: {
        type: 'image-gallery',
        heading: 'Featured Work',
        layout: 'grid',
        columns: 3,
        spacing: 'medium',
        borderRadius: 'medium',
        aspectRatio: 'square',
        images: [],
        enableLightbox: true
      } as GalleryBlockConfig
    },
    {
      type: 'cta',
      order: 3,
      config: {
        type: 'cta',
        heading: 'Ready to Create Something Beautiful?',
        message: 'Let\'s discuss your vision and create lasting memories together.',
        backgroundStyle: 'gradient',
        textAlignment: 'center',
        buttons: [
          { id: '', text: 'Get in Touch', url: '/contact', style: 'primary' }
        ]
      } as CTABlockConfig
    }
  ]
};

export const homeMinimalTemplate: PageTemplate = {
  id: 'home-minimal',
  name: 'Minimal Home',
  description: 'A clean, minimal homepage focusing on imagery with subtle text',
  category: 'core',
  suggestedFor: ['home', ''],
  blocks: [
    {
      type: 'hero',
      order: 0,
      config: {
        type: 'hero',
        title: 'Your Story, Beautifully Told',
        subtitle: '',
        textAlignment: 'center',
        height: 'fullscreen',
        overlayOpacity: 0.2,
        buttons: []
      } as HeroBlockConfig
    },
    {
      type: 'spacer',
      order: 1,
      config: {
        type: 'spacer',
        height: 'large'
      } as SpacerBlockConfig
    },
    {
      type: 'image-gallery',
      order: 2,
      config: {
        type: 'image-gallery',
        layout: 'masonry',
        columns: 3,
        spacing: 'small',
        borderRadius: 'none',
        aspectRatio: 'auto',
        images: [],
        enableLightbox: true
      } as GalleryBlockConfig
    }
  ]
};

export const homeEditorialTemplate: PageTemplate = {
  id: 'home-editorial',
  name: 'Editorial Home',
  description: 'Magazine-style layout with asymmetric grids and featured content sections',
  category: 'core',
  suggestedFor: ['home', ''],
  blocks: [
    {
      type: 'hero',
      order: 0,
      config: {
        type: 'hero',
        title: 'Visual Storytelling',
        subtitle: 'Where moments become memories',
        textAlignment: 'left',
        height: 'large',
        overlayOpacity: 0.3,
        buttons: [
          { id: '', text: 'Explore Work', url: '/gallery', style: 'primary' }
        ]
      } as HeroBlockConfig
    },
    {
      type: 'grid',
      order: 1,
      config: {
        type: 'grid',
        columns: 3,
        columnGap: 'large',
        rowGap: 'medium',
        alignItems: 'center',
        children: [
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'The Art of Photography',
            headingLevel: 'h2',
            content: '<p>We believe every photograph should tell a story. Our approach combines technical excellence with artistic vision, creating images that resonate with emotion and authenticity.</p><p>From intimate moments to grand celebrations, we capture the essence of your most meaningful experiences.</p>',
            textAlignment: 'left',
            maxWidth: 'full'
          }, { columnSpan: 2 }),
          createGridChild('image-gallery', {
            type: 'image-gallery',
            layout: 'single',
            borderRadius: 'medium',
            aspectRatio: 'portrait',
            images: [],
            enableLightbox: true
          }, { columnSpan: 1, rowSpan: 2 }),
          createGridChild('quote', {
            type: 'quote',
            quote: 'Photography is the art of frozen time... the ability to store emotion and feelings within a frame.',
            author: 'Meshack Otieno',
            quoteStyle: 'bordered',
            alignment: 'left'
          }, { columnSpan: 2 })
        ]
      } as GridBlockConfig
    },
    {
      type: 'spacer',
      order: 2,
      config: {
        type: 'spacer',
        height: 'large'
      } as SpacerBlockConfig
    },
    {
      type: 'text-content',
      order: 3,
      config: {
        type: 'text-content',
        heading: 'Featured Collections',
        headingLevel: 'h2',
        content: '',
        textAlignment: 'center',
        maxWidth: 'medium'
      } as TextContentBlockConfig
    },
    {
      type: 'grid',
      order: 4,
      config: {
        type: 'grid',
        columns: 4,
        columnGap: 'medium',
        rowGap: 'medium',
        children: [
          createGridChild('image-gallery', {
            type: 'image-gallery',
            heading: 'Weddings',
            layout: 'single',
            borderRadius: 'small',
            aspectRatio: 'portrait-tall',
            images: [],
            enableLightbox: true
          }, { columnSpan: 2, rowSpan: 2 }),
          createGridChild('image-gallery', {
            type: 'image-gallery',
            heading: 'Portraits',
            layout: 'single',
            borderRadius: 'small',
            aspectRatio: 'square',
            images: [],
            enableLightbox: true
          }, { columnSpan: 1 }),
          createGridChild('image-gallery', {
            type: 'image-gallery',
            heading: 'Events',
            layout: 'single',
            borderRadius: 'small',
            aspectRatio: 'square',
            images: [],
            enableLightbox: true
          }, { columnSpan: 1 }),
          createGridChild('image-gallery', {
            type: 'image-gallery',
            heading: 'Lifestyle',
            layout: 'single',
            borderRadius: 'small',
            aspectRatio: 'landscape',
            images: [],
            enableLightbox: true
          }, { columnSpan: 2 })
        ]
      } as GridBlockConfig
    },
    {
      type: 'cta',
      order: 5,
      config: {
        type: 'cta',
        heading: 'Let\'s Create Together',
        message: 'Ready to capture your story? Get in touch to discuss your vision.',
        backgroundStyle: 'gradient',
        textAlignment: 'center',
        buttons: [
          { id: '', text: 'Start a Conversation', url: '/contact', style: 'primary' }
        ]
      } as CTABlockConfig
    }
  ]
};

export const aboutPageTemplate: PageTemplate = {
  id: 'about-story',
  name: 'About - Story Focus',
  description: 'Tell your story with a hero, biography, and testimonials',
  category: 'core',
  suggestedFor: ['about'],
  blocks: [
    {
      type: 'hero',
      order: 0,
      config: {
        type: 'hero',
        title: 'About Us',
        subtitle: 'The story behind the lens',
        textAlignment: 'center',
        height: 'medium',
        overlayOpacity: 0.5,
        buttons: []
      } as HeroBlockConfig
    },
    {
      type: 'grid',
      order: 1,
      config: {
        type: 'grid',
        columns: 5,
        columnGap: 'large',
        rowGap: 'medium',
        alignItems: 'center',
        children: [
          createGridChild('image-gallery', {
            type: 'image-gallery',
            layout: 'single',
            borderRadius: 'medium',
            aspectRatio: 'portrait',
            images: [],
            enableLightbox: false
          }, { columnSpan: 2 }),
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'Hello, I\'m Your Photographer',
            headingLevel: 'h2',
            content: '<p>Photography has always been more than just a profession for me—it\'s my passion and my way of connecting with the world. Every image I capture tells a unique story, and I\'m honored to be part of yours.</p><p>With a background in fine arts and years of experience in portrait and event photography, I bring both technical expertise and artistic vision to every project.</p><p>When I\'m not behind the camera, you\'ll find me exploring new locations, experimenting with lighting techniques, or spending time with my family.</p>',
            textAlignment: 'left',
            maxWidth: 'full'
          }, { columnSpan: 3 })
        ]
      } as GridBlockConfig
    },
    {
      type: 'quote',
      order: 2,
      config: {
        type: 'quote',
        quote: 'Photography is the story I fail to put into words.',
        author: 'Destin Sparks',
        quoteStyle: 'highlighted',
        alignment: 'center'
      } as QuoteBlockConfig
    },
    {
      type: 'grid',
      order: 3,
      config: {
        type: 'grid',
        columns: 3,
        columnGap: 'large',
        rowGap: 'medium',
        children: [
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'My Approach',
            headingLevel: 'h3',
            content: '<p>I believe in creating a relaxed, enjoyable experience. My approach combines candid moments with thoughtfully composed shots.</p>',
            textAlignment: 'center',
            cardStyle: true,
            cardBackground: 'rgba(139, 92, 246, 0.08)',
            cardBorderColor: 'rgba(139, 92, 246, 0.2)',
            cardBorderWidth: '1px',
            cardBorderRadius: '16px',
            cardPadding: '2rem'
          }, { columnSpan: 1 }),
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'My Style',
            headingLevel: 'h3',
            content: '<p>Natural light, authentic emotions, and timeless compositions. I capture real moments, not posed perfection.</p>',
            textAlignment: 'center',
            cardStyle: true,
            cardBackground: 'rgba(139, 92, 246, 0.08)',
            cardBorderColor: 'rgba(139, 92, 246, 0.2)',
            cardBorderWidth: '1px',
            cardBorderRadius: '16px',
            cardPadding: '2rem'
          }, { columnSpan: 1 }),
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'My Promise',
            headingLevel: 'h3',
            content: '<p>Every client receives my full attention and dedication. Your story deserves nothing less than exceptional.</p>',
            textAlignment: 'center',
            cardStyle: true,
            cardBackground: 'rgba(139, 92, 246, 0.08)',
            cardBorderColor: 'rgba(139, 92, 246, 0.2)',
            cardBorderWidth: '1px',
            cardBorderRadius: '16px',
            cardPadding: '2rem'
          }, { columnSpan: 1 })
        ]
      } as GridBlockConfig
    },
    {
      type: 'cta',
      order: 4,
      config: {
        type: 'cta',
        heading: 'Let\'s Work Together',
        message: 'I\'d love to hear about your project and discuss how I can help.',
        backgroundStyle: 'gradient',
        textAlignment: 'center',
        buttons: [
          { id: '', text: 'Contact Me', url: '/contact', style: 'primary' }
        ]
      } as CTABlockConfig
    }
  ]
};

export const packagesPageTemplate: PageTemplate = {
  id: 'packages-pricing',
  name: 'Packages & Pricing',
  description: 'Showcase your photography packages with pricing cards and comparison',
  category: 'core',
  suggestedFor: ['packages', 'pricing'],
  blocks: [
    {
      type: 'hero',
      order: 0,
      config: {
        type: 'hero',
        title: 'Investment in Memories',
        subtitle: 'Packages designed for every milestone',
        textAlignment: 'center',
        height: 'small',
        overlayOpacity: 0.5,
        buttons: []
      } as HeroBlockConfig
    },
    {
      type: 'text-content',
      order: 1,
      config: {
        type: 'text-content',
        heading: 'Transparent Pricing',
        headingLevel: 'h2',
        content: '<p>Each package is designed to provide exceptional value while ensuring you receive beautiful, professionally edited images. All packages include a pre-session consultation and online gallery delivery.</p>',
        textAlignment: 'center',
        maxWidth: 'medium'
      } as TextContentBlockConfig
    },
    {
      type: 'grid',
      order: 2,
      config: {
        type: 'grid',
        columns: 3,
        columnGap: 'medium',
        rowGap: 'medium',
        alignItems: 'stretch',
        children: [
          createGridChild('pricing-card', {
            type: 'pricing-card',
            packageName: 'Essential',
            category: 'Portrait Session',
            duration: '1 Hour',
            price: '299',
            packageId: '',
            currency: '$',
            description: 'Perfect for individuals or couples',
            features: [
              { id: '', text: '1 hour session', order: 0 },
              { id: '', text: '20 edited digital images', order: 1 },
              { id: '', text: 'Online gallery', order: 2 },
              { id: '', text: '1 location', order: 3 }
            ],
            buttonText: 'Book Now',
            buttonUrl: '/contact',
            cardStyle: 'default'
          }, { columnSpan: 1 }),
          createGridChild('pricing-card', {
            type: 'pricing-card',
            packageName: 'Premium',
            category: 'Portrait Session',
            duration: '2 Hours',
            price: '499',
            packageId: '',
            currency: '$',
            description: 'Ideal for families or extended sessions',
            features: [
              { id: '', text: '2 hour session', order: 0 },
              { id: '', text: '40 edited digital images', order: 1 },
              { id: '', text: 'Online gallery', order: 2 },
              { id: '', text: '2 locations', order: 3 },
              { id: '', text: 'Outfit change included', order: 4 }
            ],
            buttonText: 'Book Now',
            buttonUrl: '/contact',
            badge: 'Most Popular',
            isHighlighted: true,
            cardStyle: 'highlighted'
          }, { columnSpan: 1 }),
          createGridChild('pricing-card', {
            type: 'pricing-card',
            packageName: 'Luxury',
            category: 'Portrait Session',
            duration: 'Half Day',
            price: '899',
            packageId: '',
            currency: '$',
            description: 'The ultimate portrait experience',
            features: [
              { id: '', text: '4 hour session', order: 0 },
              { id: '', text: '80 edited digital images', order: 1 },
              { id: '', text: 'Online gallery', order: 2 },
              { id: '', text: 'Multiple locations', order: 3 },
              { id: '', text: 'Multiple outfit changes', order: 4 },
              { id: '', text: 'Print credit included', order: 5 }
            ],
            buttonText: 'Book Now',
            buttonUrl: '/contact',
            cardStyle: 'default'
          }, { columnSpan: 1 })
        ]
      } as GridBlockConfig
    },
    {
      type: 'spacer',
      order: 3,
      config: {
        type: 'spacer',
        height: 'large'
      } as SpacerBlockConfig
    },
    {
      type: 'grid',
      order: 4,
      config: {
        type: 'grid',
        columns: 2,
        columnGap: 'large',
        rowGap: 'medium',
        alignItems: 'center',
        children: [
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'What\'s Included',
            headingLevel: 'h3',
            content: '<p><strong>Pre-Session Planning</strong><br/>Consultation to discuss your vision, locations, and styling</p><p><strong>Professional Editing</strong><br/>Each image is carefully retouched and color-corrected</p><p><strong>Private Online Gallery</strong><br/>View, download, and share your images easily</p><p><strong>Print Release</strong><br/>Full rights to print your images anywhere</p>',
            textAlignment: 'left',
            maxWidth: 'full'
          }, { columnSpan: 1 }),
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'Add-Ons Available',
            headingLevel: 'h3',
            content: '<p><strong>Additional Hour</strong> — $150<br/>Extend your session for more variety</p><p><strong>Rush Delivery</strong> — $100<br/>Receive images within 48 hours</p><p><strong>Premium Album</strong> — $350+<br/>Beautifully crafted photo albums</p><p><strong>Canvas Prints</strong> — Starting at $75<br/>Gallery-ready wall art</p>',
            textAlignment: 'left',
            maxWidth: 'full'
          }, { columnSpan: 1 })
        ]
      } as GridBlockConfig
    },
    {
      type: 'cta',
      order: 5,
      config: {
        type: 'cta',
        heading: 'Custom Packages Available',
        message: 'Don\'t see exactly what you need? I\'m happy to create a custom package tailored to your specific requirements.',
        backgroundStyle: 'gradient',
        textAlignment: 'center',
        buttons: [
          { id: '', text: 'Discuss Custom Package', url: '/contact', style: 'primary' }
        ]
      } as CTABlockConfig
    }
  ]
};

export const contactPageTemplate: PageTemplate = {
  id: 'contact-form',
  name: 'Contact Page',
  description: 'A contact page with form, info cards, and FAQ',
  category: 'core',
  suggestedFor: ['contact'],
  blocks: [
    {
      type: 'hero',
      order: 0,
      config: {
        type: 'hero',
        title: 'Let\'s Connect',
        subtitle: 'I\'d love to hear about your vision',
        textAlignment: 'center',
        height: 'small',
        overlayOpacity: 0.5,
        buttons: []
      } as HeroBlockConfig
    },
    {
      type: 'grid',
      order: 1,
      config: {
        type: 'grid',
        columns: 5,
        columnGap: 'large',
        rowGap: 'medium',
        alignItems: 'start',
        children: [
          createGridChild('form', {
            type: 'form',
            title: 'Send a Message',
            description: 'Fill out the form and I\'ll get back to you within 24 hours.',
            fields: [
              { id: '', type: 'text', label: 'Name', placeholder: 'Your full name', required: true, order: 0 },
              { id: '', type: 'email', label: 'Email', placeholder: 'your@email.com', required: true, order: 1 },
              { id: '', type: 'tel', label: 'Phone', placeholder: '(555) 123-4567', required: false, order: 2 },
              { id: '', type: 'select', label: 'Service Interested In', required: true, order: 3, options: ['Portrait Session', 'Wedding Photography', 'Event Coverage', 'Commercial/Product', 'Other'] },
              { id: '', type: 'textarea', label: 'Tell Me About Your Project', placeholder: 'Share details about your vision, timeline, and any questions...', required: true, order: 4 }
            ],
            submitButtonText: 'Send Message',
            successMessage: 'Thank you for reaching out! I\'ll get back to you within 24 hours.',
            errorMessage: 'Something went wrong. Please try again or email me directly.',
            actionType: 'email'
          }, { columnSpan: 3 }),
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'Quick Info',
            headingLevel: 'h3',
            content: '<p><strong>Based In</strong><br/>San Francisco Bay Area</p><p><strong>Available For</strong><br/>Travel Worldwide</p><p><strong>Response Time</strong><br/>Within 24 hours</p><p><strong>Best For</strong><br/>Weddings, Portraits, Events</p>',
            textAlignment: 'left',
            maxWidth: 'full',
            cardStyle: true,
            cardBackground: 'rgba(139, 92, 246, 0.08)',
            cardBorderColor: 'rgba(139, 92, 246, 0.2)',
            cardBorderWidth: '1px',
            cardBorderRadius: '16px',
            cardPadding: '2rem'
          }, { columnSpan: 2 })
        ]
      } as GridBlockConfig
    },
    {
      type: 'spacer',
      order: 2,
      config: {
        type: 'spacer',
        height: 'large'
      } as SpacerBlockConfig
    },
    {
      type: 'text-content',
      order: 3,
      config: {
        type: 'text-content',
        heading: 'Frequently Asked Questions',
        headingLevel: 'h2',
        content: '',
        textAlignment: 'center',
        maxWidth: 'medium'
      } as TextContentBlockConfig
    },
    {
      type: 'grid',
      order: 4,
      config: {
        type: 'grid',
        columns: 2,
        columnGap: 'large',
        rowGap: 'medium',
        children: [
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'How far in advance should I book?',
            headingLevel: 'h4',
            content: '<p>For portrait sessions, 2-4 weeks is ideal. For weddings, I recommend booking 6-12 months in advance to ensure availability for your date.</p>',
            textAlignment: 'left',
            maxWidth: 'full'
          }, { columnSpan: 1 }),
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'What should I wear?',
            headingLevel: 'h4',
            content: '<p>I provide a detailed style guide upon booking! Generally, solid colors and timeless styles photograph best. Avoid busy patterns and logos.</p>',
            textAlignment: 'left',
            maxWidth: 'full'
          }, { columnSpan: 1 }),
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'When will I receive my photos?',
            headingLevel: 'h4',
            content: '<p>Portrait sessions are delivered within 2 weeks. Weddings and larger events take 4-6 weeks for full gallery delivery.</p>',
            textAlignment: 'left',
            maxWidth: 'full'
          }, { columnSpan: 1 }),
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'Do you travel?',
            headingLevel: 'h4',
            content: '<p>Absolutely! I\'m available for destination sessions worldwide. Travel fees vary by location—reach out for a custom quote.</p>',
            textAlignment: 'left',
            maxWidth: 'full'
          }, { columnSpan: 1 })
        ]
      } as GridBlockConfig
    }
  ]
};

export const galleryPageTemplate: PageTemplate = {
  id: 'gallery-showcase',
  name: 'Gallery Showcase',
  description: 'A dedicated gallery page to showcase your portfolio',
  category: 'core',
  suggestedFor: ['gallery', 'portfolio', 'work'],
  blocks: [
    {
      type: 'hero',
      order: 0,
      config: {
        type: 'hero',
        title: 'Portfolio',
        subtitle: 'A collection of moments worth remembering',
        textAlignment: 'center',
        height: 'medium',
        overlayOpacity: 0.5,
        buttons: []
      } as HeroBlockConfig
    },
    {
      type: 'image-gallery',
      order: 1,
      config: {
        type: 'image-gallery',
        layout: 'masonry',
        columns: 4,
        spacing: 'small',
        borderRadius: 'small',
        aspectRatio: 'auto',
        images: [],
        enableLightbox: true
      } as GalleryBlockConfig
    },
    {
      type: 'cta',
      order: 2,
      config: {
        type: 'cta',
        heading: 'Like What You See?',
        message: 'Let\'s create something beautiful together.',
        backgroundStyle: 'gradient',
        textAlignment: 'center',
        buttons: [
          { id: '', text: 'Book Your Session', url: '/contact', style: 'primary' }
        ]
      } as CTABlockConfig
    }
  ]
};

export const galleryCategorizedTemplate: PageTemplate = {
  id: 'gallery-categorized',
  name: 'Categorized Gallery',
  description: 'Gallery organized by photography categories with featured sections',
  category: 'core',
  suggestedFor: ['gallery', 'portfolio', 'work'],
  blocks: [
    {
      type: 'hero',
      order: 0,
      config: {
        type: 'hero',
        title: 'Our Work',
        subtitle: 'Browse by category',
        textAlignment: 'center',
        height: 'small',
        overlayOpacity: 0.4,
        buttons: []
      } as HeroBlockConfig
    },
    {
      type: 'grid',
      order: 1,
      config: {
        type: 'grid',
        columns: 6,
        columnGap: 'medium',
        rowGap: 'large',
        children: [
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'Weddings',
            headingLevel: 'h2',
            content: '<p>Love stories captured in their most beautiful moments.</p>',
            textAlignment: 'left',
            maxWidth: 'full'
          }, { columnSpan: 2 }),
          createGridChild('image-gallery', {
            type: 'image-gallery',
            layout: 'grid',
            columns: 3,
            spacing: 'small',
            borderRadius: 'small',
            aspectRatio: 'landscape',
            images: [],
            enableLightbox: true
          }, { columnSpan: 4 }),
          createGridChild('image-gallery', {
            type: 'image-gallery',
            layout: 'grid',
            columns: 3,
            spacing: 'small',
            borderRadius: 'small',
            aspectRatio: 'portrait',
            images: [],
            enableLightbox: true
          }, { columnSpan: 4 }),
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'Portraits',
            headingLevel: 'h2',
            content: '<p>Individuals, families, and couples in their authentic light.</p>',
            textAlignment: 'right',
            maxWidth: 'full'
          }, { columnSpan: 2 }),
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'Events',
            headingLevel: 'h2',
            content: '<p>Corporate gatherings, celebrations, and special occasions.</p>',
            textAlignment: 'left',
            maxWidth: 'full'
          }, { columnSpan: 2 }),
          createGridChild('image-gallery', {
            type: 'image-gallery',
            layout: 'grid',
            columns: 2,
            spacing: 'small',
            borderRadius: 'small',
            aspectRatio: 'square',
            images: [],
            enableLightbox: true
          }, { columnSpan: 4 })
        ]
      } as GridBlockConfig
    },
    {
      type: 'cta',
      order: 2,
      config: {
        type: 'cta',
        heading: 'Ready to Create Your Own Gallery?',
        message: 'Every collection begins with a conversation.',
        backgroundStyle: 'gradient',
        textAlignment: 'center',
        buttons: [
          { id: '', text: 'Get in Touch', url: '/contact', style: 'primary' },
          { id: '', text: 'View Packages', url: '/packages', style: 'secondary' }
        ]
      } as CTABlockConfig
    }
  ]
};

// =============================================================================
// CUSTOM PAGE TEMPLATES
// =============================================================================

export const servicesPageTemplate: PageTemplate = {
  id: 'services-detailed',
  name: 'Services Overview',
  description: 'Detail your photography services with visual grids and process steps',
  category: 'custom',
  suggestedFor: ['services', 'what-we-do'],
  blocks: [
    {
      type: 'hero',
      order: 0,
      config: {
        type: 'hero',
        title: 'What We Offer',
        subtitle: 'Professional photography for every milestone',
        textAlignment: 'center',
        height: 'medium',
        overlayOpacity: 0.5,
        buttons: []
      } as HeroBlockConfig
    },
    {
      type: 'text-content',
      order: 1,
      config: {
        type: 'text-content',
        heading: 'Photography Services',
        headingLevel: 'h2',
        content: '<p>From intimate portraits to grand celebrations, we offer a range of photography services designed to capture your most important moments with artistry and authenticity.</p>',
        textAlignment: 'center',
        maxWidth: 'medium'
      } as TextContentBlockConfig
    },
    {
      type: 'grid',
      order: 2,
      config: {
        type: 'grid',
        columns: 3,
        columnGap: 'large',
        rowGap: 'large',
        children: [
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'Portrait Photography',
            headingLevel: 'h3',
            content: '<p>Individual, couple, and family portraits in studio or on location. We create timeless images that reflect your unique personality and connections.</p>',
            textAlignment: 'center',
            cardStyle: true,
            cardBackground: 'rgba(139, 92, 246, 0.08)',
            cardBorderColor: 'rgba(139, 92, 246, 0.2)',
            cardBorderWidth: '1px',
            cardBorderRadius: '16px',
            cardPadding: '2rem'
          }, { columnSpan: 1 }),
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'Wedding Photography',
            headingLevel: 'h3',
            content: '<p>Full-day wedding coverage capturing every precious moment from preparation to reception. Your love story, beautifully documented for generations.</p>',
            textAlignment: 'center',
            cardStyle: true,
            cardBackground: 'rgba(139, 92, 246, 0.08)',
            cardBorderColor: 'rgba(139, 92, 246, 0.2)',
            cardBorderWidth: '1px',
            cardBorderRadius: '16px',
            cardPadding: '2rem'
          }, { columnSpan: 1 }),
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'Event Coverage',
            headingLevel: 'h3',
            content: '<p>Corporate events, parties, and special occasions. Professional documentation that captures the energy and emotion of your gathering.</p>',
            textAlignment: 'center',
            cardStyle: true,
            cardBackground: 'rgba(139, 92, 246, 0.08)',
            cardBorderColor: 'rgba(139, 92, 246, 0.2)',
            cardBorderWidth: '1px',
            cardBorderRadius: '16px',
            cardPadding: '2rem'
          }, { columnSpan: 1 }),
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'Branding & Headshots',
            headingLevel: 'h3',
            content: '<p>Professional headshots and personal branding sessions. Make a strong first impression with polished, confident imagery for your business.</p>',
            textAlignment: 'center',
            cardStyle: true,
            cardBackground: 'rgba(139, 92, 246, 0.08)',
            cardBorderColor: 'rgba(139, 92, 246, 0.2)',
            cardBorderWidth: '1px',
            cardBorderRadius: '16px',
            cardPadding: '2rem'
          }, { columnSpan: 1 }),
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'Product Photography',
            headingLevel: 'h3',
            content: '<p>E-commerce and catalog photography. Showcase your products with clean, professional images that drive sales and build brand trust.</p>',
            textAlignment: 'center',
            cardStyle: true,
            cardBackground: 'rgba(139, 92, 246, 0.08)',
            cardBorderColor: 'rgba(139, 92, 246, 0.2)',
            cardBorderWidth: '1px',
            cardBorderRadius: '16px',
            cardPadding: '2rem'
          }, { columnSpan: 1 }),
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'Custom Projects',
            headingLevel: 'h3',
            content: '<p>Have something unique in mind? Let\'s collaborate on a custom project tailored to your specific vision and creative goals.</p>',
            textAlignment: 'center',
            cardStyle: true,
            cardBackground: 'rgba(139, 92, 246, 0.08)',
            cardBorderColor: 'rgba(139, 92, 246, 0.2)',
            cardBorderWidth: '1px',
            cardBorderRadius: '16px',
            cardPadding: '2rem'
          }, { columnSpan: 1 })
        ]
      } as GridBlockConfig
    },
    {
      type: 'spacer',
      order: 3,
      config: {
        type: 'spacer',
        height: 'large'
      } as SpacerBlockConfig
    },
    {
      type: 'process-steps',
      order: 4,
      config: {
        type: 'process-steps',
        heading: 'How It Works',
        layout: 'horizontal',
        steps: [
          { id: '', number: 1, title: 'Consultation', description: 'We discuss your vision, preferences, and the details of your session.', order: 0 },
          { id: '', number: 2, title: 'The Session', description: 'Relax and enjoy while we capture beautiful, authentic moments.', order: 1 },
          { id: '', number: 3, title: 'Editing', description: 'Each image is carefully edited to ensure stunning results.', order: 2 },
          { id: '', number: 4, title: 'Delivery', description: 'Receive your images via online gallery within 2 weeks.', order: 3 }
        ]
      } as ProcessStepsBlockConfig
    },
    {
      type: 'cta',
      order: 5,
      config: {
        type: 'cta',
        heading: 'Ready to Book?',
        message: 'Contact us to schedule your session or learn more about our services.',
        backgroundStyle: 'gradient',
        textAlignment: 'center',
        buttons: [
          { id: '', text: 'View Pricing', url: '/packages', style: 'primary' },
          { id: '', text: 'Contact Us', url: '/contact', style: 'secondary' }
        ]
      } as CTABlockConfig
    }
  ]
};

export const testimonialsPageTemplate: PageTemplate = {
  id: 'testimonials',
  name: 'Testimonials',
  description: 'Showcase client reviews with featured stories and social proof',
  category: 'custom',
  suggestedFor: ['testimonials', 'reviews', 'kind-words'],
  blocks: [
    {
      type: 'hero',
      order: 0,
      config: {
        type: 'hero',
        title: 'Kind Words',
        subtitle: 'Stories from the clients we\'ve been honored to work with',
        textAlignment: 'center',
        height: 'small',
        overlayOpacity: 0.5,
        buttons: []
      } as HeroBlockConfig
    },
    {
      type: 'quote',
      order: 1,
      config: {
        type: 'quote',
        quote: 'Working with this studio was an absolute dream. They captured our wedding day so beautifully, and we couldn\'t be happier with the results. Every photo tells our story!',
        author: 'Sarah & Michael',
        authorTitle: 'Wedding Clients',
        quoteStyle: 'highlighted',
        alignment: 'center'
      } as QuoteBlockConfig
    },
    {
      type: 'grid',
      order: 2,
      config: {
        type: 'grid',
        columns: 2,
        columnGap: 'large',
        rowGap: 'large',
        children: [
          createGridChild('quote', {
            type: 'quote',
            quote: 'The family portraits exceeded our expectations. The photographer made everyone feel comfortable, even our shy toddler! We\'ll treasure these photos forever.',
            author: 'The Johnson Family',
            authorTitle: 'Family Portrait Session',
            quoteStyle: 'bordered',
            alignment: 'left'
          }, { columnSpan: 1 }),
          createGridChild('quote', {
            type: 'quote',
            quote: 'Professional, creative, and a joy to work with. Our corporate headshots turned out amazing and really capture our team\'s personality.',
            author: 'Amanda Chen',
            authorTitle: 'CEO, Tech Startup',
            quoteStyle: 'bordered',
            alignment: 'left'
          }, { columnSpan: 1 }),
          createGridChild('quote', {
            type: 'quote',
            quote: 'I was nervous about having professional photos taken, but they put me completely at ease. The results speak for themselves—I\'ve never looked better!',
            author: 'David Martinez',
            authorTitle: 'Personal Branding Client',
            quoteStyle: 'bordered',
            alignment: 'left'
          }, { columnSpan: 1 }),
          createGridChild('quote', {
            type: 'quote',
            quote: 'From the initial consultation to the final gallery delivery, every step was seamless. The attention to detail in both the shoot and editing is remarkable.',
            author: 'Jennifer & Tom',
            authorTitle: 'Engagement Session',
            quoteStyle: 'bordered',
            alignment: 'left'
          }, { columnSpan: 1 })
        ]
      } as GridBlockConfig
    },
    {
      type: 'spacer',
      order: 3,
      config: {
        type: 'spacer',
        height: 'large'
      } as SpacerBlockConfig
    },
    {
      type: 'grid',
      order: 4,
      config: {
        type: 'grid',
        columns: 3,
        columnGap: 'large',
        rowGap: 'medium',
        alignItems: 'center',
        children: [
          createGridChild('text-content', {
            type: 'text-content',
            heading: '500+',
            headingLevel: 'h2',
            content: '<p>Happy Clients</p>',
            textAlignment: 'center',
            maxWidth: 'full'
          }, { columnSpan: 1 }),
          createGridChild('text-content', {
            type: 'text-content',
            heading: '5.0',
            headingLevel: 'h2',
            content: '<p>Average Rating</p>',
            textAlignment: 'center',
            maxWidth: 'full'
          }, { columnSpan: 1 }),
          createGridChild('text-content', {
            type: 'text-content',
            heading: '8+',
            headingLevel: 'h2',
            content: '<p>Years Experience</p>',
            textAlignment: 'center',
            maxWidth: 'full'
          }, { columnSpan: 1 })
        ]
      } as GridBlockConfig
    },
    {
      type: 'cta',
      order: 5,
      config: {
        type: 'cta',
        heading: 'Join Our Happy Clients',
        message: 'Let us create beautiful memories for you too.',
        backgroundStyle: 'gradient',
        textAlignment: 'center',
        buttons: [
          { id: '', text: 'Book Your Session', url: '/contact', style: 'primary' }
        ]
      } as CTABlockConfig
    }
  ]
};

export const faqPageTemplate: PageTemplate = {
  id: 'faq',
  name: 'FAQ Page',
  description: 'Frequently asked questions organized in categories',
  category: 'custom',
  suggestedFor: ['faq', 'frequently-asked-questions', 'questions'],
  blocks: [
    {
      type: 'hero',
      order: 0,
      config: {
        type: 'hero',
        title: 'Frequently Asked Questions',
        subtitle: 'Everything you need to know',
        textAlignment: 'center',
        height: 'small',
        overlayOpacity: 0.5,
        buttons: []
      } as HeroBlockConfig
    },
    {
      type: 'grid',
      order: 1,
      config: {
        type: 'grid',
        columns: 2,
        columnGap: 'large',
        rowGap: 'large',
        children: [
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'Booking & Sessions',
            headingLevel: 'h2',
            content: '<p><strong>How far in advance should I book?</strong><br/>We recommend booking 2-4 weeks in advance for portrait sessions and 6-12 months for weddings to ensure availability.</p><p><strong>What should I wear to my session?</strong><br/>We provide a style guide upon booking! Generally, solid colors and timeless styles photograph best. Avoid busy patterns and logos.</p><p><strong>Can I bring props or pets?</strong><br/>Absolutely! We love incorporating meaningful items and furry family members into your session.</p><p><strong>What if it rains?</strong><br/>We monitor the weather closely and will reschedule outdoor sessions if needed at no extra charge.</p>',
            textAlignment: 'left',
            maxWidth: 'full',
            cardStyle: true,
            cardBackground: 'rgba(139, 92, 246, 0.05)',
            cardBorderColor: 'rgba(139, 92, 246, 0.15)',
            cardBorderWidth: '1px',
            cardBorderRadius: '16px',
            cardPadding: '2rem'
          }, { columnSpan: 1 }),
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'Pricing & Payment',
            headingLevel: 'h2',
            content: '<p><strong>What forms of payment do you accept?</strong><br/>We accept all major credit cards, bank transfers, and PayPal. A 50% deposit is required to secure your date.</p><p><strong>Do you offer payment plans?</strong><br/>Yes! For weddings and larger packages, we offer flexible payment plans. Contact us for details.</p><p><strong>What is your cancellation policy?</strong><br/>Sessions can be rescheduled up to 48 hours in advance. Deposits are non-refundable but can be applied to a future session within 6 months.</p>',
            textAlignment: 'left',
            maxWidth: 'full',
            cardStyle: true,
            cardBackground: 'rgba(139, 92, 246, 0.05)',
            cardBorderColor: 'rgba(139, 92, 246, 0.15)',
            cardBorderWidth: '1px',
            cardBorderRadius: '16px',
            cardPadding: '2rem'
          }, { columnSpan: 1 }),
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'Delivery & Products',
            headingLevel: 'h2',
            content: '<p><strong>How long until I receive my photos?</strong><br/>Portrait sessions are delivered within 2 weeks. Weddings and larger events take 4-6 weeks for full gallery delivery.</p><p><strong>Do you offer prints and albums?</strong><br/>Yes! We partner with professional print labs to offer high-quality prints, canvases, and custom-designed albums.</p><p><strong>How are photos delivered?</strong><br/>All images are delivered through a beautiful online gallery where you can view, download, and share your photos.</p>',
            textAlignment: 'left',
            maxWidth: 'full',
            cardStyle: true,
            cardBackground: 'rgba(139, 92, 246, 0.05)',
            cardBorderColor: 'rgba(139, 92, 246, 0.15)',
            cardBorderWidth: '1px',
            cardBorderRadius: '16px',
            cardPadding: '2rem'
          }, { columnSpan: 1 }),
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'Weddings',
            headingLevel: 'h2',
            content: '<p><strong>Do you offer engagement sessions?</strong><br/>Yes! Engagement sessions are included in our Classic and Luxury wedding packages, or can be booked separately.</p><p><strong>Will you travel for my wedding?</strong><br/>Absolutely! We love destination weddings. Travel fees vary by location—reach out for a custom quote.</p><p><strong>Do you provide a second photographer?</strong><br/>Second photographers are included in our Luxury package and available as an add-on for other packages.</p>',
            textAlignment: 'left',
            maxWidth: 'full',
            cardStyle: true,
            cardBackground: 'rgba(139, 92, 246, 0.05)',
            cardBorderColor: 'rgba(139, 92, 246, 0.15)',
            cardBorderWidth: '1px',
            cardBorderRadius: '16px',
            cardPadding: '2rem'
          }, { columnSpan: 1 })
        ]
      } as GridBlockConfig
    },
    {
      type: 'cta',
      order: 2,
      config: {
        type: 'cta',
        heading: 'Still Have Questions?',
        message: 'We\'re happy to answer any questions you might have.',
        backgroundStyle: 'gradient',
        textAlignment: 'center',
        buttons: [
          { id: '', text: 'Contact Us', url: '/contact', style: 'primary' }
        ]
      } as CTABlockConfig
    }
  ]
};

export const weddingPageTemplate: PageTemplate = {
  id: 'wedding-photography',
  name: 'Wedding Photography',
  description: 'Comprehensive wedding photography page with timeline and packages',
  category: 'custom',
  suggestedFor: ['wedding', 'weddings', 'wedding-photography'],
  blocks: [
    {
      type: 'hero',
      order: 0,
      config: {
        type: 'hero',
        title: 'Wedding Photography',
        subtitle: 'Your love story, beautifully captured',
        textAlignment: 'center',
        height: 'large',
        overlayOpacity: 0.4,
        buttons: [
          { id: '', text: 'View Wedding Gallery', url: '/gallery', style: 'primary' },
          { id: '', text: 'Check Availability', url: '/contact', style: 'outline' }
        ]
      } as HeroBlockConfig
    },
    {
      type: 'grid',
      order: 1,
      config: {
        type: 'grid',
        columns: 2,
        columnGap: 'large',
        rowGap: 'medium',
        alignItems: 'center',
        children: [
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'Your Day, Your Way',
            headingLevel: 'h2',
            content: '<p>Your wedding day is one of the most important days of your life, and you deserve photographs that capture every emotion, detail, and magical moment.</p><p>Our documentary approach blends candid storytelling with timeless portraits, ensuring you receive a complete narrative of your celebration—from the nervous anticipation of getting ready to the joyful chaos of the dance floor.</p>',
            textAlignment: 'left',
            maxWidth: 'full'
          }, { columnSpan: 1 }),
          createGridChild('image-gallery', {
            type: 'image-gallery',
            layout: 'single',
            borderRadius: 'medium',
            aspectRatio: 'landscape',
            images: [],
            enableLightbox: true
          }, { columnSpan: 1 })
        ]
      } as GridBlockConfig
    },
    {
      type: 'image-gallery',
      order: 2,
      config: {
        type: 'image-gallery',
        heading: 'Wedding Portfolio',
        layout: 'carousel',
        columns: 3,
        spacing: 'small',
        borderRadius: 'small',
        aspectRatio: 'landscape-wide',
        images: [],
        enableLightbox: true
      } as GalleryBlockConfig
    },
    {
      type: 'process-steps',
      order: 3,
      config: {
        type: 'process-steps',
        heading: 'The Wedding Experience',
        layout: 'horizontal',
        steps: [
          { id: '', number: 1, title: 'Consultation', description: 'We meet to discuss your vision, timeline, and must-have shots.', order: 0 },
          { id: '', number: 2, title: 'Engagement Session', description: 'Get comfortable in front of the camera and create beautiful pre-wedding portraits.', order: 1 },
          { id: '', number: 3, title: 'Your Wedding Day', description: 'Full coverage from getting ready to the last dance.', order: 2 },
          { id: '', number: 4, title: 'Gallery Delivery', description: 'Receive your complete gallery within 4-6 weeks.', order: 3 }
        ]
      } as ProcessStepsBlockConfig
    },
    {
      type: 'spacer',
      order: 4,
      config: {
        type: 'spacer',
        height: 'large'
      } as SpacerBlockConfig
    },
    {
      type: 'text-content',
      order: 5,
      config: {
        type: 'text-content',
        heading: 'Wedding Packages',
        headingLevel: 'h2',
        content: '',
        textAlignment: 'center',
        maxWidth: 'medium'
      } as TextContentBlockConfig
    },
    {
      type: 'grid',
      order: 6,
      config: {
        type: 'grid',
        columns: 3,
        columnGap: 'medium',
        rowGap: 'medium',
        alignItems: 'stretch',
        children: [
          createGridChild('pricing-card', {
            type: 'pricing-card',
            packageName: 'Elopement',
            category: 'Wedding',
            duration: '4 Hours',
            price: '1,500',
            packageId: '',
            currency: '$',
            description: 'Perfect for intimate ceremonies',
            features: [
              { id: '', text: '4 hours coverage', order: 0 },
              { id: '', text: '200+ edited images', order: 1 },
              { id: '', text: 'Online gallery', order: 2 },
              { id: '', text: 'Print release', order: 3 }
            ],
            buttonText: 'Inquire',
            buttonUrl: '/contact',
            cardStyle: 'default'
          }, { columnSpan: 1 }),
          createGridChild('pricing-card', {
            type: 'pricing-card',
            packageName: 'Classic',
            category: 'Wedding',
            duration: '8 Hours',
            price: '3,000',
            packageId: '',
            currency: '$',
            description: 'Our most popular package',
            features: [
              { id: '', text: '8 hours coverage', order: 0 },
              { id: '', text: '500+ edited images', order: 1 },
              { id: '', text: 'Engagement session', order: 2 },
              { id: '', text: 'Online gallery', order: 3 },
              { id: '', text: 'Print release', order: 4 }
            ],
            buttonText: 'Inquire',
            buttonUrl: '/contact',
            badge: 'Most Popular',
            isHighlighted: true,
            cardStyle: 'highlighted'
          }, { columnSpan: 1 }),
          createGridChild('pricing-card', {
            type: 'pricing-card',
            packageName: 'Luxury',
            category: 'Wedding',
            duration: 'Full Day',
            price: '5,000',
            packageId: '',
            currency: '$',
            description: 'The complete experience',
            features: [
              { id: '', text: 'Unlimited coverage', order: 0 },
              { id: '', text: '800+ edited images', order: 1 },
              { id: '', text: 'Engagement session', order: 2 },
              { id: '', text: 'Second photographer', order: 3 },
              { id: '', text: 'Custom album', order: 4 },
              { id: '', text: 'Print credit', order: 5 }
            ],
            buttonText: 'Inquire',
            buttonUrl: '/contact',
            cardStyle: 'default'
          }, { columnSpan: 1 })
        ]
      } as GridBlockConfig
    },
    {
      type: 'cta',
      order: 7,
      config: {
        type: 'cta',
        heading: 'Let\'s Capture Your Love Story',
        message: 'We\'d love to be part of your special day. Reach out to check availability.',
        backgroundStyle: 'gradient',
        textAlignment: 'center',
        buttons: [
          { id: '', text: 'Check Availability', url: '/contact', style: 'primary' }
        ]
      } as CTABlockConfig
    }
  ]
};

export const behindTheScenesTemplate: PageTemplate = {
  id: 'behind-the-scenes',
  name: 'Behind the Scenes',
  description: 'Show the personality and process behind your work',
  category: 'custom',
  suggestedFor: ['behind-the-scenes', 'bts', 'the-process'],
  blocks: [
    {
      type: 'hero',
      order: 0,
      config: {
        type: 'hero',
        title: 'Behind the Scenes',
        subtitle: 'A peek into our creative process',
        textAlignment: 'center',
        height: 'medium',
        overlayOpacity: 0.4,
        buttons: []
      } as HeroBlockConfig
    },
    {
      type: 'grid',
      order: 1,
      config: {
        type: 'grid',
        columns: 5,
        columnGap: 'large',
        rowGap: 'medium',
        alignItems: 'center',
        children: [
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'The Magic Behind Every Shot',
            headingLevel: 'h2',
            content: '<p>Photography is more than just pressing a button—it\'s about creating an experience, building connections, and finding the perfect moment. Here\'s a glimpse into how we work and what makes each session special.</p>',
            textAlignment: 'left',
            maxWidth: 'full'
          }, { columnSpan: 3 }),
          createGridChild('image-gallery', {
            type: 'image-gallery',
            layout: 'single',
            borderRadius: 'medium',
            aspectRatio: 'square',
            images: [],
            enableLightbox: true
          }, { columnSpan: 2 })
        ]
      } as GridBlockConfig
    },
    {
      type: 'image-gallery',
      order: 2,
      config: {
        type: 'image-gallery',
        heading: 'On Set',
        layout: 'carousel',
        columns: 3,
        spacing: 'medium',
        borderRadius: 'medium',
        aspectRatio: 'landscape-wide',
        images: [],
        enableLightbox: true
      } as GalleryBlockConfig
    },
    {
      type: 'grid',
      order: 3,
      config: {
        type: 'grid',
        columns: 3,
        columnGap: 'large',
        rowGap: 'large',
        children: [
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'The Gear',
            headingLevel: 'h3',
            content: '<p>Professional equipment ensures consistent quality in any lighting condition. From full-frame cameras to specialty lenses, every tool is chosen with purpose.</p>',
            textAlignment: 'center',
            cardStyle: true,
            cardBackground: 'rgba(139, 92, 246, 0.08)',
            cardBorderColor: 'rgba(139, 92, 246, 0.2)',
            cardBorderWidth: '1px',
            cardBorderRadius: '16px',
            cardPadding: '2rem'
          }, { columnSpan: 1 }),
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'The Edit',
            headingLevel: 'h3',
            content: '<p>Post-processing is where the magic happens. Each image is carefully color-graded and retouched to bring out its full potential while maintaining authenticity.</p>',
            textAlignment: 'center',
            cardStyle: true,
            cardBackground: 'rgba(139, 92, 246, 0.08)',
            cardBorderColor: 'rgba(139, 92, 246, 0.2)',
            cardBorderWidth: '1px',
            cardBorderRadius: '16px',
            cardPadding: '2rem'
          }, { columnSpan: 1 }),
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'The Connection',
            headingLevel: 'h3',
            content: '<p>The best photographs come from genuine connections. We focus on making every session feel relaxed and fun, allowing authentic moments to unfold naturally.</p>',
            textAlignment: 'center',
            cardStyle: true,
            cardBackground: 'rgba(139, 92, 246, 0.08)',
            cardBorderColor: 'rgba(139, 92, 246, 0.2)',
            cardBorderWidth: '1px',
            cardBorderRadius: '16px',
            cardPadding: '2rem'
          }, { columnSpan: 1 })
        ]
      } as GridBlockConfig
    },
    {
      type: 'quote',
      order: 4,
      config: {
        type: 'quote',
        quote: 'Every session teaches me something new. Photography is a journey of continuous learning and creative discovery.',
        quoteStyle: 'highlighted',
        alignment: 'center'
      } as QuoteBlockConfig
    },
    {
      type: 'cta',
      order: 5,
      config: {
        type: 'cta',
        heading: 'Want to See More?',
        message: 'Follow along on social media for daily behind-the-scenes content and creative inspiration.',
        backgroundStyle: 'solid',
        textAlignment: 'center',
        buttons: [
          { id: '', text: 'Follow on Instagram', url: '#', style: 'primary' }
        ]
      } as CTABlockConfig
    }
  ]
};

export const portfolioShowcaseTemplate: PageTemplate = {
  id: 'portfolio-showcase',
  name: 'Portfolio Showcase',
  description: 'A visual-heavy portfolio layout with featured projects and editorial presentation',
  category: 'custom',
  suggestedFor: ['portfolio', 'work', 'projects'],
  blocks: [
    {
      type: 'hero',
      order: 0,
      config: {
        type: 'hero',
        title: 'Selected Work',
        subtitle: '',
        textAlignment: 'center',
        height: 'medium',
        overlayOpacity: 0.3,
        buttons: []
      } as HeroBlockConfig
    },
    {
      type: 'grid',
      order: 1,
      config: {
        type: 'grid',
        columns: 12,
        columnGap: 'medium',
        rowGap: 'medium',
        children: [
          createGridChild('image-gallery', {
            type: 'image-gallery',
            heading: 'The Anderson Wedding',
            layout: 'single',
            borderRadius: 'small',
            aspectRatio: 'landscape-wide',
            images: [],
            enableLightbox: true
          }, { columnSpan: 8 }),
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'Featured Project',
            headingLevel: 'h4',
            content: '<p>An intimate garden ceremony in Napa Valley. Soft afternoon light, emotional moments, and timeless elegance.</p>',
            textAlignment: 'left',
            maxWidth: 'full'
          }, { columnSpan: 4 }),
          createGridChild('image-gallery', {
            type: 'image-gallery',
            layout: 'single',
            borderRadius: 'small',
            aspectRatio: 'portrait',
            images: [],
            enableLightbox: true
          }, { columnSpan: 4 }),
          createGridChild('image-gallery', {
            type: 'image-gallery',
            layout: 'single',
            borderRadius: 'small',
            aspectRatio: 'portrait',
            images: [],
            enableLightbox: true
          }, { columnSpan: 4 }),
          createGridChild('image-gallery', {
            type: 'image-gallery',
            layout: 'single',
            borderRadius: 'small',
            aspectRatio: 'portrait',
            images: [],
            enableLightbox: true
          }, { columnSpan: 4 })
        ]
      } as GridBlockConfig
    },
    {
      type: 'spacer',
      order: 2,
      config: {
        type: 'spacer',
        height: 'xlarge'
      } as SpacerBlockConfig
    },
    {
      type: 'grid',
      order: 3,
      config: {
        type: 'grid',
        columns: 12,
        columnGap: 'medium',
        rowGap: 'medium',
        children: [
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'Corporate Headshots',
            headingLevel: 'h3',
            content: '<p>Professional branding session for a tech startup team. Clean, modern, approachable.</p>',
            textAlignment: 'right',
            maxWidth: 'full'
          }, { columnSpan: 4 }),
          createGridChild('image-gallery', {
            type: 'image-gallery',
            layout: 'grid',
            columns: 2,
            spacing: 'small',
            borderRadius: 'small',
            aspectRatio: 'portrait',
            images: [],
            enableLightbox: true
          }, { columnSpan: 8 })
        ]
      } as GridBlockConfig
    },
    {
      type: 'spacer',
      order: 4,
      config: {
        type: 'spacer',
        height: 'xlarge'
      } as SpacerBlockConfig
    },
    {
      type: 'grid',
      order: 5,
      config: {
        type: 'grid',
        columns: 3,
        columnGap: 'small',
        rowGap: 'small',
        children: [
          createGridChild('image-gallery', {
            type: 'image-gallery',
            layout: 'single',
            borderRadius: 'none',
            aspectRatio: 'square',
            images: [],
            enableLightbox: true
          }, { columnSpan: 1 }),
          createGridChild('image-gallery', {
            type: 'image-gallery',
            layout: 'single',
            borderRadius: 'none',
            aspectRatio: 'square',
            images: [],
            enableLightbox: true
          }, { columnSpan: 1 }),
          createGridChild('image-gallery', {
            type: 'image-gallery',
            layout: 'single',
            borderRadius: 'none',
            aspectRatio: 'square',
            images: [],
            enableLightbox: true
          }, { columnSpan: 1 }),
          createGridChild('image-gallery', {
            type: 'image-gallery',
            layout: 'single',
            borderRadius: 'none',
            aspectRatio: 'square',
            images: [],
            enableLightbox: true
          }, { columnSpan: 1 }),
          createGridChild('image-gallery', {
            type: 'image-gallery',
            layout: 'single',
            borderRadius: 'none',
            aspectRatio: 'square',
            images: [],
            enableLightbox: true
          }, { columnSpan: 1 }),
          createGridChild('image-gallery', {
            type: 'image-gallery',
            layout: 'single',
            borderRadius: 'none',
            aspectRatio: 'square',
            images: [],
            enableLightbox: true
          }, { columnSpan: 1 })
        ]
      } as GridBlockConfig
    },
    {
      type: 'cta',
      order: 6,
      config: {
        type: 'cta',
        heading: 'Let\'s Create Together',
        message: 'Every project begins with a conversation. Tell me about yours.',
        backgroundStyle: 'gradient',
        textAlignment: 'center',
        buttons: [
          { id: '', text: 'Start a Project', url: '/contact', style: 'primary' }
        ]
      } as CTABlockConfig
    }
  ]
};

export const miniSessionsTemplate: PageTemplate = {
  id: 'mini-sessions',
  name: 'Mini Sessions',
  description: 'Promote limited-time mini session events with countdown and booking',
  category: 'custom',
  suggestedFor: ['mini-sessions', 'special-offer', 'events'],
  blocks: [
    {
      type: 'hero',
      order: 0,
      config: {
        type: 'hero',
        title: 'Spring Mini Sessions',
        subtitle: 'Limited availability • Book now for April dates',
        textAlignment: 'center',
        height: 'large',
        overlayOpacity: 0.4,
        buttons: [
          { id: '', text: 'Reserve Your Spot', url: '#booking', style: 'primary' }
        ]
      } as HeroBlockConfig
    },
    {
      type: 'grid',
      order: 1,
      config: {
        type: 'grid',
        columns: 4,
        columnGap: 'medium',
        rowGap: 'medium',
        alignItems: 'center',
        children: [
          createGridChild('text-content', {
            type: 'text-content',
            heading: '20',
            headingLevel: 'h2',
            content: '<p>Minutes</p>',
            textAlignment: 'center',
            maxWidth: 'full',
            cardStyle: true,
            cardBackground: 'rgba(139, 92, 246, 0.1)',
            cardBorderColor: 'transparent',
            cardBorderRadius: '12px',
            cardPadding: '1.5rem'
          }, { columnSpan: 1 }),
          createGridChild('text-content', {
            type: 'text-content',
            heading: '10',
            headingLevel: 'h2',
            content: '<p>Edited Images</p>',
            textAlignment: 'center',
            maxWidth: 'full',
            cardStyle: true,
            cardBackground: 'rgba(139, 92, 246, 0.1)',
            cardBorderColor: 'transparent',
            cardBorderRadius: '12px',
            cardPadding: '1.5rem'
          }, { columnSpan: 1 }),
          createGridChild('text-content', {
            type: 'text-content',
            heading: '1',
            headingLevel: 'h2',
            content: '<p>Week Turnaround</p>',
            textAlignment: 'center',
            maxWidth: 'full',
            cardStyle: true,
            cardBackground: 'rgba(139, 92, 246, 0.1)',
            cardBorderColor: 'transparent',
            cardBorderRadius: '12px',
            cardPadding: '1.5rem'
          }, { columnSpan: 1 }),
          createGridChild('text-content', {
            type: 'text-content',
            heading: '$199',
            headingLevel: 'h2',
            content: '<p>Per Session</p>',
            textAlignment: 'center',
            maxWidth: 'full',
            cardStyle: true,
            cardBackground: 'rgba(168, 85, 247, 0.2)',
            cardBorderColor: 'rgba(168, 85, 247, 0.3)',
            cardBorderWidth: '2px',
            cardBorderRadius: '12px',
            cardPadding: '1.5rem'
          }, { columnSpan: 1 })
        ]
      } as GridBlockConfig
    },
    {
      type: 'text-content',
      order: 2,
      config: {
        type: 'text-content',
        heading: 'What\'s Included',
        headingLevel: 'h2',
        content: '<p>Mini sessions are perfect for keeping your family photos current without the commitment of a full session. Each mini session includes a 20-minute photo session at a beautiful outdoor location, 10 professionally edited digital images, and a private online gallery for easy downloading and sharing.</p>',
        textAlignment: 'center',
        maxWidth: 'medium'
      } as TextContentBlockConfig
    },
    {
      type: 'image-gallery',
      order: 3,
      config: {
        type: 'image-gallery',
        heading: 'From Past Mini Sessions',
        layout: 'grid',
        columns: 4,
        spacing: 'small',
        borderRadius: 'small',
        aspectRatio: 'portrait',
        images: [],
        enableLightbox: true
      } as GalleryBlockConfig
    },
    {
      type: 'grid',
      order: 4,
      config: {
        type: 'grid',
        columns: 2,
        columnGap: 'large',
        rowGap: 'medium',
        children: [
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'Available Dates',
            headingLevel: 'h3',
            content: '<p><strong>Saturday, April 12th</strong><br/>Magnolia Park • 9am - 12pm</p><p><strong>Sunday, April 13th</strong><br/>Sunset Gardens • 4pm - 7pm</p><p><strong>Saturday, April 19th</strong><br/>Cherry Blossom Lane • 10am - 1pm</p>',
            textAlignment: 'left',
            maxWidth: 'full',
            cardStyle: true,
            cardBackground: 'rgba(139, 92, 246, 0.08)',
            cardBorderColor: 'rgba(139, 92, 246, 0.2)',
            cardBorderWidth: '1px',
            cardBorderRadius: '16px',
            cardPadding: '2rem'
          }, { columnSpan: 1 }),
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'What to Know',
            headingLevel: 'h3',
            content: '<p>• Perfect for families, couples, or individuals<br/>• Up to 5 people per session<br/>• Additional family members: $25 each<br/>• Pets welcome!<br/>• $50 deposit required to reserve<br/>• Remaining balance due on session day</p>',
            textAlignment: 'left',
            maxWidth: 'full',
            cardStyle: true,
            cardBackground: 'rgba(139, 92, 246, 0.08)',
            cardBorderColor: 'rgba(139, 92, 246, 0.2)',
            cardBorderWidth: '1px',
            cardBorderRadius: '16px',
            cardPadding: '2rem'
          }, { columnSpan: 1 })
        ]
      } as GridBlockConfig
    },
    {
      type: 'cta',
      order: 5,
      config: {
        type: 'cta',
        heading: 'Reserve Your Spot',
        message: 'Spots fill quickly! Secure your preferred date and time now.',
        backgroundStyle: 'gradient',
        textAlignment: 'center',
        buttons: [
          { id: '', text: 'Book Now', url: '/contact', style: 'primary' }
        ]
      } as CTABlockConfig
    }
  ]
};

export const investmentGuideTemplate: PageTemplate = {
  id: 'investment-guide',
  name: 'Investment Guide',
  description: 'Detailed pricing page with visual value presentation',
  category: 'custom',
  suggestedFor: ['investment', 'pricing-guide', 'rates'],
  blocks: [
    {
      type: 'hero',
      order: 0,
      config: {
        type: 'hero',
        title: 'Investment Guide',
        subtitle: 'Artistry and experience, thoughtfully priced',
        textAlignment: 'center',
        height: 'small',
        overlayOpacity: 0.5,
        buttons: []
      } as HeroBlockConfig
    },
    {
      type: 'text-content',
      order: 1,
      config: {
        type: 'text-content',
        heading: 'The Value of Timeless Photography',
        headingLevel: 'h2',
        content: '<p>When you invest in professional photography, you\'re not just paying for photos—you\'re investing in an experience, expertise honed over years, and artwork that will become increasingly precious as time passes. These aren\'t just images; they\'re the tangible proof of your most cherished moments.</p>',
        textAlignment: 'center',
        maxWidth: 'medium'
      } as TextContentBlockConfig
    },
    {
      type: 'grid',
      order: 2,
      config: {
        type: 'grid',
        columns: 2,
        columnGap: 'large',
        rowGap: 'large',
        children: [
          createGridChild('image-gallery', {
            type: 'image-gallery',
            layout: 'single',
            borderRadius: 'medium',
            aspectRatio: 'portrait',
            images: [],
            enableLightbox: false
          }, { columnSpan: 1 }),
          createGridChild('pricing-card', {
            type: 'pricing-card',
            packageName: 'Portrait Sessions',
            category: 'Starting At',
            price: '350',
            packageId: '',
            currency: '$',
            description: 'Individuals, couples, families, and professionals',
            features: [
              { id: '', text: 'Pre-session consultation', order: 0 },
              { id: '', text: 'Professional styling guidance', order: 1 },
              { id: '', text: 'Expert posing direction', order: 2 },
              { id: '', text: 'Professional editing', order: 3 },
              { id: '', text: 'Private online gallery', order: 4 },
              { id: '', text: 'Print release included', order: 5 }
            ],
            buttonText: 'View Portrait Packages',
            buttonUrl: '/packages',
            cardStyle: 'default'
          }, { columnSpan: 1 }),
          createGridChild('pricing-card', {
            type: 'pricing-card',
            packageName: 'Wedding Coverage',
            category: 'Starting At',
            price: '2,500',
            packageId: '',
            currency: '$',
            description: 'From elopements to grand celebrations',
            features: [
              { id: '', text: 'Detailed planning meetings', order: 0 },
              { id: '', text: 'Timeline assistance', order: 1 },
              { id: '', text: 'Full-day coverage available', order: 2 },
              { id: '', text: 'Second photographer option', order: 3 },
              { id: '', text: 'Hundreds of edited images', order: 4 },
              { id: '', text: 'Custom album options', order: 5 }
            ],
            buttonText: 'View Wedding Packages',
            buttonUrl: '/weddings',
            cardStyle: 'default'
          }, { columnSpan: 1 }),
          createGridChild('image-gallery', {
            type: 'image-gallery',
            layout: 'single',
            borderRadius: 'medium',
            aspectRatio: 'portrait',
            images: [],
            enableLightbox: false
          }, { columnSpan: 1 })
        ]
      } as GridBlockConfig
    },
    {
      type: 'spacer',
      order: 3,
      config: {
        type: 'spacer',
        height: 'large'
      } as SpacerBlockConfig
    },
    {
      type: 'quote',
      order: 4,
      config: {
        type: 'quote',
        quote: 'The bitterness of poor quality remains long after the sweetness of low price is forgotten.',
        author: 'Benjamin Franklin',
        quoteStyle: 'highlighted',
        alignment: 'center'
      } as QuoteBlockConfig
    },
    {
      type: 'grid',
      order: 5,
      config: {
        type: 'grid',
        columns: 3,
        columnGap: 'large',
        rowGap: 'medium',
        children: [
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'What Sets Us Apart',
            headingLevel: 'h3',
            content: '<p><strong>Experience</strong><br/>8+ years and 500+ sessions of refined expertise</p><p><strong>Equipment</strong><br/>Professional-grade cameras, lenses, and lighting</p><p><strong>Artistry</strong><br/>A signature editing style that stands the test of time</p>',
            textAlignment: 'left',
            maxWidth: 'full'
          }, { columnSpan: 1 }),
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'Every Session Includes',
            headingLevel: 'h3',
            content: '<p>• Personalized pre-session consultation<br/>• Professional wardrobe guidance<br/>• Expert direction and posing<br/>• Meticulous hand-editing<br/>• Private online gallery<br/>• Full print release</p>',
            textAlignment: 'left',
            maxWidth: 'full'
          }, { columnSpan: 1 }),
          createGridChild('text-content', {
            type: 'text-content',
            heading: 'Flexible Options',
            headingLevel: 'h3',
            content: '<p><strong>Payment Plans</strong><br/>Available for weddings and larger packages</p><p><strong>Custom Packages</strong><br/>Tailored to your specific needs</p><p><strong>Travel</strong><br/>Destination sessions available worldwide</p>',
            textAlignment: 'left',
            maxWidth: 'full'
          }, { columnSpan: 1 })
        ]
      } as GridBlockConfig
    },
    {
      type: 'cta',
      order: 6,
      config: {
        type: 'cta',
        heading: 'Ready to Invest in Memories?',
        message: 'Let\'s discuss your vision and find the perfect package for your needs.',
        backgroundStyle: 'gradient',
        textAlignment: 'center',
        buttons: [
          { id: '', text: 'Schedule a Call', url: '/contact', style: 'primary' },
          { id: '', text: 'Download Full Guide', url: '#', style: 'secondary' }
        ]
      } as CTABlockConfig
    }
  ]
};

export const blankPageTemplate: PageTemplate = {
  id: 'blank',
  name: 'Blank Page',
  description: 'Start from scratch with an empty page',
  category: 'custom',
  suggestedFor: [],
  blocks: []
};

// =============================================================================
// TEMPLATE COLLECTIONS
// =============================================================================

export const corePageTemplates: PageTemplate[] = [
  homePageTemplate,
  homeMinimalTemplate,
  homeEditorialTemplate,
  aboutPageTemplate,
  packagesPageTemplate,
  contactPageTemplate,
  galleryPageTemplate,
  galleryCategorizedTemplate
];

export const customPageTemplates: PageTemplate[] = [
  servicesPageTemplate,
  testimonialsPageTemplate,
  faqPageTemplate,
  weddingPageTemplate,
  behindTheScenesTemplate,
  portfolioShowcaseTemplate,
  miniSessionsTemplate,
  investmentGuideTemplate,
  blankPageTemplate
];

export const allPageTemplates: PageTemplate[] = [
  ...corePageTemplates,
  ...customPageTemplates
];

/**
 * Get templates suggested for a specific page slug
 */
export function getTemplatesForPage(pageSlug: string): PageTemplate[] {
  const slug = pageSlug.toLowerCase().replace(/^\//, '');

  return allPageTemplates.filter(template =>
    template.suggestedFor?.some(s =>
      slug.includes(s) || s.includes(slug) || s === slug
    )
  );
}

/**
 * Get a template by ID
 */
export function getTemplateById(templateId: string): PageTemplate | undefined {
  return allPageTemplates.find(t => t.id === templateId);
}
