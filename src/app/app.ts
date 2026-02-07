import { Component, signal, inject, computed, effect, DOCUMENT } from '@angular/core';
import { RouterOutlet, Router, NavigationStart, NavigationEnd, NavigationCancel, NavigationError } from '@angular/router';
import { NavigationComponent } from './components/navigation.component';
import { PromotionalBannerComponent } from './components/promotional-banner.component';
import { MaintenanceBannerComponent } from './components/maintenance-banner/maintenance-banner.component';
import { TenantService } from './services/tenant.service';
import { shutterAnimation } from './route-animations';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NavigationComponent, PromotionalBannerComponent, MaintenanceBannerComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  animations: [shutterAnimation]
})
export class App {
  private router = inject(Router);
  private tenantService = inject(TenantService);
  private document = inject(DOCUMENT);
  shutterActive = signal(false);
  private navigationVisible = signal(true);
  private currentUrl = signal('/');

  // Computed: Detect if current route is an admin page (for theme isolation)
  isAdminPage = computed(() => this.isAdminRoute(this.currentUrl()));

  // Computed: Hide navigation for all platform pages, shared galleries, billing, and maintenance
  showNavigation = computed(() => {
    const isPlatform = this.tenantService.isPlatformTenant();
    const isLoading = this.tenantService.loading();
    const url = this.currentUrl();
    const isSharedGallery = url.includes('/gallery/shared/');
    const isBillingPage = url.startsWith('/billing');
    const isMaintenancePage = url.startsWith('/maintenance');

    // Don't show navigation while tenant is loading (prevents flash)
    if (isLoading) {
      return false;
    }

    // Hide app-navigation for ALL platform tenant public pages (they have their own nav-header)
    // Platform pages include: /, /privacy, /terms, /faq
    const isPlatformPage = isPlatform && this.isPlatformPublicPage(url);

    return this.navigationVisible() && !isSharedGallery && !isPlatformPage && !isBillingPage && !isMaintenancePage;
  });

  constructor() {
    // Add/remove admin-page class on body for theme isolation
    effect(() => {
      if (this.isAdminPage()) {
        this.document.body.classList.add('admin-page');
      } else {
        this.document.body.classList.remove('admin-page');
      }
    });

    // Listen to navigation events
    this.router.events.pipe(
      filter(event =>
        event instanceof NavigationStart ||
        event instanceof NavigationEnd ||
        event instanceof NavigationCancel ||
        event instanceof NavigationError
      )
    ).subscribe(event => {
      if (event instanceof NavigationStart) {
        // Only activate shutter for public pages (not admin, super-admin, or shared gallery)
        this.shutterActive.set(!this.shouldSkipShutter(event.url));
      } else {
        // Delay removing the active state to let animation complete
        setTimeout(() => this.shutterActive.set(false), 600);
      }

      // Update current URL for navigation visibility
      if (event instanceof NavigationEnd) {
        this.currentUrl.set(event.url);
        const isSharedGallery = event.url.includes('/gallery/shared/');
        this.navigationVisible.set(!isSharedGallery);

        // Don't show shutter animation for admin routes, super-admin, or shared galleries
        if (this.shouldSkipShutter(event.url)) {
          this.shutterActive.set(false);
        }
      }
    });
  }

  /**
   * Check if a URL is an admin route (for theme isolation - resets to default theme)
   */
  private isAdminRoute(url: string): boolean {
    const adminRoutes = [
      '/page-management',
      '/page-editor',
      '/asset-library',
      '/analytics',
      '/analytics-pro',
      '/gallery-admin',
      '/portfolio-admin',
      '/message-center',
      '/promotion-admin',
      '/instagram-admin',
      '/tenant-settings',
      '/billing-admin',
      '/billing',
      '/login',
      '/support',
      '/maintenance'
      // Note: /super-admin intentionally excluded - uses platform tenant theme
    ];

    return adminRoutes.some(route => url.startsWith(route));
  }

  /**
   * Check if shutter animation should be skipped for this URL
   */
  private shouldSkipShutter(url: string): boolean {
    return this.isAdminRoute(url) ||
           url.startsWith('/super-admin') ||
           url.includes('/gallery/shared/');
  }

  /**
   * Check if URL is a platform public page (landing, privacy, terms, faq)
   * These pages have their own nav-header and don't need app-navigation
   */
  private isPlatformPublicPage(url: string): boolean {
    // Remove query params and hash for matching
    const cleanUrl = url.split('?')[0].split('#')[0];

    // Platform public pages - match with or without trailing slash
    const platformPages = ['/', '', '/privacy', '/terms', '/faq', '/signup'];

    return platformPages.some(page => {
      if (page === '/' || page === '') {
        // Root path - only match exact / or empty
        return cleanUrl === '/' || cleanUrl === '';
      }
      // Other pages - match exact or with trailing slash
      return cleanUrl === page || cleanUrl === page + '/';
    });
  }
}
