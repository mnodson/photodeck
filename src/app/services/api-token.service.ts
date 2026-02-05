import { Injectable, inject, signal, computed } from '@angular/core';
import { Functions, httpsCallable } from '@angular/fire/functions';
import { TenantService } from './tenant.service';
import { Observable, from, map, catchError, of } from 'rxjs';

/**
 * API token display interface (no sensitive data)
 */
export interface ApiTokenDisplay {
  id: string;
  tenantId: string;
  tokenPrefix: string;
  name: string;
  permissions: string[];
  createdAt: Date;
  lastUsedAt?: Date;
  expiresAt?: Date;
  isActive: boolean;
}

/**
 * Token creation result
 */
export interface TokenCreationResult {
  success: boolean;
  token?: string;
  tokenDisplay?: ApiTokenDisplay;
  error?: string;
}

/**
 * Available Lightroom permissions
 */
export const LIGHTROOM_PERMISSIONS = [
  { id: 'lightroom:upload', label: 'Upload Images', description: 'Upload images to galleries' },
  { id: 'lightroom:galleries', label: 'List Galleries', description: 'View and list galleries' },
  { id: 'lightroom:create-gallery', label: 'Create Galleries', description: 'Create new galleries' },
] as const;

export type LightroomPermission = (typeof LIGHTROOM_PERMISSIONS)[number]['id'];

/**
 * Convert various date formats from Firebase to Date object
 */
function toDate(value: unknown): Date {
  if (!value) return new Date();

  // Already a Date
  if (value instanceof Date) return value;

  // ISO string (e.g., "2026-01-27T18:13:33.000Z")
  if (typeof value === 'string') {
    const parsed = new Date(value);
    if (!isNaN(parsed.getTime())) return parsed;
  }

  // Number (could be seconds or milliseconds)
  if (typeof value === 'number') {
    // If the number is too small to be milliseconds (before year 2000 in ms), treat as seconds
    if (value < 1000000000000) {
      return new Date(value * 1000);
    }
    return new Date(value);
  }

  // Object - could be Firestore Timestamp or serialized format
  if (typeof value === 'object' && value !== null) {
    const obj = value as Record<string, unknown>;

    // Check for Firestore Timestamp serialization formats
    // Format 1: { _seconds: number, _nanoseconds: number }
    // Format 2: { seconds: number, nanoseconds: number }
    const seconds = obj['_seconds'] ?? obj['seconds'];
    if (typeof seconds === 'number') {
      return new Date(seconds * 1000);
    }

    // Check if it has a toDate method (Firestore Timestamp object)
    if (typeof (obj as { toDate?: () => Date }).toDate === 'function') {
      return (obj as { toDate: () => Date }).toDate();
    }

    // Check for toMillis method
    if (typeof (obj as { toMillis?: () => number }).toMillis === 'function') {
      return new Date((obj as { toMillis: () => number }).toMillis());
    }
  }

  console.warn('Unable to parse date value:', value);
  return new Date();
}

/**
 * Service for managing API tokens for Lightroom integration
 */
@Injectable({
  providedIn: 'root',
})
export class ApiTokenService {
  private functions = inject(Functions);
  private tenantService = inject(TenantService);

  /** Loading state */
  loading = signal(false);

  /** Error message from last operation */
  error = signal<string | null>(null);

  /** List of tokens for current tenant */
  tokens = signal<ApiTokenDisplay[]>([]);

  /** Whether tokens have been loaded */
  tokensLoaded = signal(false);

  /** Active tokens count */
  activeTokenCount = computed(() => this.tokens().filter((t) => t.isActive).length);

  /**
   * Load tokens for the current tenant
   */
  loadTokens(): Observable<ApiTokenDisplay[]> {
    const tenant = this.tenantService.currentTenant();
    if (!tenant) {
      return of([]);
    }

    this.loading.set(true);
    this.error.set(null);

    const listTokensFn = httpsCallable<{ tenantId: string }, { tokens: ApiTokenDisplay[] }>(
      this.functions,
      'listApiTokens'
    );

    return from(listTokensFn({ tenantId: tenant.id })).pipe(
      map((result) => {
        this.loading.set(false);
        this.tokensLoaded.set(true);

        // Convert date formats to Date objects
        const tokens = result.data.tokens.map((t) => ({
          ...t,
          createdAt: toDate(t.createdAt),
          lastUsedAt: t.lastUsedAt ? toDate(t.lastUsedAt) : undefined,
          expiresAt: t.expiresAt ? toDate(t.expiresAt) : undefined,
        }));

        this.tokens.set(tokens);
        return tokens;
      }),
      catchError((err) => {
        this.loading.set(false);
        this.tokensLoaded.set(true);
        const errorMsg = this.extractErrorMessage(err);
        this.error.set(errorMsg);
        return of([]);
      })
    );
  }

