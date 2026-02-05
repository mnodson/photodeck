/**
 * Pre-defined themes for tenant public sites
 * Each theme has coordinated colors that work well together
 */

export interface PresetTheme {
  id: string;
  name: string;
  description: string;
  category: 'dark' | 'light' | 'colorful';
  preview: {
    primary: string;
    background: string;
    accent: string;
  };
  colors: {
    primaryPurple: string;
    secondaryPurple: string;
    lightPurple: string;
    darkBg: string;
    darkSurface: string;
    darkSurfaceAlt: string;
    navBg: string;
    navLink: string;
    navLinkHover: string;
    textLight: string;
    textMuted: string;
    btnPrimaryBg: string;
    btnPrimaryText: string;
  };
}

export const PRESET_THEMES: PresetTheme[] = [
  // === DARK THEMES ===
  {
    id: 'midnight-purple',
    name: 'Midnight Purple',
    description: 'Rich purple tones on deep dark backgrounds',
    category: 'dark',
    preview: {
      primary: '#c084fc',
      background: '#0f0a19',
      accent: '#e6d7ff',
    },
    colors: {
      primaryPurple: '#c084fc',
      secondaryPurple: '#9333ea',
      lightPurple: '#e6d7ff',
      darkBg: '#0f0a19',
      darkSurface: '#1e1428',
      darkSurfaceAlt: '#2a1f3d',
      navBg: 'rgba(15, 10, 25, 0.95)',
      navLink: '#e6d7ff',
      navLinkHover: '#c084fc',
      textLight: '#e6d7ff',
      textMuted: '#b8a9d1',
      btnPrimaryBg: '#c084fc',
      btnPrimaryText: '#ffffff',
    },
  },
  {
    id: 'obsidian',
    name: 'Obsidian',
    description: 'Sleek monochrome with subtle blue accents',
    category: 'dark',
    preview: {
      primary: '#64748b',
      background: '#0a0a0a',
      accent: '#e2e8f0',
    },
    colors: {
      primaryPurple: '#64748b',
      secondaryPurple: '#475569',
      lightPurple: '#e2e8f0',
      darkBg: '#0a0a0a',
      darkSurface: '#171717',
      darkSurfaceAlt: '#262626',
      navBg: 'rgba(10, 10, 10, 0.95)',
      navLink: '#e2e8f0',
      navLinkHover: '#94a3b8',
      textLight: '#f1f5f9',
      textMuted: '#94a3b8',
      btnPrimaryBg: '#64748b',
      btnPrimaryText: '#ffffff',
    },
  },
  {
    id: 'forest-night',
    name: 'Forest Night',
    description: 'Deep greens with earthy undertones',
    category: 'dark',
    preview: {
      primary: '#22c55e',
      background: '#0a1410',
      accent: '#bbf7d0',
    },
    colors: {
      primaryPurple: '#22c55e',
      secondaryPurple: '#16a34a',
      lightPurple: '#bbf7d0',
      darkBg: '#0a1410',
      darkSurface: '#14231c',
      darkSurfaceAlt: '#1e3528',
      navBg: 'rgba(10, 20, 16, 0.95)',
      navLink: '#d1fae5',
      navLinkHover: '#22c55e',
      textLight: '#ecfdf5',
      textMuted: '#86efac',
      btnPrimaryBg: '#22c55e',
      btnPrimaryText: '#ffffff',
    },
  },
  {
    id: 'ocean-depths',
    name: 'Ocean Depths',
    description: 'Cool blues with teal highlights',
    category: 'dark',
    preview: {
      primary: '#0ea5e9',
      background: '#0a1520',
      accent: '#bae6fd',
    },
    colors: {
      primaryPurple: '#0ea5e9',
      secondaryPurple: '#0284c7',
      lightPurple: '#bae6fd',
      darkBg: '#0a1520',
      darkSurface: '#0f2132',
      darkSurfaceAlt: '#153044',
      navBg: 'rgba(10, 21, 32, 0.95)',
      navLink: '#e0f2fe',
      navLinkHover: '#38bdf8',
      textLight: '#f0f9ff',
      textMuted: '#7dd3fc',
      btnPrimaryBg: '#0ea5e9',
      btnPrimaryText: '#ffffff',
    },
  },
  {
    id: 'rose-gold',
    name: 'Rose Gold',
    description: 'Warm rose and gold tones on dark charcoal',
    category: 'dark',
    preview: {
      primary: '#f472b6',
      background: '#18101a',
      accent: '#fce7f3',
    },
    colors: {
      primaryPurple: '#f472b6',
      secondaryPurple: '#ec4899',
      lightPurple: '#fce7f3',
      darkBg: '#18101a',
      darkSurface: '#271a28',
      darkSurfaceAlt: '#382438',
      navBg: 'rgba(24, 16, 26, 0.95)',
      navLink: '#fce7f3',
      navLinkHover: '#f9a8d4',
      textLight: '#fdf2f8',
      textMuted: '#f9a8d4',
      btnPrimaryBg: '#f472b6',
      btnPrimaryText: '#ffffff',
    },
  },
  {
    id: 'amber-ember',
    name: 'Amber Ember',
    description: 'Warm amber and orange on dark brown',
    category: 'dark',
    preview: {
      primary: '#f59e0b',
      background: '#1a1408',
      accent: '#fef3c7',
    },
    colors: {
      primaryPurple: '#f59e0b',
      secondaryPurple: '#d97706',
      lightPurple: '#fef3c7',
      darkBg: '#1a1408',
      darkSurface: '#292012',
      darkSurfaceAlt: '#3d2e18',
      navBg: 'rgba(26, 20, 8, 0.95)',
      navLink: '#fef3c7',
      navLinkHover: '#fbbf24',
      textLight: '#fffbeb',
      textMuted: '#fcd34d',
      btnPrimaryBg: '#f59e0b',
      btnPrimaryText: '#1a1408',
    },
  },
  {
    id: 'crimson-night',
    name: 'Crimson Night',
    description: 'Bold red accents on deep charcoal',
    category: 'dark',
    preview: {
      primary: '#ef4444',
      background: '#18100e',
      accent: '#fecaca',
    },
    colors: {
      primaryPurple: '#ef4444',
      secondaryPurple: '#dc2626',
      lightPurple: '#fecaca',
      darkBg: '#18100e',
      darkSurface: '#271816',
      darkSurfaceAlt: '#3a2420',
      navBg: 'rgba(24, 16, 14, 0.95)',
      navLink: '#fef2f2',
      navLinkHover: '#f87171',
      textLight: '#fef2f2',
      textMuted: '#fca5a5',
      btnPrimaryBg: '#ef4444',
      btnPrimaryText: '#ffffff',
    },
  },

  // === LIGHT THEMES ===
  {
    id: 'clean-white',
    name: 'Clean White',
    description: 'Minimalist white with subtle gray accents',
    category: 'light',
    preview: {
      primary: '#6366f1',
      background: '#ffffff',
      accent: '#1e1b4b',
    },
    colors: {
      primaryPurple: '#6366f1',
      secondaryPurple: '#4f46e5',
      lightPurple: '#1e1b4b',
      darkBg: '#ffffff',
      darkSurface: '#f8fafc',
      darkSurfaceAlt: '#f1f5f9',
      navBg: 'rgba(255, 255, 255, 0.95)',
      navLink: '#334155',
      navLinkHover: '#6366f1',
      textLight: '#1e293b',
      textMuted: '#64748b',
      btnPrimaryBg: '#6366f1',
      btnPrimaryText: '#ffffff',
    },
  },
  {
    id: 'warm-cream',
    name: 'Warm Cream',
    description: 'Soft cream background with warm brown tones',
    category: 'light',
    preview: {
      primary: '#92400e',
      background: '#fffbeb',
      accent: '#451a03',
    },
    colors: {
      primaryPurple: '#92400e',
      secondaryPurple: '#78350f',
      lightPurple: '#451a03',
      darkBg: '#fffbeb',
      darkSurface: '#fef3c7',
      darkSurfaceAlt: '#fde68a',
      navBg: 'rgba(255, 251, 235, 0.95)',
      navLink: '#451a03',
      navLinkHover: '#b45309',
      textLight: '#292524',
      textMuted: '#78716c',
      btnPrimaryBg: '#92400e',
      btnPrimaryText: '#ffffff',
    },
  },
  {
    id: 'soft-sage',
    name: 'Soft Sage',
    description: 'Light sage green with natural undertones',
    category: 'light',
    preview: {
      primary: '#059669',
      background: '#f0fdf4',
      accent: '#14532d',
    },
    colors: {
      primaryPurple: '#059669',
      secondaryPurple: '#047857',
      lightPurple: '#14532d',
      darkBg: '#f0fdf4',
      darkSurface: '#dcfce7',
      darkSurfaceAlt: '#bbf7d0',
      navBg: 'rgba(240, 253, 244, 0.95)',
      navLink: '#14532d',
      navLinkHover: '#059669',
      textLight: '#1a2e1d',
      textMuted: '#4d7c5a',
      btnPrimaryBg: '#059669',
      btnPrimaryText: '#ffffff',
    },
  },
  {
    id: 'blush-pink',
    name: 'Blush Pink',
    description: 'Soft pink tones perfect for weddings',
    category: 'light',
    preview: {
      primary: '#db2777',
      background: '#fdf2f8',
      accent: '#831843',
    },
    colors: {
      primaryPurple: '#db2777',
      secondaryPurple: '#be185d',
      lightPurple: '#831843',
      darkBg: '#fdf2f8',
      darkSurface: '#fce7f3',
      darkSurfaceAlt: '#fbcfe8',
      navBg: 'rgba(253, 242, 248, 0.95)',
      navLink: '#831843',
      navLinkHover: '#db2777',
      textLight: '#3b0a24',
      textMuted: '#9d4d6f',
      btnPrimaryBg: '#db2777',
      btnPrimaryText: '#ffffff',
    },
  },
  {
    id: 'sky-blue',
    name: 'Sky Blue',
    description: 'Clean and fresh light blue palette',
    category: 'light',
    preview: {
      primary: '#0284c7',
      background: '#f0f9ff',
      accent: '#0c4a6e',
    },
    colors: {
      primaryPurple: '#0284c7',
      secondaryPurple: '#0369a1',
      lightPurple: '#0c4a6e',
      darkBg: '#f0f9ff',
      darkSurface: '#e0f2fe',
      darkSurfaceAlt: '#bae6fd',
      navBg: 'rgba(240, 249, 255, 0.95)',
      navLink: '#0c4a6e',
      navLinkHover: '#0284c7',
      textLight: '#0f2942',
      textMuted: '#4a7a96',
      btnPrimaryBg: '#0284c7',
      btnPrimaryText: '#ffffff',
    },
  },

  // === COLORFUL/VIBRANT THEMES ===
  {
    id: 'sunset-gradient',
    name: 'Sunset Glow',
    description: 'Warm sunset oranges and pinks',
    category: 'colorful',
    preview: {
      primary: '#f97316',
      background: '#1c1310',
      accent: '#fdba74',
    },
    colors: {
      primaryPurple: '#f97316',
      secondaryPurple: '#ea580c',
      lightPurple: '#fdba74',
      darkBg: '#1c1310',
      darkSurface: '#2e201a',
      darkSurfaceAlt: '#422e24',
      navBg: 'rgba(28, 19, 16, 0.95)',
      navLink: '#fed7aa',
      navLinkHover: '#fb923c',
      textLight: '#fff7ed',
      textMuted: '#fdba74',
      btnPrimaryBg: '#f97316',
      btnPrimaryText: '#ffffff',
    },
  },
  {
    id: 'electric-violet',
    name: 'Electric Violet',
    description: 'Vibrant violet with electric blue accents',
    category: 'colorful',
    preview: {
      primary: '#8b5cf6',
      background: '#0f0a1a',
      accent: '#c4b5fd',
    },
    colors: {
      primaryPurple: '#8b5cf6',
      secondaryPurple: '#7c3aed',
      lightPurple: '#c4b5fd',
      darkBg: '#0f0a1a',
      darkSurface: '#1e1530',
      darkSurfaceAlt: '#2e2048',
      navBg: 'rgba(15, 10, 26, 0.95)',
      navLink: '#ddd6fe',
      navLinkHover: '#a78bfa',
      textLight: '#ede9fe',
      textMuted: '#a78bfa',
      btnPrimaryBg: '#8b5cf6',
      btnPrimaryText: '#ffffff',
    },
  },
  {
    id: 'tropical-teal',
    name: 'Tropical Teal',
    description: 'Fresh teal with coral accents',
    category: 'colorful',
    preview: {
      primary: '#14b8a6',
      background: '#0a1614',
      accent: '#5eead4',
    },
    colors: {
      primaryPurple: '#14b8a6',
      secondaryPurple: '#0d9488',
      lightPurple: '#5eead4',
      darkBg: '#0a1614',
      darkSurface: '#132723',
      darkSurfaceAlt: '#1c3a34',
      navBg: 'rgba(10, 22, 20, 0.95)',
      navLink: '#ccfbf1',
      navLinkHover: '#2dd4bf',
      textLight: '#f0fdfa',
      textMuted: '#5eead4',
      btnPrimaryBg: '#14b8a6',
      btnPrimaryText: '#ffffff',
    },
  },
];

/**
 * Get a preset theme by ID
 */
export function getPresetTheme(id: string): PresetTheme | undefined {
  return PRESET_THEMES.find(t => t.id === id);
}

/**
 * Get themes by category
 */
export function getThemesByCategory(category: PresetTheme['category']): PresetTheme[] {
  return PRESET_THEMES.filter(t => t.category === category);
}
