/**
 * Pre-defined visual themes for client galleries
 * These presets provide curated combinations of layout, colors, and effects
 * that photographers can select when creating galleries.
 */

import { GalleryTheme } from '../models/gallery.model';

/**
 * Gallery preset theme with metadata for UI display
 */
export interface GalleryPresetTheme {
  /** Unique identifier for the preset */
  id: string;

  /** Display name */
  name: string;

  /** Short description of the style */
  description: string;

  /** Category for filtering/grouping */
  category: 'cover' | 'minimal';

  /** Layout type for additional filtering */
  layoutType: 'masonry-portrait' | 'masonry-landscape' | 'grid' | 'stacked';

  /** Preview colors for theme cards */
  preview: {
    background: string;
    accent: string;
    text: string;
  };

  /** The actual theme configuration */
  theme: GalleryTheme;
}

/**
 * Gallery preset themes collection
 * Organized by: Header Style (Cover/Title Only) + Layout + Color
 */
export const GALLERY_PRESET_THEMES: GalleryPresetTheme[] = [
  // ============================================================================
  // COVER HEADER STYLES (with hero image)
  // ============================================================================
  {
    id: 'cover-masonry-portrait-white',
    name: 'Classic Portrait',
    description: 'Cover header with portrait masonry on white',
    category: 'cover',
    layoutType: 'masonry-portrait',
    preview: {
      background: '#ffffff',
      accent: '#333333',
      text: '#1a1a1a',
    },
    theme: {
      presetId: 'cover-masonry-portrait-white',
      layout: {
        type: 'masonry',
        columns: 4,
        spacing: 'small',
        borderRadius: 'none',
        aspectHint: 'portrait',
      },
      hero: {
        style: 'fullscreen',
        overlayOpacity: 40,
        textAlign: 'center',
        showMetadata: true,
      },
      colors: {
        background: '#ffffff',
        text: '#1a1a1a',
        accent: '#333333',
        heroOverlay: 'rgba(0, 0, 0, 0.4)',
      },
      effects: {
        hoverEffect: 'lift',
        loadingStyle: 'fade',
        shadows: 'none',
      },
      lightbox: {
        style: 'default',
        showSidebar: true,
        showThumbnails: false,
      },
    },
  },

  {
    id: 'cover-masonry-landscape-cream',
    name: 'Warm Landscape',
    description: 'Cover header with landscape masonry on cream',
    category: 'cover',
    layoutType: 'masonry-landscape',
    preview: {
      background: '#faf8f5',
      accent: '#d4a373',
      text: '#5c5c5c',
    },
    theme: {
      presetId: 'cover-masonry-landscape-cream',
      layout: {
        type: 'masonry',
        columns: 3,
        spacing: 'small',
        borderRadius: 'none',
        aspectHint: 'landscape',
      },
      hero: {
        style: 'fullscreen',
        overlayOpacity: 30,
        textAlign: 'center',
        showMetadata: true,
      },
      colors: {
        background: '#faf8f5',
        text: '#5c5c5c',
        accent: '#d4a373',
        heroOverlay: 'rgba(250, 248, 245, 0.3)',
      },
      effects: {
        hoverEffect: 'fade',
        loadingStyle: 'blur',
        shadows: 'none',
      },
      lightbox: {
        style: 'default',
        showSidebar: true,
        showThumbnails: false,
      },
    },
  },

  {
    id: 'cover-grid-gray',
    name: 'Modern Grid',
    description: 'Cover header with grid layout on gray',
    category: 'cover',
    layoutType: 'grid',
    preview: {
      background: '#f0f0f0',
      accent: '#666666',
      text: '#1a1a1a',
    },
    theme: {
      presetId: 'cover-grid-gray',
      layout: {
        type: 'grid',
        columns: 4,
        spacing: 'compact',
        borderRadius: 'none',
      },
      hero: {
        style: 'fullscreen',
        overlayOpacity: 50,
        textAlign: 'center',
        showMetadata: true,
      },
      colors: {
        background: '#f0f0f0',
        text: '#1a1a1a',
        accent: '#666666',
        heroOverlay: 'rgba(0, 0, 0, 0.5)',
      },
      effects: {
        hoverEffect: 'zoom',
        loadingStyle: 'shimmer',
        shadows: 'none',
      },
      lightbox: {
        style: 'minimal',
        showSidebar: false,
        showThumbnails: true,
      },
    },
  },

  {
    id: 'cover-grid-black',
    name: 'Black Grid',
    description: 'Cover header with grid layout on black',
    category: 'cover',
    layoutType: 'grid',
    preview: {
      background: '#0a0a0a',
      accent: '#ffffff',
      text: '#f5f5f5',
    },
    theme: {
      presetId: 'cover-grid-black',
      layout: {
        type: 'grid',
        columns: 4,
        spacing: 'compact',
        borderRadius: 'none',
      },
      hero: {
        style: 'fullscreen',
        overlayOpacity: 50,
        textAlign: 'center',
        showMetadata: true,
      },
      colors: {
        background: '#0a0a0a',
        text: '#f5f5f5',
        accent: '#ffffff',
        heroOverlay: 'rgba(0, 0, 0, 0.5)',
      },
      effects: {
        hoverEffect: 'zoom',
        loadingStyle: 'fade',
        shadows: 'none',
      },
      lightbox: {
        style: 'cinema',
        showSidebar: true,
        showThumbnails: false,
      },
    },
  },

  {
    id: 'cover-stacked-black',
    name: 'Black Stack',
    description: 'Cover header with stacked layout on black',
    category: 'cover',
    layoutType: 'stacked',
    preview: {
      background: '#0a0a0a',
      accent: '#ffffff',
      text: '#f5f5f5',
    },
    theme: {
      presetId: 'cover-stacked-black',
      layout: {
        type: 'stacked',
        columns: 2,
        spacing: 'medium',
        borderRadius: 'none',
      },
      hero: {
        style: 'fullscreen',
        overlayOpacity: 50,
        textAlign: 'center',
        showMetadata: true,
      },
      colors: {
        background: '#0a0a0a',
        text: '#f5f5f5',
        accent: '#ffffff',
        heroOverlay: 'rgba(0, 0, 0, 0.5)',
      },
      effects: {
        hoverEffect: 'fade',
        loadingStyle: 'fade',
        shadows: 'none',
      },
      lightbox: {
        style: 'cinema',
        showSidebar: true,
        showThumbnails: false,
      },
    },
  },

  // ============================================================================
  // MINIMAL HEADER STYLES (title only, no hero image)
  // ============================================================================
  {
    id: 'minimal-masonry-portrait-grey',
    name: 'Clean Portrait',
    description: 'Title only with portrait masonry on grey',
    category: 'minimal',
    layoutType: 'masonry-portrait',
    preview: {
      background: '#f0f0f0',
      accent: '#555555',
      text: '#1a1a1a',
    },
    theme: {
      presetId: 'minimal-masonry-portrait-grey',
      layout: {
        type: 'masonry',
        columns: 4,
        spacing: 'small',
        borderRadius: 'none',
        aspectHint: 'portrait',
      },
      hero: {
        style: 'minimal',
        overlayOpacity: 0,
        textAlign: 'left',
        showMetadata: false,
      },
      colors: {
        background: '#f0f0f0',
        text: '#1a1a1a',
        accent: '#555555',
        heroOverlay: 'transparent',
      },
      effects: {
        hoverEffect: 'lift',
        loadingStyle: 'shimmer',
        shadows: 'none',
      },
      lightbox: {
        style: 'default',
        showSidebar: true,
        showThumbnails: false,
      },
    },
  },

  {
    id: 'minimal-masonry-landscape-white',
    name: 'Airy Landscape',
    description: 'Title only with landscape masonry on white',
    category: 'minimal',
    layoutType: 'masonry-landscape',
    preview: {
      background: '#ffffff',
      accent: '#333333',
      text: '#1a1a1a',
    },
    theme: {
      presetId: 'minimal-masonry-landscape-white',
      layout: {
        type: 'masonry',
        columns: 3,
        spacing: 'small',
        borderRadius: 'none',
        aspectHint: 'landscape',
      },
      hero: {
        style: 'minimal',
        overlayOpacity: 0,
        textAlign: 'left',
        showMetadata: false,
      },
      colors: {
        background: '#ffffff',
        text: '#1a1a1a',
        accent: '#333333',
        heroOverlay: 'transparent',
      },
      effects: {
        hoverEffect: 'fade',
        loadingStyle: 'fade',
        shadows: 'none',
      },
      lightbox: {
        style: 'default',
        showSidebar: true,
        showThumbnails: false,
      },
    },
  },

  {
    id: 'minimal-grid-black',
    name: 'Bold Grid',
    description: 'Title only with grid layout on black',
    category: 'minimal',
    layoutType: 'grid',
    preview: {
      background: '#1a1a1a',
      accent: '#ffffff',
      text: '#ffffff',
    },
    theme: {
      presetId: 'minimal-grid-black',
      layout: {
        type: 'grid',
        columns: 3,
        spacing: 'compact',
        borderRadius: 'none',
      },
      hero: {
        style: 'minimal',
        overlayOpacity: 0,
        textAlign: 'left',
        showMetadata: false,
      },
      colors: {
        background: '#1a1a1a',
        text: '#ffffff',
        accent: '#ffffff',
        heroOverlay: 'transparent',
      },
      effects: {
        hoverEffect: 'glow',
        loadingStyle: 'shimmer',
        shadows: 'none',
      },
      lightbox: {
        style: 'cinema',
        showSidebar: false,
        showThumbnails: true,
      },
    },
  },

  {
    id: 'minimal-stacked-cream',
    name: 'Soft Stack',
    description: 'Title only with stacked layout on cream',
    category: 'minimal',
    layoutType: 'stacked',
    preview: {
      background: '#faf8f5',
      accent: '#d4a373',
      text: '#5c5c5c',
    },
    theme: {
      presetId: 'minimal-stacked-cream',
      layout: {
        type: 'stacked',
        columns: 2,
        spacing: 'medium',
        borderRadius: 'none',
      },
      hero: {
        style: 'minimal',
        overlayOpacity: 0,
        textAlign: 'center',
        showMetadata: false,
      },
      colors: {
        background: '#faf8f5',
        text: '#5c5c5c',
        accent: '#d4a373',
        heroOverlay: 'transparent',
      },
      effects: {
        hoverEffect: 'fade',
        loadingStyle: 'blur',
        shadows: 'none',
      },
      lightbox: {
        style: 'default',
        showSidebar: true,
        showThumbnails: false,
      },
    },
  },

  {
    id: 'minimal-masonry-landscape-black',
    name: 'Black Landscape',
    description: 'Title only with landscape masonry on black',
    category: 'minimal',
    layoutType: 'masonry-landscape',
    preview: {
      background: '#0a0a0a',
      accent: '#ffffff',
      text: '#f5f5f5',
    },
    theme: {
      presetId: 'minimal-masonry-landscape-black',
      layout: {
        type: 'masonry',
        columns: 3,
        spacing: 'small',
        borderRadius: 'none',
        aspectHint: 'landscape',
      },
      hero: {
        style: 'minimal',
        overlayOpacity: 0,
        textAlign: 'center',
        showMetadata: false,
      },
      colors: {
        background: '#0a0a0a',
        text: '#f5f5f5',
        accent: '#ffffff',
        heroOverlay: 'transparent',
      },
      effects: {
        hoverEffect: 'fade',
        loadingStyle: 'fade',
        shadows: 'none',
      },
      lightbox: {
        style: 'cinema',
        showSidebar: true,
        showThumbnails: false,
      },
    },
  },
];

/**
 * Get a gallery preset theme by ID
 */
export function getGalleryPresetTheme(id: string): GalleryPresetTheme | undefined {
  return GALLERY_PRESET_THEMES.find(t => t.id === id);
}

/**
 * Get gallery preset themes by category
 */
export function getGalleryPresetsByCategory(category: GalleryPresetTheme['category']): GalleryPresetTheme[] {
  return GALLERY_PRESET_THEMES.filter(t => t.category === category);
}

/**
 * Get gallery preset themes by layout type
 */
export function getGalleryPresetsByLayout(layoutType: GalleryPresetTheme['layoutType']): GalleryPresetTheme[] {
  return GALLERY_PRESET_THEMES.filter(t => t.layoutType === layoutType);
}

/**
 * Get the theme configuration from a preset ID
 */
export function getGalleryThemeFromPreset(presetId: string): GalleryTheme | undefined {
  const preset = getGalleryPresetTheme(presetId);
  return preset?.theme;
}
