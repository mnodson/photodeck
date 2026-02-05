import { Component, inject, signal, effect, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, FormsModule, Validators } from '@angular/forms';
import { ThemeService } from '../services/theme.service';
import { TenantService } from '../services/tenant.service';
import { Storage, ref, uploadBytes, getDownloadURL } from '@angular/fire/storage';
import { TenantTheme } from '../models/tenant.model';
import { ColorPickerAlphaComponent } from './editor/color-picker-alpha.component';
import { PRESET_THEMES, PresetTheme, getPresetTheme } from '../config/preset-themes';

// Popular Google Fonts organized by category
const FONT_OPTIONS = {
  sansSerif: [
    { value: '', label: 'System Default' },
    { value: 'Inter', label: 'Inter' },
    { value: 'Roboto', label: 'Roboto' },
    { value: 'Open Sans', label: 'Open Sans' },
    { value: 'Lato', label: 'Lato' },
    { value: 'Montserrat', label: 'Montserrat' },
    { value: 'Poppins', label: 'Poppins' },
    { value: 'Nunito', label: 'Nunito' },
    { value: 'Raleway', label: 'Raleway' },
    { value: 'Work Sans', label: 'Work Sans' },
    { value: 'Source Sans Pro', label: 'Source Sans Pro' },
    { value: 'DM Sans', label: 'DM Sans' },
    { value: 'Outfit', label: 'Outfit' },
  ],
  serif: [
    { value: '', label: 'None' },
    { value: 'Playfair Display', label: 'Playfair Display' },
    { value: 'Cormorant', label: 'Cormorant' },
    { value: 'Cormorant SC', label: 'Cormorant SC' },
    { value: 'Lora', label: 'Lora' },
    { value: 'Merriweather', label: 'Merriweather' },
    { value: 'Libre Baskerville', label: 'Libre Baskerville' },
    { value: 'Crimson Text', label: 'Crimson Text' },
    { value: 'EB Garamond', label: 'EB Garamond' },
    { value: 'Spectral', label: 'Spectral' },
  ],
  display: [
    { value: '', label: 'None' },
    { value: 'Abril Fatface', label: 'Abril Fatface' },
    { value: 'Bebas Neue', label: 'Bebas Neue' },
    { value: 'Josefin Sans', label: 'Josefin Sans' },
    { value: 'Oswald', label: 'Oswald' },
    { value: 'Quicksand', label: 'Quicksand' },
    { value: 'Righteous', label: 'Righteous' },
  ]
};

