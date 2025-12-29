import { Component, signal, inject, computed } from '@angular/core';
import { RouterOutlet, Router, NavigationStart, NavigationEnd, NavigationCancel, NavigationError } from '@angular/router';
import { NavigationComponent } from './components/navigation.component';
import { PromotionalBannerComponent } from './components/promotional-banner.component';
import { TenantService } from './services/tenant.service';
import { shutterAnimation } from './route-animations';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NavigationComponent, PromotionalBannerComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  animations: [shutterAnimation]
})
export class App {
  private router = inject(Router);
  private tenantService = inject(TenantService);
  shutterActive = signal(false);
  private navigationVisible = signal(true);
  private currentUrl = signal('/');

  // Computed: Hide navigation for platform landing page, shared galleries, and billing
  showNavigation = computed(() => {
    const isPlatform = this.tenantService.isPlatformTenant();
    const url = this.currentUrl();
    const isSharedGallery = url.includes('/gallery/shared/');
    const isPlatformLanding = isPlatform && (url === '/' || url === '');
    const isBillingPage = url.startsWith('/billing');

    return this.navigationVisible() && !isSharedGallery && !isPlatformLanding && !isBillingPage;
  });

  constructor() {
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
        // Only activate shutter for public pages (not admin or shared gallery)
        const shouldShowShutter = !this.isAdminRoute(event.url) && !event.url.includes('/gallery/shared/');
        this.shutterActive.set(shouldShowShutter);
      } else {
        // Delay removing the active state to let animation complete
        setTimeout(() => this.shutterActive.set(false), 600);
      }

      // Update current URL for navigation visibility
      if (event instanceof NavigationEnd) {
        this.currentUrl.set(event.url);
        const isSharedGallery = event.url.includes('/gallery/shared/');
        this.navigationVisible.set(!isSharedGallery);

        // Don't show shutter animation for shared galleries or admin routes
        if (isSharedGallery || this.isAdminRoute(event.url)) {
          this.shutterActive.set(false);
        }
      }
    });
  }

  /**
   * Check if a URL is an admin route (should not show shutter animation)
   */
  private isAdminRoute(url: string): boolean {
    const adminRoutes = [
      '/page-management',
      '/page-editor',
      '/asset-library',
      '/analytics-dashboard',
      '/gallery-admin',
      '/portfolio-admin',
      '/message-center',
      '/promotion-admin',
      '/tenant-settings',
      '/super-admin'
    ];

    return adminRoutes.some(route => url.startsWith(route));
  }
}
