import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { superAdminGuard } from './guards/super-admin.guard';

export const routes: Routes = [
  { path: '', redirectTo: '/home', pathMatch: 'full' },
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
  {
    path: 'gallery-admin',
    loadComponent: () => import('./pages/gallery-admin/gallery-admin.component').then(m => m.GalleryAdminComponent),
    canActivate: [authGuard]
  },
  {
    path: 'portfolio-admin',
    loadComponent: () => import('./pages/portfolio-admin/portfolio-admin.component').then(m => m.PortfolioAdminComponent),
    canActivate: [authGuard]
  },
  {
    path: 'message-center',
    loadComponent: () => import('./pages/message-center/message-center').then(m => m.MessageCenterComponent),
    canActivate: [authGuard]
  },
  {
    path: 'promotion-admin',
    loadComponent: () => import('./pages/promotion-admin/promotion-admin.component').then(m => m.PromotionAdminComponent),
    canActivate: [authGuard]
  },
  {
    path: 'analytics-dashboard',
    loadComponent: () => import('./pages/analytics-dashboard/analytics-dashboard.component').then(m => m.AnalyticsDashboardComponent),
    canActivate: [authGuard]
  },
  {
    path: 'tenant-settings',
    loadComponent: () => import('./pages/tenant-settings/tenant-settings.component').then(m => m.TenantSettingsComponent),
    canActivate: [authGuard]
  },
  {
    path: 'page-management',
    loadComponent: () => import('./pages/page-management/page-management.component').then(m => m.PageManagementComponent),
    canActivate: [authGuard]
  },
  {
    path: 'page-editor/:id',
    loadComponent: () => import('./pages/page-editor/page-editor.component').then(m => m.PageEditorComponent),
    canActivate: [authGuard]
  },
  {
    path: 'asset-library',
    loadComponent: () => import('./pages/asset-library/asset-library.component').then(m => m.AssetLibraryComponent),
    canActivate: [authGuard]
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