@Component({
  selector: 'app-theme-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, FormsModule, ColorPickerAlphaComponent],
  template: `
    <div class="theme-settings-section">
      <div class="section-header" (click)="expanded.set(!expanded())">
        <div class="section-info">
          <h2>
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="3"></circle>
              <path d="M12 1v6M12 17v6M4.22 4.22l4.24 4.24M15.54 15.54l4.24 4.24M1 12h6M17 12h6M4.22 19.78l4.24-4.24M15.54 8.46l4.24-4.24"></path>
            </svg>
            Public Site Theme
          </h2>
          <p>Customize your public website appearance</p>
        </div>
        <button class="btn-expand" [class.expanded]="expanded()">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </button>
      </div>

      @if (expanded()) {
        <div class="theme-content">
          <!-- Admin Note -->
          <div class="admin-note">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="16" x2="12" y2="12"></line>
              <line x1="12" y1="8" x2="12.01" y2="8"></line>
            </svg>
            <span>These settings apply to your public website only. Admin pages use the default styling.</span>
          </div>

          @if (error()) {
            <div class="error-message">
              {{ error() }}
              <button class="btn-dismiss" (click)="error.set('')">×</button>
            </div>
          }

          @if (success()) {
            <div class="success-message">{{ success() }}</div>
          }

          <!-- Tab Navigation -->
          <div class="tab-nav">
            <button
              class="tab-btn"
              [class.active]="activeTab() === 'identity'"
              (click)="activeTab.set('identity')">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                <circle cx="8.5" cy="8.5" r="1.5"></circle>
                <polyline points="21 15 16 10 5 21"></polyline>
              </svg>
              Identity
            </button>
            <button
              class="tab-btn"
              [class.active]="activeTab() === 'colors'"
              (click)="activeTab.set('colors')">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path>
              </svg>
              Colors
            </button>
            <button
              class="tab-btn"
              [class.active]="activeTab() === 'typography'"
              (click)="activeTab.set('typography')">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="4 7 4 4 20 4 20 7"></polyline>
                <line x1="9" y1="20" x2="15" y2="20"></line>
                <line x1="12" y1="4" x2="12" y2="20"></line>
              </svg>
              Fonts
            </button>
            <button
              class="tab-btn"
              [class.active]="activeTab() === 'advanced'"
              (click)="activeTab.set('advanced')">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="16 18 22 12 16 6"></polyline>
                <polyline points="8 6 2 12 8 18"></polyline>
              </svg>
              Advanced
            </button>
          </div>

          <!-- Identity Tab -->
          @if (activeTab() === 'identity') {
            <div class="tab-content">
              <!-- Browser Preview -->
              <div class="browser-preview">
                <div class="browser-frame">
                  <div class="browser-header">
                    <div class="browser-tabs">
                      <div class="browser-tab active">
                        @if (logoPreview() || currentTheme()?.logo?.url) {
                          <img [src]="logoPreview() || currentTheme()?.logo?.url" class="tab-favicon-img" alt="favicon">
                        } @else {
                          <svg class="tab-favicon" xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                          </svg>
                        }
                        <span class="tab-title">{{ siteForm.get('title')?.value || 'Your Site Title' }}</span>
                        <span class="tab-close">×</span>
                      </div>
                    </div>
                    <div class="browser-controls">
                      <span class="control-dot"></span>
                      <span class="control-dot"></span>
                      <span class="control-dot"></span>
                    </div>
                  </div>
                </div>
                <span class="preview-label">Browser tab preview</span>
              </div>

              <div class="settings-grid">
                <!-- Site Title & Description -->
                <div class="settings-panel">
                  <h4>Site Information</h4>
                  <form [formGroup]="siteForm" class="form-stack">
                    <div class="form-field">
                      <label for="siteTitle">Site Title</label>
                      <input
                        id="siteTitle"
                        type="text"
                        formControlName="title"
                        placeholder="Enter your website title">
                    </div>
                    <div class="form-field">
                      <label for="siteDescription">Meta Description</label>
                      <textarea
                        id="siteDescription"
                        formControlName="description"
                        placeholder="Brief description for search engines"
                        rows="2"></textarea>
                      <span class="char-count">{{ siteForm.get('description')?.value?.length || 0 }}/160</span>
                    </div>
                  </form>
                </div>

                <!-- Logo & Favicon -->
                <div class="settings-panel">
                  <h4>Brand Assets</h4>
                  <div class="upload-row">
                    <div class="upload-item">
                      <span class="upload-label">Logo</span>
                      <div class="upload-box" [class.has-image]="logoPreview() || currentTheme()?.logo?.url">
                        @if (logoPreview() || currentTheme()?.logo?.url) {
                          <img [src]="logoPreview() || currentTheme()?.logo?.url" alt="Logo">
                          <button class="btn-remove-asset" (click)="removeLogo()" type="button">
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                              <line x1="18" y1="6" x2="6" y2="18"></line>
                              <line x1="6" y1="6" x2="18" y2="18"></line>
                            </svg>
                          </button>
                        } @else {
                          <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                            <rect x="3" y="3" width="18" height="18" rx="2"></rect>
                            <circle cx="8.5" cy="8.5" r="1.5"></circle>
                            <polyline points="21 15 16 10 5 21"></polyline>
                          </svg>
                        }
                      </div>
                      <label class="btn-upload-small">
                        <input type="file" accept="image/*" (change)="onLogoSelected($event)" hidden>
                        {{ logoPreview() || currentTheme()?.logo?.url ? 'Change' : 'Upload' }}
                      </label>
                    </div>

                    <div class="upload-item">
                      <span class="upload-label">Favicon</span>
                      <div class="upload-box small" [class.has-image]="faviconPreview() || currentTheme()?.favicon?.url">
                        @if (faviconPreview() || currentTheme()?.favicon?.url) {
                          <img [src]="faviconPreview() || currentTheme()?.favicon?.url" alt="Favicon">
                          <button class="btn-remove-asset" (click)="removeFavicon()" type="button">
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                              <line x1="18" y1="6" x2="6" y2="18"></line>
                              <line x1="6" y1="6" x2="18" y2="18"></line>
                            </svg>
                          </button>
                        } @else {
                          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                            <rect x="3" y="3" width="18" height="18" rx="2"></rect>
                          </svg>
                        }
                      </div>
                      <label class="btn-upload-small">
                        <input type="file" accept="image/png,image/x-icon,.ico" (change)="onFaviconSelected($event)" hidden>
                        {{ faviconPreview() || currentTheme()?.favicon?.url ? 'Change' : 'Upload' }}
                      </label>
                      <span class="upload-hint">32×32 PNG/ICO</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          }

          <!-- Colors Tab -->
          @if (activeTab() === 'colors') {
            <div class="tab-content">
              <!-- Theme Selector -->
              <div class="theme-selector-section">
                <div class="theme-selector-header">
                  <h4>Choose a Theme</h4>
                  <p>Select a pre-designed color palette for your site</p>
                </div>

                <!-- Theme Category Tabs -->
                <div class="theme-category-tabs">
                  <button
                    class="category-tab"
                    [class.active]="themeCategory() === 'dark'"
                    (click)="themeCategory.set('dark')">
                    Dark Themes
                  </button>
                  <button
                    class="category-tab"
                    [class.active]="themeCategory() === 'light'"
                    (click)="themeCategory.set('light')">
                    Light Themes
                  </button>
                  <button
                    class="category-tab"
                    [class.active]="themeCategory() === 'colorful'"
                    (click)="themeCategory.set('colorful')">
                    Colorful
                  </button>
                </div>

                <!-- Theme Grid -->
                <div class="theme-grid">
                  @for (theme of filteredThemes(); track theme.id) {
                    <button
                      class="theme-card"
                      [class.selected]="selectedThemeId() === theme.id"
                      (click)="selectTheme(theme)">
                      <div class="theme-preview">
                        <div class="preview-bar" [style.background]="theme.preview.background">
                          <div class="preview-nav" [style.background]="theme.preview.primary"></div>
                        </div>
                        <div class="preview-content" [style.background]="theme.preview.background">
                          <div class="preview-accent" [style.background]="theme.preview.primary"></div>
                          <div class="preview-text" [style.background]="theme.preview.accent"></div>
                          <div class="preview-text short" [style.background]="theme.preview.accent" style="opacity: 0.5"></div>
                        </div>
                      </div>
                      <div class="theme-info">
                        <span class="theme-name">{{ theme.name }}</span>
                        <span class="theme-desc">{{ theme.description }}</span>
                      </div>
                      @if (selectedThemeId() === theme.id) {
                        <div class="selected-badge">
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                            <polyline points="20 6 9 17 4 12"></polyline>
                          </svg>
                        </div>
                      }
                    </button>
                  }
                </div>
              </div>

              <!-- Advanced Color Customization (Premium+ only) -->
              @if (canCustomizeColors()) {
                <div class="advanced-colors-section">
                  <div class="advanced-colors-header">
                    <h4>
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M12 20h9"></path>
                        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                      </svg>
                      Customize Colors
                    </h4>
                    <p>Fine-tune individual colors to match your brand perfectly</p>
                  </div>

                  <div class="color-editor">
                    <!-- Left: Section List -->
                    <div class="color-sections-list">
                  <button
                    class="section-item"
                    [class.active]="activeColorSection() === 'brand'"
                    (click)="activeColorSection.set('brand')">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <circle cx="13.5" cy="6.5" r="2.5"/>
                      <circle cx="17.5" cy="10.5" r="2.5"/>
                      <circle cx="8.5" cy="7.5" r="2.5"/>
                      <circle cx="6.5" cy="12.5" r="2.5"/>
                      <path d="M12 22a7 7 0 0 0 7-7c0-2-1-4-3-6-1.5-1.5-3-3-4-6-1 3-2.5 4.5-4 6-2 2-3 4-3 6a7 7 0 0 0 7 7z"/>
                    </svg>
                    <span>Brand</span>
                  </button>
                  <button
                    class="section-item"
                    [class.active]="activeColorSection() === 'backgrounds'"
                    (click)="activeColorSection.set('backgrounds')">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                    </svg>
                    <span>Backgrounds</span>
                  </button>
                  <button
                    class="section-item"
                    [class.active]="activeColorSection() === 'navigation'"
                    (click)="activeColorSection.set('navigation')">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <line x1="3" y1="12" x2="21" y2="12"/>
                      <line x1="3" y1="6" x2="21" y2="6"/>
                      <line x1="3" y1="18" x2="21" y2="18"/>
                    </svg>
                    <span>Navigation</span>
                  </button>
                  <button
                    class="section-item"
                    [class.active]="activeColorSection() === 'text'"
                    (click)="activeColorSection.set('text')">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <polyline points="4 7 4 4 20 4 20 7"/>
                      <line x1="9" y1="20" x2="15" y2="20"/>
                      <line x1="12" y1="4" x2="12" y2="20"/>
                    </svg>
                    <span>Text</span>
                  </button>
                  <button
                    class="section-item"
                    [class.active]="activeColorSection() === 'buttons'"
                    (click)="activeColorSection.set('buttons')">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <rect x="3" y="8" width="18" height="8" rx="4"/>
                    </svg>
                    <span>Buttons</span>
                  </button>
                </div>

                <!-- Right: Color Options -->
                <div class="color-options-panel">
                  @if (activeColorSection() === 'brand') {
                    <div class="options-header">
                      <h4>Brand Colors</h4>
                      <p>Your primary brand identity colors used for accents and highlights</p>
                    </div>
                    <div class="options-list">
                      <div class="color-option">
                        <div class="option-info">
                          <span class="option-label">Primary Color</span>
                          <span class="option-desc">Main brand color for buttons, links, and key accents</span>
                        </div>
                        <app-color-picker-alpha
                          [value]="colors['primaryPurple']"
                          [label]="''"
                          [defaultColor]="'#c084fc'"
                          (valueChange)="updateColor('primaryPurple', $event)">
                        </app-color-picker-alpha>
                      </div>
                      <div class="color-option">
                        <div class="option-info">
                          <span class="option-label">Secondary Color</span>
                          <span class="option-desc">Used for gradients and hover states</span>
                        </div>
                        <app-color-picker-alpha
                          [value]="colors['secondaryPurple']"
                          [label]="''"
                          [defaultColor]="'#9333ea'"
                          (valueChange)="updateColor('secondaryPurple', $event)">
                        </app-color-picker-alpha>
                      </div>
                      <div class="color-option">
                        <div class="option-info">
                          <span class="option-label">Accent Color</span>
                          <span class="option-desc">Highlights, headings, and decorative elements</span>
                        </div>
                        <app-color-picker-alpha
                          [value]="colors['lightPurple']"
                          [label]="''"
                          [defaultColor]="'#e6d7ff'"
                          (valueChange)="updateColor('lightPurple', $event)">
                        </app-color-picker-alpha>
                      </div>
                    </div>
                  }

                  @if (activeColorSection() === 'backgrounds') {
                    <div class="options-header">
                      <h4>Background Colors</h4>
                      <p>Page and surface background colors</p>
                    </div>
                    <div class="options-list">
                      <div class="color-option">
                        <div class="option-info">
                          <span class="option-label">Page Background</span>
                          <span class="option-desc">Main page background color</span>
                        </div>
                        <app-color-picker-alpha
                          [value]="colors['darkBg']"
                          [label]="''"
                          [defaultColor]="'#0f0a19'"
                          (valueChange)="updateColor('darkBg', $event)">
                        </app-color-picker-alpha>
                      </div>
                      <div class="color-option">
                        <div class="option-info">
                          <span class="option-label">Card Background</span>
                          <span class="option-desc">Cards, panels, and elevated surfaces</span>
                        </div>
                        <app-color-picker-alpha
                          [value]="colors['darkSurface']"
                          [label]="''"
                          [defaultColor]="'#1e1428'"
                          (valueChange)="updateColor('darkSurface', $event)">
                        </app-color-picker-alpha>
                      </div>
                      <div class="color-option">
                        <div class="option-info">
                          <span class="option-label">Alternate Surface</span>
                          <span class="option-desc">Secondary surfaces and alternate areas</span>
                        </div>
                        <app-color-picker-alpha
                          [value]="colors['darkSurfaceAlt']"
                          [label]="''"
                          [defaultColor]="'#2a1f3d'"
                          (valueChange)="updateColor('darkSurfaceAlt', $event)">
                        </app-color-picker-alpha>
                      </div>
                    </div>
                  }

                  @if (activeColorSection() === 'navigation') {
                    <div class="options-header">
                      <h4>Navigation Colors</h4>
                      <p>Header and menu bar styling</p>
                    </div>
                    <div class="options-list">
                      <div class="color-option">
                        <div class="option-info">
                          <span class="option-label">Navigation Background</span>
                          <span class="option-desc">Header bar background (supports transparency)</span>
                        </div>
                        <app-color-picker-alpha
                          [value]="colors['navBg']"
                          [label]="''"
                          [defaultColor]="'rgba(15, 10, 25, 0.95)'"
                          (valueChange)="updateColor('navBg', $event)">
                        </app-color-picker-alpha>
                      </div>
                      <div class="color-option">
                        <div class="option-info">
                          <span class="option-label">Link Color</span>
                          <span class="option-desc">Default navigation link color</span>
                        </div>
                        <app-color-picker-alpha
                          [value]="colors['navLink']"
                          [label]="''"
                          [defaultColor]="'#e6d7ff'"
                          (valueChange)="updateColor('navLink', $event)">
                        </app-color-picker-alpha>
                      </div>
                      <div class="color-option">
                        <div class="option-info">
                          <span class="option-label">Link Hover Color</span>
                          <span class="option-desc">Color when hovering over links</span>
                        </div>
                        <app-color-picker-alpha
                          [value]="colors['navLinkHover']"
                          [label]="''"
                          [defaultColor]="'#c084fc'"
                          (valueChange)="updateColor('navLinkHover', $event)">
                        </app-color-picker-alpha>
                      </div>
                    </div>
                  }

                  @if (activeColorSection() === 'text') {
                    <div class="options-header">
                      <h4>Text Colors</h4>
                      <p>Typography and content colors</p>
                    </div>
                    <div class="options-list">
                      <div class="color-option">
                        <div class="option-info">
                          <span class="option-label">Primary Text</span>
                          <span class="option-desc">Main body text and headings</span>
                        </div>
                        <app-color-picker-alpha
                          [value]="colors['textLight']"
                          [label]="''"
                          [defaultColor]="'#e6d7ff'"
                          (valueChange)="updateColor('textLight', $event)">
                        </app-color-picker-alpha>
                      </div>
                      <div class="color-option">
                        <div class="option-info">
                          <span class="option-label">Muted Text</span>
                          <span class="option-desc">Secondary text and captions</span>
                        </div>
                        <app-color-picker-alpha
                          [value]="colors['textMuted']"
                          [label]="''"
                          [defaultColor]="'#b8a9d1'"
                          (valueChange)="updateColor('textMuted', $event)">
                        </app-color-picker-alpha>
                      </div>
                    </div>
                  }

                  @if (activeColorSection() === 'buttons') {
                    <div class="options-header">
                      <h4>Button Colors</h4>
                      <p>Primary button styling</p>
                    </div>
                    <div class="options-list">
                      <div class="color-option">
                        <div class="option-info">
                          <span class="option-label">Button Background</span>
                          <span class="option-desc">Primary button fill color</span>
                        </div>
                        <app-color-picker-alpha
                          [value]="colors['btnPrimaryBg']"
                          [label]="''"
                          [defaultColor]="'#c084fc'"
                          (valueChange)="updateColor('btnPrimaryBg', $event)">
                        </app-color-picker-alpha>
                      </div>
                      <div class="color-option">
                        <div class="option-info">
                          <span class="option-label">Button Text</span>
                          <span class="option-desc">Text color on buttons</span>
                        </div>
                        <app-color-picker-alpha
                          [value]="colors['btnPrimaryText']"
                          [label]="''"
                          [defaultColor]="'#ffffff'"
                          (valueChange)="updateColor('btnPrimaryText', $event)">
                        </app-color-picker-alpha>
                      </div>
                    </div>
                    <div class="button-preview-box">
                      <span class="preview-label">Preview</span>
                      <button
                        class="preview-btn"
                        [style.background]="colors['btnPrimaryBg'] || '#c084fc'"
                        [style.color]="colors['btnPrimaryText'] || '#ffffff'">
                        Sample Button
                      </button>
                    </div>
                  }
                </div>
              </div>
                </div>
              } @else {
                <!-- Upgrade Notice for Basic Tier -->
                <div class="upgrade-notice">
                  <div class="upgrade-icon">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M12 20h9"></path>
                      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                    </svg>
                  </div>
                  <div class="upgrade-content">
                    <h5>Want to customize individual colors?</h5>
                    <p>Upgrade to Premium or Enterprise to fine-tune colors and create a unique look for your brand.</p>
                    <a routerLink="/billing-admin" class="btn-upgrade-link">View Upgrade Options</a>
                  </div>
                </div>
              }
            </div>
          }

          <!-- Typography Tab -->
          @if (activeTab() === 'typography') {
            <div class="tab-content">
              <div class="typography-sections">
                <div class="font-section">
                  <h4>Body Font</h4>
                  <p class="section-desc">Used for paragraphs and general text content</p>
                  <div class="font-selector">
                    <select
                      [value]="fonts.primaryFamily"
                      (change)="updateFont('primaryFamily', $any($event.target).value)">
                      <optgroup label="Sans-Serif">
                        @for (font of fontOptions.sansSerif; track font.value) {
                          <option [value]="font.value">{{ font.label }}</option>
                        }
                      </optgroup>
                      <optgroup label="Serif">
                        @for (font of fontOptions.serif; track font.value) {
                          <option [value]="font.value">{{ font.label }}</option>
                        }
                      </optgroup>
                    </select>
                    <div class="font-preview" [style.font-family]="fonts.primaryFamily || 'inherit'">
                      The quick brown fox jumps over the lazy dog.
                    </div>
                  </div>
                </div>

                <div class="font-section">
                  <h4>Heading Font</h4>
                  <p class="section-desc">Used for headings and decorative text (optional)</p>
                  <div class="font-selector">
                    <select
                      [value]="fonts.decorativeFamily"
                      (change)="updateFont('decorativeFamily', $any($event.target).value)">
                      <optgroup label="Sans-Serif">
                        @for (font of fontOptions.sansSerif; track font.value) {
                          <option [value]="font.value">{{ font.label }}</option>
                        }
                      </optgroup>
                      <optgroup label="Serif">
                        @for (font of fontOptions.serif; track font.value) {
                          <option [value]="font.value">{{ font.label }}</option>
                        }
                      </optgroup>
                      <optgroup label="Display">
                        @for (font of fontOptions.display; track font.value) {
                          <option [value]="font.value">{{ font.label }}</option>
                        }
                      </optgroup>
                    </select>
                    <div class="font-preview heading" [style.font-family]="fonts.decorativeFamily || 'inherit'">
                      Beautiful Headlines
                    </div>
                  </div>
                </div>

                <div class="font-info">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="16" x2="12" y2="12"></line>
                    <line x1="12" y1="8" x2="12.01" y2="8"></line>
                  </svg>
                  <span>Fonts are loaded from Google Fonts and may take a moment to apply.</span>
                </div>
              </div>
            </div>
          }

          <!-- Advanced Tab -->
          @if (activeTab() === 'advanced') {
            <div class="tab-content">
              <div class="advanced-section">
                <h4>Custom CSS</h4>
                <p class="section-desc">Add custom styles to your public pages (advanced users)</p>
                <div class="code-editor-wrapper">
                  <textarea
                    [(ngModel)]="customCss"
                    placeholder="/* Custom CSS */&#10;.my-class {&#10;  color: var(--primary-purple);&#10;}"
                    rows="10"
                    class="code-editor"
                    spellcheck="false"></textarea>
                </div>
                <div class="css-tips">
                  <span class="tip-title">Available Variables:</span>
                  <code>--primary-purple</code>
                  <code>--secondary-purple</code>
                  <code>--dark-bg</code>
                  <code>--text-light</code>
                </div>
              </div>
            </div>
          }

          <!-- Save Button -->
          <div class="theme-actions">
            <button
              class="btn-save"
              (click)="saveTheme()"
              [disabled]="saving()">
              @if (saving()) {
                <div class="spinner"></div>
                <span>Saving...</span>
              } @else {
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path>
                  <polyline points="17 21 17 13 7 13 7 21"></polyline>
                  <polyline points="7 3 7 8 15 8"></polyline>
                </svg>
                <span>Save Theme</span>
              }
            </button>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .theme-settings-section {
      background: rgba(30, 20, 40, 0.6);
      border: 1px solid rgba(192, 132, 252, 0.3);
      border-radius: 12px;
      margin-bottom: 3rem;
      overflow: hidden;
    }

    .section-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 1.25rem 1.5rem;
      cursor: pointer;
      transition: background 0.3s;

      &:hover {
        background: rgba(192, 132, 252, 0.05);
      }

      .section-info {
        h2 {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          font-size: 1.35rem;
          font-weight: 400;
          color: var(--light-purple, #e6d7ff);
          margin: 0 0 0.35rem 0;

          svg { color: var(--primary-purple, #c084fc); }
        }

        p {
          color: var(--text-muted, #b8a9d1);
          font-size: 0.9rem;
          margin: 0;
        }
      }

      .btn-expand {
        background: transparent;
        border: 1px solid rgba(192, 132, 252, 0.3);
        border-radius: 8px;
        padding: 0.4rem;
        color: var(--light-purple, #e6d7ff);
        cursor: pointer;
        transition: all 0.3s;

        svg { transition: transform 0.3s; }
        &.expanded svg { transform: rotate(180deg); }
        &:hover {
          background: rgba(192, 132, 252, 0.1);
          border-color: var(--primary-purple, #c084fc);
        }
      }
    }

    .theme-content {
      padding: 0 1.5rem 1.5rem;
      border-top: 1px solid rgba(192, 132, 252, 0.15);
    }

    .admin-note {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      padding: 0.75rem 1rem;
      background: rgba(59, 130, 246, 0.08);
      border: 1px solid rgba(59, 130, 246, 0.25);
      border-radius: 8px;
      color: #60a5fa;
      font-size: 0.85rem;
      margin: 1rem 0;

      svg { flex-shrink: 0; }
    }

    .error-message {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.75rem 1rem;
      background: rgba(239, 68, 68, 0.1);
      border: 1px solid rgba(239, 68, 68, 0.3);
      border-radius: 8px;
      color: #f87171;
      margin-bottom: 1rem;
    }

    .success-message {
      padding: 0.75rem 1rem;
      background: rgba(34, 197, 94, 0.1);
      border: 1px solid rgba(34, 197, 94, 0.3);
      border-radius: 8px;
      color: #4ade80;
      margin-bottom: 1rem;
    }

    .btn-dismiss {
      background: transparent;
      border: none;
      color: inherit;
      font-size: 1.25rem;
      cursor: pointer;
      padding: 0;
      opacity: 0.7;
      &:hover { opacity: 1; }
    }

    /* Tab Navigation */
    .tab-nav {
      display: flex;
      gap: 0.5rem;
      margin: 1rem 0;
      padding-bottom: 1rem;
      border-bottom: 1px solid rgba(192, 132, 252, 0.15);
      overflow-x: auto;
    }

    .tab-btn {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.6rem 1rem;
      background: transparent;
      border: 1px solid rgba(192, 132, 252, 0.2);
      border-radius: 8px;
      color: var(--text-muted, #b8a9d1);
      font-size: 0.85rem;
      cursor: pointer;
      transition: all 0.2s;
      white-space: nowrap;

      &:hover {
        background: rgba(192, 132, 252, 0.08);
        border-color: rgba(192, 132, 252, 0.4);
        color: var(--light-purple, #e6d7ff);
      }

      &.active {
        background: rgba(192, 132, 252, 0.15);
        border-color: var(--primary-purple, #c084fc);
        color: var(--light-purple, #e6d7ff);
      }
    }

    .tab-content {
      padding: 0.5rem 0;
    }

    /* Settings Grid */
    .settings-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 1.25rem;
    }

    .settings-panel {
      background: rgba(15, 10, 25, 0.4);
      border: 1px solid rgba(192, 132, 252, 0.12);
      border-radius: 10px;
      padding: 1.25rem;

      h4 {
        font-size: 1rem;
        font-weight: 500;
        color: var(--light-purple, #e6d7ff);
        margin: 0 0 1rem 0;
      }
    }

    /* Browser Preview */
    .browser-preview {
      margin-bottom: 1.25rem;
    }

    .browser-frame {
      background: rgba(30, 30, 40, 0.9);
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.25);
    }

    .browser-header {
      background: rgba(45, 40, 55, 0.95);
      padding: 0.4rem 0.6rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .browser-tabs { display: flex; flex: 1; }

    .browser-tab {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      padding: 0.4rem 0.6rem;
      background: rgba(30, 30, 40, 0.9);
      border-radius: 5px 5px 0 0;
      max-width: 180px;
    }

    .tab-favicon {
      flex-shrink: 0;
      color: var(--primary-purple, #c084fc);
      opacity: 0.8;
    }

    .tab-favicon-img {
      width: 14px;
      height: 14px;
      object-fit: contain;
    }

    .tab-title {
      color: var(--light-purple, #e6d7ff);
      font-size: 0.7rem;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .tab-close {
      color: var(--text-muted);
      font-size: 0.8rem;
      opacity: 0.5;
    }

    .browser-controls {
      display: flex;
      gap: 0.3rem;
    }

    .control-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #6b5b7a;
    }

    .preview-label {
      display: block;
      color: var(--text-muted);
      font-size: 0.7rem;
      margin-top: 0.4rem;
    }

    /* Form Stack */
    .form-stack {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    .form-field {
      label {
        display: block;
        color: var(--light-purple, #e6d7ff);
        font-size: 0.8rem;
        font-weight: 500;
        margin-bottom: 0.4rem;
      }

      input, textarea {
        width: 100%;
        padding: 0.65rem 0.85rem;
        background: rgba(15, 10, 25, 0.5);
        border: 1px solid rgba(192, 132, 252, 0.25);
        border-radius: 6px;
        color: var(--light-purple, #e6d7ff);
        font-size: 0.9rem;
        box-sizing: border-box;

        &::placeholder {
          color: var(--text-muted);
          opacity: 0.5;
        }

        &:focus {
          outline: none;
          border-color: var(--primary-purple, #c084fc);
          background: rgba(15, 10, 25, 0.7);
        }
      }

      textarea {
        resize: vertical;
        min-height: 50px;
      }

      .char-count {
        display: block;
        text-align: right;
        color: var(--text-muted);
        font-size: 0.7rem;
        margin-top: 0.3rem;
      }
    }

    /* Upload Row */
    .upload-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1.5rem;
    }

    .upload-item {
      display: flex;
      flex-direction: column;
      align-items: center;

      .upload-label {
        display: block;
        color: var(--light-purple);
        font-size: 0.8rem;
        font-weight: 500;
        margin-bottom: 0.6rem;
      }
    }

    .upload-box {
      width: 100%;
      max-width: 120px;
      aspect-ratio: 1;
      background: rgba(15, 10, 25, 0.5);
      border: 2px dashed rgba(192, 132, 252, 0.25);
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--text-muted);
      position: relative;
      overflow: hidden;
      margin-bottom: 0.6rem;

      svg { opacity: 0.4; }

      &.small {
        max-width: 120px;
      }

      &.has-image {
        border-style: solid;
        border-color: rgba(34, 197, 94, 0.4);

        img {
          max-width: 80%;
          max-height: 80%;
          object-fit: contain;
        }
      }

      .btn-remove-asset {
        position: absolute;
        top: 6px;
        right: 6px;
        width: 22px;
        height: 22px;
        background: rgba(239, 68, 68, 0.9);
        border: none;
        border-radius: 50%;
        color: white;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        opacity: 0;
        transition: opacity 0.2s;
      }

      &:hover .btn-remove-asset { opacity: 1; }
    }

    .btn-upload-small {
      display: inline-block;
      padding: 0.4rem 1rem;
      background: transparent;
      border: 1px solid rgba(192, 132, 252, 0.35);
      border-radius: 6px;
      color: var(--light-purple);
      font-size: 0.8rem;
      cursor: pointer;
      transition: all 0.2s;

      &:hover {
        background: rgba(192, 132, 252, 0.1);
        border-color: var(--primary-purple);
      }
    }

    .upload-hint {
      display: block;
      color: var(--text-muted);
      font-size: 0.7rem;
      margin-top: 0.4rem;
    }

    /* Color Editor - 2 Column Layout */
    .color-editor {
      display: grid;
      grid-template-columns: 180px 1fr;
      gap: 1.5rem;
      min-height: 320px;
    }

    .color-sections-list {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
      background: rgba(15, 10, 25, 0.4);
      border: 1px solid rgba(192, 132, 252, 0.12);
      border-radius: 10px;
      padding: 0.5rem;
    }

    .section-item {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      padding: 0.7rem 0.85rem;
      background: transparent;
      border: none;
      border-radius: 8px;
      color: var(--text-muted, #b8a9d1);
      font-size: 0.85rem;
      cursor: pointer;
      transition: all 0.2s;
      text-align: left;

      svg {
        flex-shrink: 0;
        opacity: 0.7;
      }

      &:hover {
        background: rgba(192, 132, 252, 0.08);
        color: var(--light-purple, #e6d7ff);

        svg { opacity: 1; }
      }

      &.active {
        background: rgba(192, 132, 252, 0.15);
        color: var(--light-purple, #e6d7ff);

        svg {
          color: var(--primary-purple, #c084fc);
          opacity: 1;
        }
      }
    }

    .color-options-panel {
      background: rgba(15, 10, 25, 0.4);
      border: 1px solid rgba(192, 132, 252, 0.12);
      border-radius: 10px;
      padding: 1.25rem;
    }

    .options-header {
      margin-bottom: 1.25rem;
      padding-bottom: 1rem;
      border-bottom: 1px solid rgba(192, 132, 252, 0.1);

      h4 {
        font-size: 1.05rem;
        font-weight: 500;
        color: var(--light-purple, #e6d7ff);
        margin: 0 0 0.35rem 0;
      }

      p {
        color: var(--text-muted, #b8a9d1);
        font-size: 0.8rem;
        margin: 0;
      }
    }

    .options-list {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    .color-option {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1.5rem;
      padding: 0.85rem 1rem;
      background: rgba(15, 10, 25, 0.3);
      border: 1px solid rgba(192, 132, 252, 0.08);
      border-radius: 8px;

      .option-info {
        flex: 1;
        min-width: 0;
      }

      .option-label {
        display: block;
        color: var(--light-purple, #e6d7ff);
        font-size: 0.9rem;
        font-weight: 500;
        margin-bottom: 0.2rem;
      }

      .option-desc {
        display: block;
        color: var(--text-muted, #b8a9d1);
        font-size: 0.75rem;
      }

      app-color-picker-alpha {
        flex-shrink: 0;
        //width: 140px;
      }
    }

    .button-preview-box {
      margin-top: 1.25rem;
      padding: 1rem;
      background: rgba(15, 10, 25, 0.3);
      border: 1px solid rgba(192, 132, 252, 0.08);
      border-radius: 8px;
      text-align: center;

      .preview-label {
        display: block;
        color: var(--text-muted, #b8a9d1);
        font-size: 0.75rem;
        margin-bottom: 0.75rem;
      }

      .preview-btn {
        padding: 0.6rem 1.75rem;
        border: none;
        border-radius: 8px;
        font-size: 0.9rem;
        font-weight: 500;
        cursor: default;
      }
    }

    /* Typography Sections */
    .typography-sections {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }

    .font-section {
      h4 {
        font-size: 1rem;
        font-weight: 500;
        color: var(--light-purple);
        margin: 0 0 0.25rem 0;
      }

      .section-desc {
        color: var(--text-muted);
        font-size: 0.8rem;
        margin: 0 0 1rem 0;
      }
    }

    .font-selector {
      select {
        width: 100%;
        padding: 0.7rem 1rem;
        background: rgba(15, 10, 25, 0.5);
        border: 1px solid rgba(192, 132, 252, 0.25);
        border-radius: 6px;
        color: var(--light-purple);
        font-size: 0.9rem;
        cursor: pointer;

        &:focus {
          outline: none;
          border-color: var(--primary-purple);
        }

        optgroup {
          background: #1a1025;
          color: var(--text-muted);
          font-weight: 600;
        }

        option {
          background: #1a1025;
          color: var(--light-purple);
          padding: 0.5rem;
        }
      }

      .font-preview {
        margin-top: 0.75rem;
        padding: 1rem;
        background: rgba(15, 10, 25, 0.4);
        border-radius: 6px;
        color: var(--light-purple);
        font-size: 1rem;

        &.heading {
          font-size: 1.5rem;
          font-weight: 500;
        }
      }
    }

    .font-info {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.75rem;
      background: rgba(59, 130, 246, 0.08);
      border-radius: 6px;
      color: #60a5fa;
      font-size: 0.8rem;

      svg { flex-shrink: 0; }
    }

    /* Advanced Section */
    .advanced-section {
      h4 {
        font-size: 1rem;
        font-weight: 500;
        color: var(--light-purple);
        margin: 0 0 0.25rem 0;
      }

      .section-desc {
        color: var(--text-muted);
        font-size: 0.8rem;
        margin: 0 0 1rem 0;
      }
    }

    .code-editor-wrapper {
      margin-bottom: 1rem;
    }

    .code-editor {
      width: 100%;
      padding: 1rem;
      background: rgba(10, 5, 15, 0.6);
      border: 1px solid rgba(192, 132, 252, 0.2);
      border-radius: 8px;
      color: var(--light-purple);
      font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
      font-size: 0.85rem;
      line-height: 1.5;
      resize: vertical;
      box-sizing: border-box;

      &:focus {
        outline: none;
        border-color: var(--primary-purple);
      }
    }

    .css-tips {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem;
      color: var(--text-muted);
      font-size: 0.75rem;

      .tip-title {
        font-weight: 500;
      }

      code {
        background: rgba(192, 132, 252, 0.1);
        padding: 0.2rem 0.4rem;
        border-radius: 4px;
        font-size: 0.7rem;
      }
    }

    /* Theme Actions */
    .theme-actions {
      margin-top: 1.5rem;
      padding-top: 1.25rem;
      border-top: 1px solid rgba(192, 132, 252, 0.12);
      display: flex;
      justify-content: flex-end;
    }

    .btn-save {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.6rem;
      padding: 0.75rem 2rem;
      background: linear-gradient(135deg, #c084fc, #9333ea);
      color: white;
      border: none;
      border-radius: 8px;
      font-size: 0.9rem;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.3s;

      &:hover:not(:disabled) {
        transform: translateY(-2px);
        box-shadow: 0 6px 20px rgba(192, 132, 252, 0.35);
      }

      &:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }
    }

    .spinner {
      width: 18px;
      height: 18px;
      border: 2px solid rgba(255, 255, 255, 0.3);
      border-top-color: white;
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    /* Theme Selector Styles */
    .theme-selector-section {
      margin-bottom: 2rem;
    }

    .theme-selector-header {
      margin-bottom: 1.25rem;

      h4 {
        font-size: 1.1rem;
        font-weight: 500;
        color: var(--light-purple, #e6d7ff);
        margin: 0 0 0.35rem 0;
      }

      p {
        color: var(--text-muted, #b8a9d1);
        font-size: 0.85rem;
        margin: 0;
      }
    }

    .theme-category-tabs {
      display: flex;
      gap: 0.5rem;
      margin-bottom: 1.25rem;
    }

    .category-tab {
      padding: 0.5rem 1rem;
      background: transparent;
      border: 1px solid rgba(192, 132, 252, 0.2);
      border-radius: 6px;
      color: var(--text-muted, #b8a9d1);
      font-size: 0.85rem;
      cursor: pointer;
      transition: all 0.2s;

      &:hover {
        background: rgba(192, 132, 252, 0.08);
        border-color: rgba(192, 132, 252, 0.4);
        color: var(--light-purple, #e6d7ff);
      }

      &.active {
        background: rgba(192, 132, 252, 0.15);
        border-color: var(--primary-purple, #c084fc);
        color: var(--light-purple, #e6d7ff);
      }
    }

    .theme-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
      gap: 1rem;
    }

    .theme-card {
      position: relative;
      background: rgba(15, 10, 25, 0.4);
      border: 2px solid rgba(192, 132, 252, 0.15);
      border-radius: 10px;
      padding: 0;
      cursor: pointer;
      transition: all 0.25s;
      overflow: hidden;
      text-align: left;

      &:hover {
        border-color: rgba(192, 132, 252, 0.4);
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
      }

      &.selected {
        border-color: var(--primary-purple, #c084fc);
        box-shadow: 0 0 0 2px rgba(192, 132, 252, 0.2);
      }
    }

    .theme-preview {
      height: 80px;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      border-radius: 8px 8px 0 0;
    }

    .preview-bar {
      height: 16px;
      display: flex;
      align-items: center;
      padding: 0 6px;
    }

    .preview-nav {
      width: 20px;
      height: 4px;
      border-radius: 2px;
      opacity: 0.8;
    }

    .preview-content {
      flex: 1;
      padding: 8px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .preview-accent {
      width: 30%;
      height: 8px;
      border-radius: 2px;
    }

    .preview-text {
      width: 70%;
      height: 4px;
      border-radius: 2px;

      &.short {
        width: 50%;
      }
    }

    .theme-info {
      padding: 0.75rem;
    }

    .theme-name {
      display: block;
      font-size: 0.9rem;
      font-weight: 500;
      color: var(--light-purple, #e6d7ff);
      margin-bottom: 0.2rem;
    }

    .theme-desc {
      display: block;
      font-size: 0.7rem;
      color: var(--text-muted, #b8a9d1);
      line-height: 1.3;
    }

    .selected-badge {
      position: absolute;
      top: 8px;
      right: 8px;
      width: 24px;
      height: 24px;
      background: var(--primary-purple, #c084fc);
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
    }

    /* Advanced Colors Section */
    .advanced-colors-section {
      margin-top: 2rem;
      padding-top: 2rem;
      border-top: 1px solid rgba(192, 132, 252, 0.15);
    }

    .advanced-colors-header {
      margin-bottom: 1.25rem;

      h4 {
        display: flex;
        align-items: center;
        gap: 0.6rem;
        font-size: 1rem;
        font-weight: 500;
        color: var(--light-purple, #e6d7ff);
        margin: 0 0 0.35rem 0;

        svg { color: var(--primary-purple, #c084fc); }
      }

      p {
        color: var(--text-muted, #b8a9d1);
        font-size: 0.85rem;
        margin: 0;
      }
    }

    /* Upgrade Notice */
    .upgrade-notice {
      display: flex;
      align-items: flex-start;
      gap: 1rem;
      padding: 1.25rem;
      background: rgba(139, 92, 246, 0.08);
      border: 1px solid rgba(139, 92, 246, 0.25);
      border-radius: 10px;
      margin-top: 2rem;
    }

    .upgrade-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 44px;
      height: 44px;
      background: rgba(139, 92, 246, 0.15);
      border-radius: 10px;
      flex-shrink: 0;

      svg { color: #a78bfa; }
    }

    .upgrade-content {
      flex: 1;

      h5 {
        font-size: 1rem;
        font-weight: 500;
        color: var(--light-purple, #e6d7ff);
        margin: 0 0 0.35rem 0;
      }

      p {
        color: var(--text-muted, #b8a9d1);
        font-size: 0.85rem;
        margin: 0 0 1rem 0;
        line-height: 1.5;
      }
    }

    .btn-upgrade-link {
      display: inline-flex;
      align-items: center;
      padding: 0.5rem 1rem;
      background: linear-gradient(135deg, #8b5cf6, #7c3aed);
      color: white;
      border-radius: 6px;
      font-size: 0.85rem;
      font-weight: 500;
      text-decoration: none;
      transition: all 0.2s;

      &:hover {
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(139, 92, 246, 0.4);
      }
    }

    @media (max-width: 768px) {
      .section-header { padding: 1rem 1.25rem; }
      .theme-content { padding: 0 1.25rem 1.25rem; }
      .settings-grid { grid-template-columns: 1fr; }
      .color-editor {
        grid-template-columns: 1fr;
        gap: 1rem;
      }
      .color-sections-list {
        flex-direction: row;
        flex-wrap: wrap;
        justify-content: center;
        padding: 0.35rem;
      }
      .section-item {
        padding: 0.5rem 0.7rem;
        font-size: 0.8rem;
        span { display: none; }
      }
      .color-option {
        flex-direction: column;
        align-items: stretch;
        gap: 0.75rem;

        app-color-picker-alpha { width: 100%; }
      }
      .upload-row { grid-template-columns: 1fr 1fr; }
      .tab-nav { gap: 0.35rem; }
      .tab-btn {
        padding: 0.5rem 0.75rem;
        font-size: 0.8rem;
        svg { display: none; }
      }
      .theme-grid {
        grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
        gap: 0.75rem;
      }
      .theme-category-tabs {
        flex-wrap: wrap;
      }
      .category-tab {
        padding: 0.4rem 0.75rem;
        font-size: 0.8rem;
      }
      .upgrade-notice {
        flex-direction: column;
        text-align: center;
      }
      .upgrade-icon {
        margin: 0 auto;
      }
    }
  `]
})
export class ThemeSettingsComponent {
  private fb = inject(FormBuilder);
  private themeService = inject(ThemeService);
  private tenantService = inject(TenantService);
  private storage = inject(Storage);

