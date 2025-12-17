import { Injectable, inject, signal, DOCUMENT } from '@angular/core';
import {
  Firestore,
  doc,
  getDoc,
  Timestamp
} from '@angular/fire/firestore';
import { TenantTheme } from '../models/tenant.model';

/**
 * Service for managing tenant themes and applying visual customizations
 * Handles CSS variables, fonts, logos, and custom CSS injection
 */
@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private firestore: Firestore = inject(Firestore);
  private document: Document = inject(DOCUMENT);

  /** Current active theme */
  currentTheme = signal<TenantTheme | null>(null);

  /** Loading state */
  loading = signal(false);

  /**
   * Load and apply theme for a given tenant
   * @param tenantId Tenant Firestore document ID
   */
  async loadThemeForTenant(tenantId: string): Promise<void> {
    this.loading.set(true);

    try {
      const themeDoc = await getDoc(doc(this.firestore, 'tenant-themes', tenantId));

      if (themeDoc.exists()) {
        const theme = this.convertTheme(themeDoc.id, themeDoc.data());
        this.applyTheme(theme);
        this.currentTheme.set(theme);

        console.log('[ThemeService] Theme loaded and applied:', {
          tenantId,
          hasLogo: !!theme.logo?.url,
          hasCustomCss: !!theme.customCss,
          hasFonts: !!(theme.fonts?.primary || theme.fonts?.decorative)
        });
      } else {
        console.warn('[ThemeService] No theme found for tenant:', tenantId);
        this.currentTheme.set(null);
      }
    } catch (error) {
      console.error('[ThemeService] Error loading theme:', error);
      this.currentTheme.set(null);
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * Apply theme to the document
   * Updates CSS variables, loads fonts, injects custom CSS, and updates favicon
   */
  private applyTheme(theme: TenantTheme): void {
    // 1. Apply CSS variables
    if (theme.colors) {
      this.applyCssVariables(theme.colors);
    }

    // 2. Load custom fonts
    if (theme.fonts?.primary || theme.fonts?.decorative) {
      this.loadFonts(theme.fonts);
    }

    // 3. Inject custom CSS
    if (theme.customCss) {
      this.injectCustomCss(theme.customCss);
    }

    // 4. Update favicon
    if (theme.favicon?.url) {
      this.updateFavicon(theme.favicon);
    }

    // 5. Update document title
    if (theme.seo?.title) {
      this.document.title = theme.seo.title;
    }

    // 6. Update meta description
    if (theme.seo?.description) {
      this.updateMetaDescription(theme.seo.description);
    }

    // 7. Update Open Graph image
    if (theme.seo?.ogImage) {
      this.updateOgImage(theme.seo.ogImage);
    }
  }

  /**
   * Apply CSS custom properties (CSS variables) to :root
   */
  private applyCssVariables(colors: TenantTheme['colors']): void {
    const root = this.document.documentElement;

    // Map theme color properties to CSS variable names
    const colorMap: Record<keyof TenantTheme['colors'], string> = {
      primaryPurple: '--primary-purple',
      secondaryPurple: '--secondary-purple',
      lightPurple: '--light-purple',
      mutedPurple: '--muted-purple',
      darkBg: '--dark-bg',
      darkSurface: '--dark-surface',
      darkSurfaceAlt: '--dark-surface-alt',
      textLight: '--text-light',
      textMuted: '--text-muted',
      gradientPrimary: '--gradient-primary',
      gradientText: '--gradient-text'
    };

    // Apply each color variable
    Object.entries(colorMap).forEach(([key, cssVar]) => {
      const value = colors[key as keyof TenantTheme['colors']];
      if (value) {
        root.style.setProperty(cssVar, value);
      }
    });

    // If primary or secondary colors changed, regenerate gradients
    if (colors.primaryPurple || colors.secondaryPurple) {
      const primary = colors.primaryPurple ||
        getComputedStyle(root).getPropertyValue('--primary-purple').trim();
      const secondary = colors.secondaryPurple ||
        getComputedStyle(root).getPropertyValue('--secondary-purple').trim();

      if (!colors.gradientPrimary) {
        root.style.setProperty('--gradient-primary', `linear-gradient(135deg, ${primary}, ${secondary})`);
      }

      if (!colors.gradientText) {
        const lightPurple = colors.lightPurple ||
          getComputedStyle(root).getPropertyValue('--light-purple').trim();
        root.style.setProperty('--gradient-text', `linear-gradient(135deg, ${lightPurple}, ${primary})`);
      }
    }

    console.log('[ThemeService] CSS variables applied');
  }

  /**
   * Load custom fonts from Google Fonts or other sources
   */
  private loadFonts(fonts: TenantTheme['fonts']): void {
    if (!fonts) return;

    // Remove existing custom font links
    const existingLinks = this.document.querySelectorAll('link[data-theme-font]');
    existingLinks.forEach(link => link.remove());

    // Load primary font
    if (fonts.primary?.googleFontsUrl) {
      this.addFontLink(fonts.primary.googleFontsUrl, 'primary');

      // Update CSS variable for font family
      this.document.documentElement.style.setProperty(
        '--font-primary',
        fonts.primary.family
      );

      // Update body font-family
      const bodyStyle = `${fonts.primary.family}, -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif`;
      this.document.body.style.fontFamily = bodyStyle;
    }

    // Load decorative font
    if (fonts.decorative?.googleFontsUrl) {
      this.addFontLink(fonts.decorative.googleFontsUrl, 'decorative');

      // Update CSS variable for decorative font
      this.document.documentElement.style.setProperty(
        '--font-decorative',
        fonts.decorative.family
      );
    }

    console.log('[ThemeService] Fonts loaded:', {
      primary: fonts.primary?.family,
      decorative: fonts.decorative?.family
    });
  }

  /**
   * Add font link element to document head
   */
  private addFontLink(url: string, fontType: 'primary' | 'decorative'): void {
    const link = this.document.createElement('link');
    link.rel = 'stylesheet';
    link.href = url;
    link.setAttribute('data-theme-font', fontType);

    // Add preconnect for performance
    if (!this.document.querySelector('link[rel="preconnect"][href="https://fonts.googleapis.com"]')) {
      const preconnect1 = this.document.createElement('link');
      preconnect1.rel = 'preconnect';
      preconnect1.href = 'https://fonts.googleapis.com';
      this.document.head.appendChild(preconnect1);

      const preconnect2 = this.document.createElement('link');
      preconnect2.rel = 'preconnect';
      preconnect2.href = 'https://fonts.gstatic.com';
      preconnect2.crossOrigin = 'anonymous';
      this.document.head.appendChild(preconnect2);
    }

    this.document.head.appendChild(link);
  }

  /**
   * Inject custom CSS into document head
   */
  private injectCustomCss(css: string): void {
    // Remove existing custom CSS
    const existing = this.document.getElementById('tenant-custom-css');
    if (existing) {
      existing.remove();
    }

    // Create and inject new style element
    const style = this.document.createElement('style');
    style.id = 'tenant-custom-css';
    style.textContent = css;
    this.document.head.appendChild(style);

    console.log('[ThemeService] Custom CSS injected');
  }

  /**
   * Update favicon
   */
  private updateFavicon(favicon: TenantTheme['favicon']): void {
    if (!favicon) return;

    // Find existing favicon link
    let link = this.document.querySelector("link[rel*='icon']") as HTMLLinkElement;

    // Create new link if doesn't exist
    if (!link) {
      link = this.document.createElement('link');
      link.rel = 'icon';
      this.document.head.appendChild(link);
    }

    // Update href and type
    if (favicon.url) {
      link.href = favicon.url;
      link.type = favicon.type || 'image/x-icon';
    }

    console.log('[ThemeService] Favicon updated:', favicon.url);
  }

  /**
   * Update meta description
   */
  private updateMetaDescription(description: string): void {
    let meta = this.document.querySelector('meta[name="description"]') as HTMLMetaElement;

    if (!meta) {
      meta = this.document.createElement('meta');
      meta.name = 'description';
      this.document.head.appendChild(meta);
    }

    meta.content = description;
  }

  /**
   * Update Open Graph image
   */
  private updateOgImage(imageUrl: string): void {
    let meta = this.document.querySelector('meta[property="og:image"]') as HTMLMetaElement;

    if (!meta) {
      meta = this.document.createElement('meta');
      meta.setAttribute('property', 'og:image');
      this.document.head.appendChild(meta);
    }

    meta.content = imageUrl;
  }

  /**
   * Convert Firestore document data to TenantTheme interface
   */
  private convertTheme(id: string, data: any): TenantTheme {
    return {
      id,
      tenantId: data.tenantId,
      logo: data.logo,
      favicon: data.favicon,
      colors: data.colors || {},
      fonts: data.fonts,
      customCss: data.customCss,
      layout: data.layout,
      seo: data.seo,
      social: data.social,
      createdAt: data.createdAt instanceof Timestamp
        ? data.createdAt.toDate()
        : data.createdAt,
      updatedAt: data.updatedAt instanceof Timestamp
        ? data.updatedAt.toDate()
        : data.updatedAt
    };
  }

  /**
   * Reset theme to default (remove all customizations)
   */
  resetTheme(): void {
    // Remove custom CSS
    const customCss = this.document.getElementById('tenant-custom-css');
    if (customCss) {
      customCss.remove();
    }

    // Remove custom fonts
    const fontLinks = this.document.querySelectorAll('link[data-theme-font]');
    fontLinks.forEach(link => link.remove());

    // Reset CSS variables to defaults (would need to store originals)
    // For now, just clear the theme
    this.currentTheme.set(null);

    console.log('[ThemeService] Theme reset to defaults');
  }

  /**
   * Utility: Convert camelCase to kebab-case
   */
  private camelToKebab(str: string): string {
    return str.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
  }
}
