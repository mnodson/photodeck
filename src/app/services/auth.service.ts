import { Injectable, signal, inject } from '@angular/core';
import {
  Auth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User
} from '@angular/fire/auth';
import {
  Firestore,
  doc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
  limit
} from '@angular/fire/firestore';
import { Router } from '@angular/router';
import { TenantService } from './tenant.service';
import { ThemeService } from './theme.service';
import { UserRole, UserProfile } from '../models/tenant.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  currentUser = signal<User | null>(null);
  userProfile = signal<UserProfile | null>(null);
  loading = signal(true);

  private firestore = inject(Firestore);
  private tenantService = inject(TenantService);
  private themeService = inject(ThemeService);
  private googleProvider = new GoogleAuthProvider();

  constructor(
    private auth: Auth,
    private router: Router
  ) {
    // Listen to auth state changes
    onAuthStateChanged(this.auth, async (user) => {
      if (user) {
        try {
          // Load user profile
          const profile = await this.loadUserProfile(user);

          // If tenant admin, ensure their tenant is loaded
          if (profile.role === UserRole.TENANT_ADMIN && profile.tenantId) {
            const currentTenant = this.tenantService.currentTenant();

            // Load user's tenant if not already loaded or on platform context
            if (!currentTenant || currentTenant.id === 'platform' || currentTenant.id !== profile.tenantId) {
              console.log('Loading tenant for authenticated user:', profile.tenantId);
              await this.loadUserTenant(profile.tenantId);
            }
          } else if (profile.role === UserRole.SUPER_ADMIN) {
            // Super admin can access any tenant - just wait for tenant to load
            await this.waitForTenant();
          } else {
            // Unknown role - sign out
            console.warn('Unknown user role:', user.email);
            await this.signOut();
            this.loading.set(false);
            return;
          }

          this.currentUser.set(user);
          this.userProfile.set(profile);
        } catch (error) {
          console.error('Error loading user profile:', error);
          await this.signOut();
        }
      } else {
        this.currentUser.set(null);
        this.userProfile.set(null);
      }
      this.loading.set(false);
    });
  }

  /**
   * Wait for tenant service to finish loading
   */
  private async waitForTenant(): Promise<void> {
    let attempts = 0;
    while (this.tenantService.loading() && attempts < 100) {
      await new Promise(resolve => setTimeout(resolve, 50));
      attempts++;
    }
  }

  /**
   * Load tenant by ID for authenticated user
   * Sets it in TenantService and caches in localStorage
   */
  private async loadUserTenant(tenantId: string): Promise<void> {
    // Use TenantService's proper loading method to get the full tenant with all fields
    const tenant = await this.tenantService.loadAndSetTenantById(tenantId);

    if (!tenant) {
      throw new Error('User tenant not found or inactive');
    }

    // Load theme for tenant
    await this.themeService.loadThemeForTenant(tenantId);
  }

  async signInWithGoogle(): Promise<void> {
    try {
      const result = await signInWithPopup(this.auth, this.googleProvider);

      // Profile will be loaded and validated in onAuthStateChanged
      // If unauthorized, they'll be signed out automatically

      console.log('Signed in successfully:', result.user.email);
      return Promise.resolve();
    } catch (error: any) {
      console.error('Sign in error:', error);
      throw new Error(error.message || 'Failed to sign in');
    }
  }

  async signOut(): Promise<void> {
    try {
      // Clear cached tenant and theme to prevent next user from inheriting them
      this.tenantService.clearTenant();
      this.themeService.clearTheme();
      await signOut(this.auth);
      this.router.navigate(['/login']);
    } catch (error: any) {
      console.error('Sign out error:', error);
      throw new Error(error.message || 'Failed to sign out');
    }
  }

  isAuthenticated(): boolean {
    return this.currentUser() !== null;
  }

  /**
   * Check if current user is a super admin
   */
  isSuperAdmin(): boolean {
    return this.userProfile()?.role === UserRole.SUPER_ADMIN;
  }

  /**
   * Check if current user is a tenant admin
   */
  isTenantAdmin(): boolean {
    return this.userProfile()?.role === UserRole.TENANT_ADMIN;
  }

  /**
   * Load user profile from Firestore and determine their role
   */
  private async loadUserProfile(user: User): Promise<UserProfile> {
    if (!user.email) {
      throw new Error('User email not available');
    }

    // Check if user is a super admin
    const isSuperAdmin = await this.checkSuperAdmin(user.email);
    if (isSuperAdmin) {
      return {
        uid: user.uid,
        email: user.email,
        role: UserRole.SUPER_ADMIN
      };
    }

    // Check if user owns a tenant (by userId)
    const tenant = await this.getTenantByUserId(user.uid);
    if (tenant) {
      return {
        uid: user.uid,
        email: user.email,
        role: UserRole.TENANT_ADMIN,
        tenantId: tenant.id
      };
    }

    // Fallback: Check if user is in tenant's adminEmails (for backwards compatibility)
    const currentTenant = this.tenantService.currentTenant();
    if (currentTenant && this.isEmailInTenant(user.email, currentTenant.adminEmails)) {
      return {
        uid: user.uid,
        email: user.email,
        role: UserRole.TENANT_ADMIN,
        tenantId: currentTenant.id
      };
    }

    // User is not authorized for any role
    throw new Error('User not authorized');
  }

  /**
   * Check if user is in the super-admins collection
   */
  private async checkSuperAdmin(email: string): Promise<boolean> {
    try {
      const superAdminsRef = collection(this.firestore, 'super-admins');
      const q = query(
        superAdminsRef,
        where('email', '==', email.toLowerCase()),
        limit(1)
      );
      const snapshot = await getDocs(q);
      return !snapshot.empty;
    } catch (error) {
      console.error('Error checking super admin status:', error);
      return false;
    }
  }

  /**
   * Get tenant by userId (finds tenant owned by this Firebase Auth user)
   */
  private async getTenantByUserId(userId: string): Promise<any | null> {
    try {
      const tenantsRef = collection(this.firestore, 'tenants');
      const q = query(
        tenantsRef,
        where('userId', '==', userId),
        limit(1)
      );
      const snapshot = await getDocs(q);

      if (snapshot.empty) {
        return null;
      }

      const doc = snapshot.docs[0];
      return {
        id: doc.id,
        ...doc.data()
      };
    } catch (error) {
      console.error('Error fetching tenant by userId:', error);
      return null;
    }
  }

  /**
   * Check if email is in the tenant's allowed admin emails
   */
  private isEmailInTenant(email: string, adminEmails: string[]): boolean {
    return adminEmails.some(
      adminEmail => adminEmail.toLowerCase() === email.toLowerCase()
    );
  }

  /**
   * Check if user profile is authorized for the current tenant context
   */
  private isAuthorizedForCurrentTenant(profile: UserProfile): boolean {
    // Super admins can access any tenant
    if (profile.role === UserRole.SUPER_ADMIN) {
      return true;
    }

    // Tenant admins can only access their own tenant
    if (profile.role === UserRole.TENANT_ADMIN) {
      const currentTenant = this.tenantService.currentTenant();
      return currentTenant !== null && profile.tenantId === currentTenant.id;
    }

    return false;
  }

  /**
   * Redirect tenant admin to their correct tenant URL
   */
  private async redirectToUserTenant(profile: UserProfile): Promise<void> {
    try {
      if (!profile.tenantId) return;

      // Check if we're on localhost/development
      const hostname = window.location.hostname;
      if (hostname.includes('localhost') || hostname.includes('127.0.0.1')) {
        // Store tenant ID in localStorage and navigate to clean URL
        // This ensures no query params interfere with tenant resolution
        localStorage.setItem('tenantId', profile.tenantId);
        const port = window.location.port ? `:${window.location.port}` : '';
        const protocol = window.location.protocol;
        window.location.href = `${protocol}//${hostname}${port}/`;
      } else {
        // Production: redirect to subdomain
        // Fetch the tenant to get its slug for subdomain
        const tenantDoc = await getDoc(doc(this.firestore, 'tenants', profile.tenantId));
        if (!tenantDoc.exists()) {
          console.error('Tenant not found:', profile.tenantId);
          await this.signOut();
          return;
        }

        const tenant = tenantDoc.data();
        const slug = tenant['slug'];
        const baseDomain = this.getBaseDomain(hostname);
        window.location.href = `https://${slug}.${baseDomain}/analytics-dashboard`;
      }
    } catch (error) {
      console.error('Error redirecting to user tenant:', error);
      await this.signOut();
    }
  }

  /**
   * Extract base domain from current hostname
   * e.g., 'tenant.recreatestudio.com' -> 'recreatestudio.com'
   */
  private getBaseDomain(hostname: string): string {
    const parts = hostname.split('.');
    if (parts.length >= 2) {
      return parts.slice(-2).join('.');
    }
    return hostname;
  }
}