  /**
   * Create a new API token
   */
  createToken(
    name: string,
    permissions: LightroomPermission[] = ['lightroom:upload', 'lightroom:galleries'],
    expiresInDays?: number
  ): Observable<TokenCreationResult> {
    const tenant = this.tenantService.currentTenant();
    if (!tenant) {
      return of({ success: false, error: 'No tenant context' });
    }

    this.loading.set(true);
    this.error.set(null);

    const createTokenFn = httpsCallable<
      {
        tenantId: string;
        name: string;
        permissions: LightroomPermission[];
        expiresInDays?: number;
      },
      { success: boolean; token?: string; tokenDisplay?: ApiTokenDisplay; error?: string }
    >(this.functions, 'createApiToken');

    return from(
      createTokenFn({
        tenantId: tenant.id,
        name,
        permissions,
        expiresInDays,
      })
    ).pipe(
      map((result) => {
        this.loading.set(false);

        if (result.data.success && result.data.tokenDisplay) {
          // Add to local list
          const newToken = {
            ...result.data.tokenDisplay,
            createdAt: toDate(result.data.tokenDisplay.createdAt),
            lastUsedAt: result.data.tokenDisplay.lastUsedAt
              ? toDate(result.data.tokenDisplay.lastUsedAt)
              : undefined,
            expiresAt: result.data.tokenDisplay.expiresAt
              ? toDate(result.data.tokenDisplay.expiresAt)
              : undefined,
          };

          this.tokens.update((tokens) => [newToken, ...tokens]);

          return {
            success: true,
            token: result.data.token,
            tokenDisplay: newToken,
          };
        }

        const errorMsg = result.data.error || 'Failed to create token';
        this.error.set(errorMsg);
        return { success: false, error: errorMsg };
      }),
      catchError((err) => {
        this.loading.set(false);
        const errorMsg = this.extractErrorMessage(err);
        this.error.set(errorMsg);
        return of({ success: false, error: errorMsg });
      })
    );
  }

  /**
   * Revoke (deactivate) a token
   */
  revokeToken(tokenId: string): Observable<{ success: boolean; error?: string }> {
    const tenant = this.tenantService.currentTenant();
    if (!tenant) {
      return of({ success: false, error: 'No tenant context' });
    }

    this.loading.set(true);
    this.error.set(null);

    const revokeTokenFn = httpsCallable<
      { tenantId: string; tokenId: string; permanent?: boolean },
      { success: boolean; error?: string }
    >(this.functions, 'revokeApiToken');

    return from(revokeTokenFn({ tenantId: tenant.id, tokenId, permanent: false })).pipe(
      map((result) => {
        this.loading.set(false);

        if (result.data.success) {
          // Update local list
          this.tokens.update((tokens) =>
            tokens.map((t) => (t.id === tokenId ? { ...t, isActive: false } : t))
          );
          return { success: true };
        }

        const errorMsg = result.data.error || 'Failed to revoke token';
        this.error.set(errorMsg);
        return { success: false, error: errorMsg };
      }),
      catchError((err) => {
        this.loading.set(false);
        const errorMsg = this.extractErrorMessage(err);
        this.error.set(errorMsg);
        return of({ success: false, error: errorMsg });
      })
    );
  }

  /**
   * Delete a token permanently
   */
  deleteToken(tokenId: string): Observable<{ success: boolean; error?: string }> {
    const tenant = this.tenantService.currentTenant();
    if (!tenant) {
      return of({ success: false, error: 'No tenant context' });
    }

    this.loading.set(true);
    this.error.set(null);

    const revokeTokenFn = httpsCallable<
      { tenantId: string; tokenId: string; permanent?: boolean },
      { success: boolean; error?: string }
    >(this.functions, 'revokeApiToken');

    return from(revokeTokenFn({ tenantId: tenant.id, tokenId, permanent: true })).pipe(
      map((result) => {
        this.loading.set(false);

        if (result.data.success) {
          // Remove from local list
          this.tokens.update((tokens) => tokens.filter((t) => t.id !== tokenId));
          return { success: true };
        }

        const errorMsg = result.data.error || 'Failed to delete token';
        this.error.set(errorMsg);
        return { success: false, error: errorMsg };
      }),
      catchError((err) => {
        this.loading.set(false);
        const errorMsg = this.extractErrorMessage(err);
        this.error.set(errorMsg);
        return of({ success: false, error: errorMsg });
      })
    );
  }

  /**
   * Clear error message
   */
  clearError(): void {
    this.error.set(null);
  }

  /**
   * Get permission label by ID
   */
  getPermissionLabel(permissionId: string): string {
    const perm = LIGHTROOM_PERMISSIONS.find((p) => p.id === permissionId);
    return perm?.label || permissionId;
  }

  /**
   * Format relative time for display
   */
  formatRelativeTime(date: Date): string {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      if (diffHours === 0) {
        const diffMinutes = Math.floor(diffMs / (1000 * 60));
        return diffMinutes <= 1 ? 'Just now' : `${diffMinutes} minutes ago`;
      }
      return diffHours === 1 ? '1 hour ago' : `${diffHours} hours ago`;
    }

    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
    return `${Math.floor(diffDays / 365)} years ago`;
  }

  /**
   * Extract user-friendly error message
   */
  private extractErrorMessage(error: unknown): string {
    if (error && typeof error === 'object') {
      const firebaseError = error as { code?: string; message?: string };

      if (firebaseError.message) {
        return firebaseError.message.replace(/^Firebase:\s*/i, '');
      }

      if (firebaseError.code) {
        switch (firebaseError.code) {
          case 'functions/unauthenticated':
            return 'You must be logged in to manage API tokens';
          case 'functions/permission-denied':
            return 'You do not have permission to manage API tokens';
          case 'functions/failed-precondition':
            return 'Lightroom integration requires a Premium or Enterprise subscription';
          default:
            return `Error: ${firebaseError.code}`;
        }
      }
    }

    return 'An unexpected error occurred';
  }
}
