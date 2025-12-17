import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Guard to protect super admin routes
 * Only allows access if user is authenticated and has super admin role
 */
export const superAdminGuard = async () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // Wait for auth to finish loading
  while (authService.loading()) {
    await new Promise(resolve => setTimeout(resolve, 50));
  }

  // Check if user is authenticated
  if (!authService.isAuthenticated()) {
    console.warn('[SuperAdminGuard] User not authenticated, redirecting to login');
    router.navigate(['/login']);
    return false;
  }

  // Check if user is super admin
  if (authService.isSuperAdmin()) {
    console.log('[SuperAdminGuard] Super admin access granted');
    return true;
  }

  // User is authenticated but not a super admin
  console.warn('[SuperAdminGuard] Insufficient permissions, redirecting to home');
  router.navigate(['/']);
  return false;
};
