import { inject } from '@angular/core';
import { TenantService } from '../services/tenant.service';

/**
 * Guard that allows access only when current tenant is the platform tenant.
 * Used to show platform-specific routes (landing page, pricing, etc.)
 */
export const platformGuard = () => {
  const tenantService = inject(TenantService);
  return tenantService.isPlatformTenant();
};

/**
 * Guard that allows access only when current tenant is NOT the platform tenant.
 * Used to show tenant-specific routes (galleries, portfolio, etc.)
 */
export const tenantGuard = () => {
  const tenantService = inject(TenantService);
  return !tenantService.isPlatformTenant();
};