  // Font options
  fontOptions = FONT_OPTIONS;

  // Preset themes
  presetThemes = PRESET_THEMES;

  // State
  expanded = signal(false);
  saving = signal(false);
  error = signal('');
  success = signal('');
  activeTab = signal<'identity' | 'colors' | 'typography' | 'advanced'>('identity');
  activeColorSection = signal<'brand' | 'backgrounds' | 'navigation' | 'text' | 'buttons'>('brand');

  // Theme selector state
  themeCategory = signal<'dark' | 'light' | 'colorful'>('dark');
  selectedThemeId = signal<string | null>(null);

  // Filter themes by category
  filteredThemes = computed(() => {
    return this.presetThemes.filter(t => t.category === this.themeCategory());
  });

  // Check if user can customize colors (Premium or Enterprise tier)
  canCustomizeColors = computed(() => {
    const tier = this.tenantService.currentTenant()?.subscriptionTier;
    return tier === 'premium' || tier === 'enterprise';
  });

  // Current theme
  currentTheme = this.themeService.currentTheme;

  // File previews
  logoPreview = signal<string | null>(null);
  faviconPreview = signal<string | null>(null);
  logoFile = signal<File | null>(null);
  faviconFile = signal<File | null>(null);

  // Color values (reactive)
  colors: Record<string, string> = {
    primaryPurple: '',
    secondaryPurple: '',
    lightPurple: '',
    darkBg: '',
    darkSurface: '',
    darkSurfaceAlt: '',
    navBg: '',
    navLink: '',
    navLinkHover: '',
    textLight: '',
    textMuted: '',
    btnPrimaryBg: '',
    btnPrimaryText: ''
  };

