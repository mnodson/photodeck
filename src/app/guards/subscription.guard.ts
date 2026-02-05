import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { TenantService } from '../services/tenant.service';
import { AuthService } from '../services/auth.service';
import { TIER_FEATURES } from '../models/tenant.model';

/**
 * Guard that ensures the tenant has an active subscription.
 * Redirects to /billing if no active subscription exists.
 *
 * Active subscription means:
 * - subscriptionStatus is 'active' or 'trialing'
 * - OR tenant status is 'trial' (legacy trial support)
 */
export const subscriptionGuard: CanActivateFn = async () => {
  const tenantService = inject(TenantService);
  const authService = inject(AuthService);
  const router = inject(Router);

  // Only apply to authenticated users
  if (!authService.isAuthenticated()) {
    return true; // Let auth guard handle unauthenticated users
  }

  // Wait for tenant to be resolved
  const tenant = tenantService.currentTenant();

  if (!tenant) {
    // No tenant yet, allow navigation (tenant resolution might be in progress)
    return true;
  }

  // Check if tenant has active subscription
  const hasActiveSubscription =
    tenant.stripe?.subscriptionStatus === 'active' ||
    tenant.stripe?.subscriptionStatus === 'trialing' ||
    tenant.status === 'trial'; // Legacy trial support

  if (!hasActiveSubscription) {
    // Redirect to billing page
    router.navigate(['/billing']);
    return false;
  }

  return true;
};

/**
 * Guard for billing-related pages - always allows access for authenticated users.
 * This ensures users can always reach the billing page to set up their subscription.
 */
export const billingAccessGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    router.navigate(['/login']);
    return false;
  }

  return true;
};

/**
 * Guard that ensures the tenant has a Premium or Enterprise subscription.
 * Redirects to /billing if the tenant doesn't have premium features.
 *
 * Use this for routes that require premium features like:
 * - Analytics Pro
 * - Promotions
 */
export const premiumGuard: CanActivateFn = async () => {
  const tenantService = inject(TenantService);
  const authService = inject(AuthService);
  const router = inject(Router);

  // Only apply to authenticated users
  if (!authService.isAuthenticated()) {
    return true; // Let auth guard handle unauthenticated users
  }

  const tenant = tenantService.currentTenant();

  if (!tenant) {
    // No tenant yet, allow navigation (tenant resolution might be in progress)
    return true;
  }

  // Check if tenant has premium features
  const tierFeatures = TIER_FEATURES[tenant.subscriptionTier];
  const hasPremiumFeatures = tierFeatures?.analyticsPro || tierFeatures?.promotionsEnabled;

  if (!hasPremiumFeatures) {
    // Redirect to billing page with upgrade prompt
    router.navigate(['/billing'], { queryParams: { upgrade: 'premium' } });
    return false;
  }

  return true;
};
