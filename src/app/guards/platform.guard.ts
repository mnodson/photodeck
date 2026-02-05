import { inject } from '@angular/core';
import { TenantService } from '../services/tenant.service';

/**
 * Helper to wait for tenant to be loaded
 */
async function waitForTenant(tenantService: TenantService): Promise<void> {
  // Wait for tenant loading to complete (max 5 seconds)
  let attempts = 0;
  while (tenantService.loading() && attempts < 100) {
    await new Promise(resolve => setTimeout(resolve, 50));
    attempts++;
  }
}

/**
 * Guard that allows access only when current tenant is the platform tenant.
 * Used to show platform-specific routes (landing page, pricing, etc.)
 */
export const platformGuard = async () => {
  const tenantService = inject(TenantService);
  await waitForTenant(tenantService);
  return tenantService.isPlatformTenant();
};

/**
 * Guard that allows access only when current tenant is NOT the platform tenant.
 * Used to show tenant-specific routes (galleries, portfolio, etc.)
 */
export const tenantGuard = async () => {
  const tenantService = inject(TenantService);
  await waitForTenant(tenantService);
  return !tenantService.isPlatformTenant();
};