  // Font values
  fonts = {
    primaryFamily: '',
    decorativeFamily: ''
  };

  // Custom CSS
  customCss = '';

  // Site form
  siteForm = this.fb.nonNullable.group({
    title: ['', [Validators.maxLength(60)]],
    description: ['', [Validators.maxLength(160)]]
  });

  constructor() {
    // Populate forms when theme loads
    effect(() => {
      const theme = this.currentTheme();
      if (theme) {
        // Site form
        if (theme.seo) {
          this.siteForm.patchValue({
            title: theme.seo.title || '',
            description: theme.seo.description || ''
          }, { emitEvent: false });
        }

        // Preset theme ID
        if (theme.presetThemeId) {
          this.selectedThemeId.set(theme.presetThemeId);
          // Set the category based on the selected theme
          const preset = getPresetTheme(theme.presetThemeId);
          if (preset) {
            this.themeCategory.set(preset.category);
          }
        }

        // Colors
        if (theme.colors) {
          Object.keys(this.colors).forEach(key => {
            this.colors[key] = (theme.colors as any)?.[key] || '';
          });
        }

        // Fonts
        if (theme.fonts) {
          this.fonts.primaryFamily = theme.fonts.primary?.family || '';
          this.fonts.decorativeFamily = theme.fonts.decorative?.family || '';
        }

        // Custom CSS
        this.customCss = theme.customCss || '';
      }
    });
  }

