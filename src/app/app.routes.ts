import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { superAdminGuard } from './guards/super-admin.guard';
import { platformGuard, tenantGuard } from './guards/platform.guard';
import { subscriptionGuard } from './guards/subscription.guard';

export const routes: Routes = [
  // Platform landing page (only for platform tenant)
  // Uses canMatch so it skips to next route if not platform tenant
  {
    path: '',
    loadComponent: () => import('./pages/platform/platform-landing.component').then(m => m.PlatformLandingComponent),
    canMatch: [platformGuard],
    pathMatch: 'full'
  },

  // Tenant home page redirect (for regular tenants)
  { path: '', redirectTo: '/home', pathMatch: 'full' },

  // Tenant public pages
  {
    path: 'home',
    loadComponent: () => import('./pages/page-renderer/page-renderer.component').then(m => m.PageRendererComponent),
    data: { pageSlug: 'home' }
  },
  {
    path: 'about',
    loadComponent: () => import('./pages/page-renderer/page-renderer.component').then(m => m.PageRendererComponent),
    data: { pageSlug: 'about' }
  },
  {
    path: 'gallery',
    loadComponent: () => import('./pages/gallery/gallery.component').then(m => m.GalleryComponent)
  },
  {
    path: 'gallery/shared/:token',
    loadComponent: () => import('./pages/shared-gallery/shared-gallery.component').then(m => m.SharedGalleryComponent)
  },
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login.component').then(m => m.LoginComponent)
  },
  // Billing pages - accessible without active subscription (so users can subscribe)
  {
    path: 'billing',
    loadComponent: () => import('./pages/billing/billing.component').then(m => m.BillingComponent),
    canActivate: [authGuard]
  },
  {
    path: 'billing/success',
    loadComponent: () => import('./pages/billing/checkout-success.component').then(m => m.CheckoutSuccessComponent),
    canActivate: [authGuard]
  },
  {
    path: 'billing/canceled',
    loadComponent: () => import('./pages/billing/checkout-canceled.component').then(m => m.CheckoutCanceledComponent),
    canActivate: [authGuard]
  },

  // Admin pages - require active subscription
  {
    path: 'gallery-admin',
    loadComponent: () => import('./pages/gallery-admin/gallery-admin.component').then(m => m.GalleryAdminComponent),
    canActivate: [authGuard, subscriptionGuard]
  },
  {
    path: 'billing-admin',
    loadComponent: () => import('./pages/billing-admin/billing-admin.component').then(m => m.BillingAdminComponent),
    canActivate: [authGuard, subscriptionGuard]
  },
  {
    path: 'portfolio-admin',
    loadComponent: () => import('./pages/portfolio-admin/portfolio-admin.component').then(m => m.PortfolioAdminComponent),
    canActivate: [authGuard, subscriptionGuard]
  },
  {
    path: 'message-center',
    loadComponent: () => import('./pages/message-center/message-center').then(m => m.MessageCenterComponent),
    canActivate: [authGuard, subscriptionGuard]
  },
  {
    path: 'promotion-admin',
    loadComponent: () => import('./pages/promotion-admin/promotion-admin.component').then(m => m.PromotionAdminComponent),
    canActivate: [authGuard, subscriptionGuard]
  },
  {
    path: 'analytics-dashboard',
    loadComponent: () => import('./pages/analytics-dashboard/analytics-dashboard.component').then(m => m.AnalyticsDashboardComponent),
    canActivate: [authGuard, subscriptionGuard]
  },
  {
    path: 'tenant-settings',
    loadComponent: () => import('./pages/tenant-settings/tenant-settings.component').then(m => m.TenantSettingsComponent),
    canActivate: [authGuard, subscriptionGuard]
  },
  {
    path: 'page-management',
    loadComponent: () => import('./pages/page-management/page-management.component').then(m => m.PageManagementComponent),
    canActivate: [authGuard, subscriptionGuard]
  },
  {
    path: 'page-editor/:id',
    loadComponent: () => import('./pages/page-editor/page-editor.component').then(m => m.PageEditorComponent),
    canActivate: [authGuard, subscriptionGuard]
  },
  {
    path: 'asset-library',
    loadComponent: () => import('./pages/asset-library/asset-library.component').then(m => m.AssetLibraryComponent),
    canActivate: [authGuard, subscriptionGuard]
  },
  {
    path: 'packages',
    loadComponent: () => import('./pages/page-renderer/page-renderer.component').then(m => m.PageRendererComponent),
    data: { pageSlug: 'packages' }
  },
  {
    path: 'contact',
    loadComponent: () => import('./pages/page-renderer/page-renderer.component').then(m => m.PageRendererComponent),
    data: { pageSlug: 'contact' }
  },

  // Super Admin Routes
  {
    path: 'super-admin',
    canActivate: [superAdminGuard],
    children: [
      {
        path: '',
        redirectTo: 'tenants',
        pathMatch: 'full'
      },
      {
        path: 'tenants',
        loadComponent: () => import('./pages/super-admin/tenants/tenant-list.component').then(m => m.TenantListComponent)
      },
      {
        path: 'tenants/create',
        loadComponent: () => import('./pages/super-admin/tenants/tenant-create.component').then(m => m.TenantCreateComponent)
      },
      {
        path: 'tenants/:id/edit',
        loadComponent: () => import('./pages/super-admin/tenants/tenant-edit.component').then(m => m.TenantEditComponent)
      }
    ]
  },

  // Custom page handler - must be before the catch-all redirect
  // This allows custom pages with any slug to be rendered
  {
    path: ':slug',
    loadComponent: () => import('./pages/page-renderer/page-renderer.component').then(m => m.PageRendererComponent)
  },

  // Catch-all redirect - must be last
  { path: '**', redirectTo: '/home' }
];
