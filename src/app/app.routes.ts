import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { superAdminGuard } from './guards/super-admin.guard';
import { subscriptionGuard, premiumGuard } from './guards/subscription.guard';
import { platformGuard, tenantGuard } from './guards/platform.guard';
import { maintenanceGuard } from './guards/maintenance.guard';

export const routes: Routes = [
  // Platform landing page (only for platform tenant)
  // Uses canMatch so it skips to next route if not platform tenant
  {
    path: '',
    loadComponent: () => import('./pages/platform/platform-landing.component').then(m => m.PlatformLandingComponent),
    canMatch: [platformGuard],
    canActivate: [maintenanceGuard],
    pathMatch: 'full'
  },
  // Platform privacy policy page
  {
    path: 'privacy',
    loadComponent: () => import('./pages/platform/privacy-policy.component').then(m => m.PrivacyPolicyComponent),
    canMatch: [platformGuard]
  },
  // Platform terms of service page
  {
    path: 'terms',
    loadComponent: () => import('./pages/platform/terms-of-service.component').then(m => m.TermsOfServiceComponent),
    canMatch: [platformGuard]
  },
  // Platform FAQ page
  {
    path: 'faq',
    loadComponent: () => import('./pages/platform/faq.component').then(m => m.FaqComponent),
    canMatch: [platformGuard]
  },

  // Self-service signup routes (platform tenant only)
  {
    path: 'signup',
    loadComponent: () => import('./pages/signup/signup.component').then(m => m.SignupComponent),
    canMatch: [platformGuard]
  },
  {
    path: 'signup/success',
    loadComponent: () => import('./pages/signup/signup-success.component').then(m => m.SignupSuccessComponent),
    canMatch: [platformGuard]
  },
  {
    path: 'signup/canceled',
    loadComponent: () => import('./pages/signup/signup-canceled.component').then(m => m.SignupCanceledComponent),
    canMatch: [platformGuard]
  },

  // Tenant home page redirect (for regular tenants)
  { path: '', redirectTo: '/home', pathMatch: 'full' },

  // Tenant public pages
  {
    path: 'home',
    loadComponent: () => import('./pages/page-renderer/page-renderer.component').then(m => m.PageRendererComponent),
    canActivate: [maintenanceGuard],
    data: { pageSlug: 'home' }
  },
  {
    path: 'about',
    loadComponent: () => import('./pages/page-renderer/page-renderer.component').then(m => m.PageRendererComponent),
    canActivate: [maintenanceGuard],
    data: { pageSlug: 'about' }
  },
  {
    path: 'gallery',
    loadComponent: () => import('./pages/gallery/gallery.component').then(m => m.GalleryComponent),
    canActivate: [maintenanceGuard]
  },
  {
    path: 'gallery/shared/:token',
    loadComponent: () => import('./pages/shared-gallery/shared-gallery.component').then(m => m.SharedGalleryComponent),
    canActivate: [maintenanceGuard]
  },
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'maintenance',
    loadComponent: () => import('./pages/maintenance/maintenance.component').then(m => m.MaintenanceComponent)
  },
  {
    path: 'uptime',
    loadComponent: () => import('./pages/uptime/uptime.component').then(m => m.UptimeComponent)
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
    canActivate: [authGuard, subscriptionGuard, maintenanceGuard]
  },
  {
    path: 'billing-admin',
    loadComponent: () => import('./pages/billing-admin/billing-admin.component').then(m => m.BillingAdminComponent),
    canActivate: [authGuard, subscriptionGuard, maintenanceGuard]
  },
  {
    path: 'portfolio-admin',
    loadComponent: () => import('./pages/portfolio-admin/portfolio-admin.component').then(m => m.PortfolioAdminComponent),
    canActivate: [authGuard, subscriptionGuard, maintenanceGuard]
  },
  {
    path: 'message-center',
    loadComponent: () => import('./pages/message-center/message-center').then(m => m.MessageCenterComponent),
    canActivate: [authGuard, subscriptionGuard, maintenanceGuard]
  },
  {
    path: 'promotion-admin',
    loadComponent: () => import('./pages/promotion-admin/promotion-admin.component').then(m => m.PromotionAdminComponent),
    canActivate: [authGuard, subscriptionGuard, premiumGuard]
  },
  {
    path: 'instagram-admin',
    loadComponent: () => import('./pages/instagram-admin/instagram-admin.component').then(m => m.InstagramAdminComponent),
    canActivate: [authGuard, subscriptionGuard]
  },
  {
    path: 'analytics',
    loadComponent: () => import('./pages/analytics/analytics.component').then(m => m.AnalyticsComponent),
    canActivate: [authGuard, subscriptionGuard, maintenanceGuard]
  },
  {
    path: 'analytics-dashboard',
    loadComponent: () => import('./pages/analytics-dashboard/analytics-dashboard.component').then(m => m.AnalyticsDashboardComponent),
    canActivate: [authGuard, subscriptionGuard, maintenanceGuard]
  },
  {
    path: 'analytics-pro',
    loadComponent: () => import('./pages/analytics-pro/analytics-pro.component').then(m => m.AnalyticsProComponent),
    canActivate: [authGuard, subscriptionGuard, premiumGuard]
  },
  // Redirect old analytics-dashboard route to new analytics page
  {
    path: 'analytics-dashboard',
    redirectTo: '/analytics',
    pathMatch: 'full'
  },
  {
    path: 'tenant-settings',
    loadComponent: () => import('./pages/tenant-settings/tenant-settings.component').then(m => m.TenantSettingsComponent),
    canActivate: [authGuard, subscriptionGuard, maintenanceGuard]
  },
  {
    path: 'page-management',
    loadComponent: () => import('./pages/page-management/page-management.component').then(m => m.PageManagementComponent),
    canActivate: [authGuard, subscriptionGuard, maintenanceGuard]
  },
  {
    path: 'page-editor/:id',
    loadComponent: () => import('./pages/page-editor/page-editor.component').then(m => m.PageEditorComponent),
    canActivate: [authGuard, subscriptionGuard, maintenanceGuard]
  },
  {
    path: 'asset-library',
    loadComponent: () => import('./pages/asset-library/asset-library.component').then(m => m.AssetLibraryComponent),
    canActivate: [authGuard, subscriptionGuard, maintenanceGuard]
  },

  // Support Ticket Routes
  {
    path: 'support',
    loadComponent: () => import('./pages/support/support-dashboard.component').then(m => m.SupportDashboardComponent),
    canActivate: [authGuard, subscriptionGuard]
  },
  {
    path: 'support/create',
    loadComponent: () => import('./pages/support/create-ticket.component').then(m => m.CreateTicketComponent),
    canActivate: [authGuard, subscriptionGuard]
  },
  {
    path: 'support/:id',
    loadComponent: () => import('./pages/support/ticket-detail.component').then(m => m.TicketDetailComponent),
    canActivate: [authGuard, subscriptionGuard]
  },

  {
    path: 'packages',
    loadComponent: () => import('./pages/page-renderer/page-renderer.component').then(m => m.PageRendererComponent),
    canActivate: [maintenanceGuard],
    data: { pageSlug: 'packages' }
  },
  {
    path: 'contact',
    loadComponent: () => import('./pages/page-renderer/page-renderer.component').then(m => m.PageRendererComponent),
    canActivate: [maintenanceGuard],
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
      },
      {
        path: 'tickets',
        loadComponent: () => import('./pages/super-admin/tickets/ticket-list.component').then(m => m.TicketListComponent)
      },
      {
        path: 'tickets/:id',
        loadComponent: () => import('./pages/super-admin/tickets/ticket-admin-detail.component').then(m => m.TicketAdminDetailComponent)
      },
      {
        path: 'system',
        loadComponent: () => import('./pages/super-admin/system-utils/system-utils.component').then(m => m.SystemUtilsComponent)
      },  
      {
        path: 'maintenance',
        loadComponent: () => import('./pages/super-admin/maintenance/maintenance.component').then(m => m.SuperAdminMaintenanceComponent)
      }
    ]
  },

  // Custom page handler - must be before the catch-all redirect
  // This allows custom pages with any slug to be rendered
  {
    path: ':slug',
    loadComponent: () => import('./pages/page-renderer/page-renderer.component').then(m => m.PageRendererComponent),
    canActivate: [maintenanceGuard]
  },

  // Catch-all redirect - must be last
  { path: '**', redirectTo: '/home' }
];