  /**
   * Select a preset theme and apply its colors
   */
  selectTheme(theme: PresetTheme): void {
    this.selectedThemeId.set(theme.id);

    // Apply the theme's colors to the color editor
    Object.keys(theme.colors).forEach(key => {
      this.colors[key] = (theme.colors as any)[key];
    });
  }

  updateColor(key: string, value: string | undefined): void {
    this.colors[key] = value ?? '';
  }

  updateFont(key: 'primaryFamily' | 'decorativeFamily', value: string): void {
    this.fonts[key] = value;
  }

  onLogoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      this.logoFile.set(file);

      const reader = new FileReader();
      reader.onload = () => {
        this.logoPreview.set(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  }

  onFaviconSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      this.faviconFile.set(file);

      const reader = new FileReader();
      reader.onload = () => {
        this.faviconPreview.set(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  }

  removeLogo(): void {
    this.logoPreview.set(null);
    this.logoFile.set(null);
  }

  removeFavicon(): void {
    this.faviconPreview.set(null);
    this.faviconFile.set(null);
  }

  async saveTheme(): Promise<void> {
    const tenantId = this.tenantService.getCurrentTenantId();
    if (!tenantId) {
      this.error.set('No tenant context available');
      return;
    }

    this.saving.set(true);
    this.error.set('');
    this.success.set('');

    try {
      const siteValues = this.siteForm.getRawValue();
      const themeData: Parameters<typeof this.themeService.updateTheme>[1] = {};

      // SEO
      if (siteValues.title || siteValues.description) {
        themeData.seo = {};
        if (siteValues.title) themeData.seo.title = siteValues.title;
        if (siteValues.description) themeData.seo.description = siteValues.description;
      }

      // Preset theme ID
      if (this.selectedThemeId()) {
        themeData.presetThemeId = this.selectedThemeId()!;
      }

      // Colors - only include non-empty values
      const colorEntries = Object.entries(this.colors).filter(([_, v]) => v);
      if (colorEntries.length > 0) {
        themeData.colors = Object.fromEntries(colorEntries) as Partial<TenantTheme['colors']>;
      }

      // Fonts
      if (this.fonts.primaryFamily || this.fonts.decorativeFamily) {
        themeData.fonts = {};
        if (this.fonts.primaryFamily) {
          const family = this.fonts.primaryFamily;
          themeData.fonts.primary = {
            family,
            googleFontsUrl: `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family.replace(/ /g, '+'))}:wght@300;400;500;600;700&display=swap`
          };
        }
        if (this.fonts.decorativeFamily) {
          const family = this.fonts.decorativeFamily;
          themeData.fonts.decorative = {
            family,
            googleFontsUrl: `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family.replace(/ /g, '+'))}:wght@400;500;600;700&display=swap`
          };
        }
      }

      // Custom CSS
      if (this.customCss) {
        themeData.customCss = this.customCss;
      }

      // Upload logo if changed
      if (this.logoFile()) {
        const logoUrl = await this.uploadFile(this.logoFile()!, 'logo', tenantId);
        themeData.logo = { url: logoUrl };
      } else if (this.logoPreview() === null && this.currentTheme()?.logo?.url) {
        themeData.logo = undefined;
      }

      // Upload favicon if changed
      if (this.faviconFile()) {
        const file = this.faviconFile()!;
        const faviconUrl = await this.uploadFile(file, 'favicon', tenantId);
        themeData.favicon = {
          url: faviconUrl,
          type: file.type || 'image/png'
        };
      } else if (this.faviconPreview() === null && this.currentTheme()?.favicon?.url) {
        themeData.favicon = undefined;
      }

      // Save theme
      const success = await this.themeService.updateTheme(tenantId, themeData);

      if (success) {
        this.success.set('Theme saved successfully!');
        this.logoFile.set(null);
        this.faviconFile.set(null);
        this.logoPreview.set(null);
        this.faviconPreview.set(null);
        setTimeout(() => this.success.set(''), 3000);
      } else {
        this.error.set('Failed to save theme');
      }
    } catch (err: any) {
      console.error('Error saving theme:', err);
      this.error.set(err.message || 'Failed to save theme');
    } finally {
      this.saving.set(false);
    }
  }

  private async uploadFile(file: File, type: 'logo' | 'favicon', tenantId: string): Promise<string> {
    const timestamp = Date.now();
    const extension = file.name.split('.').pop();
    const path = `tenants/${tenantId}/theme/${type}-${timestamp}.${extension}`;

    const storageRef = ref(this.storage, path);
    await uploadBytes(storageRef, file);
    return getDownloadURL(storageRef);
  }
}
