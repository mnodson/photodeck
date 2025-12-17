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
  private googleProvider = new GoogleAuthProvider();

  constructor(
    private auth: Auth,
    private router: Router
  ) {
    // Listen to auth state changes
    onAuthStateChanged(this.auth, async (user) => {
      if (user) {
        try {
          // Load user profile and check authorization
          const profile = await this.loadUserProfile(user);

          if (!this.isAuthorizedForCurrentTenant(profile)) {
            console.warn('User logged in to wrong tenant context:', user.email);

            // If tenant admin logged in to wrong tenant, redirect them to their tenant
            if (profile.role === UserRole.TENANT_ADMIN && profile.tenantId) {
              await this.redirectToUserTenant(profile);
              return;
            }

            // Otherwise sign them out
            console.warn('Unauthorized access attempt:', user.email);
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
      await signOut(this.auth);
      this.router.navigate(['/']);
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

      // Fetch the tenant to get its slug
      const tenantDoc = await getDoc(doc(this.firestore, 'tenants', profile.tenantId));
      if (!tenantDoc.exists()) {
        console.error('Tenant not found:', profile.tenantId);
        await this.signOut();
        return;
      }

      const tenant = tenantDoc.data();
      const slug = tenant['slug'];

      // Check if we're on localhost/development
      const hostname = window.location.hostname;
      if (hostname.includes('localhost') || hostname.includes('127.0.0.1')) {
        // Redirect to localhost with tenant parameter
        const port = window.location.port ? `:${window.location.port}` : '';
        const protocol = window.location.protocol;
        window.location.href = `${protocol}//${hostname}${port}/?tenant=${slug}`;
      } else {
        // Production: redirect to subdomain
        const baseDomain = this.getBaseDomain(hostname);
        window.location.href = `https://${slug}.${baseDomain}/gallery-admin`;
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
