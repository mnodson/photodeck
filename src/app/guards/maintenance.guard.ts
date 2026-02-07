import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { MaintenanceService } from '../services/maintenance.service';

/**
 * Guard to check if site is in maintenance mode
 * Redirects non-super-admin users to maintenance page
 * Super admins can bypass maintenance mode
 */
export const maintenanceGuard = async () => {
  const maintenanceService = inject(MaintenanceService);
  const authService = inject(AuthService);
  const router = inject(Router);

  // Wait for auth to finish loading
  while (authService.loading()) {
    await new Promise(resolve => setTimeout(resolve, 50));
  }

  // Super admins can bypass maintenance mode
  if (authService.isSuperAdmin()) {
    return true;
  }

  // Check if maintenance mode is enabled
  if (maintenanceService.isMaintenanceMode()) {
    console.log('[MaintenanceGuard] Maintenance mode active, redirecting to maintenance page');
    router.navigate(['/maintenance']);
    return false;
  }

  return true;
};
