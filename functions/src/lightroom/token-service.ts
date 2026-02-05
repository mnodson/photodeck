import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore';
import { createHash, randomBytes } from 'crypto';

const db = getFirestore();

/**
 * API Token interface stored in Firestore
 */
export interface ApiToken {
  id: string;
  tenantId: string;
  userId: string;
  hashedToken: string;
  tokenPrefix: string;
  name: string;
  permissions: string[];
  createdAt: Timestamp;
  lastUsedAt?: Timestamp;
  expiresAt?: Timestamp;
  isActive: boolean;
}

/**
 * Token display for listing (without sensitive data)
 * Dates are serialized as ISO strings for HTTP transport
 */
export interface ApiTokenDisplay {
  id: string;
  tenantId: string;
  tokenPrefix: string;
  name: string;
  permissions: string[];
  createdAt: string;
  lastUsedAt?: string | null;
  expiresAt?: string | null;
  isActive: boolean;
}

/**
 * Result of token validation
 */
export interface TokenValidationResult {
  valid: boolean;
  tenantId?: string;
  userId?: string;
  permissions?: string[];
  tokenId?: string;
  error?: string;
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
  'lightroom:upload',
  'lightroom:galleries',
  'lightroom:create-gallery',
  'lightroom:portfolio',
] as const;

export type LightroomPermission = (typeof LIGHTROOM_PERMISSIONS)[number];

/**
 * Hash a token using SHA-256
 */
function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/**
 * Generate a secure random token
 * Format: pd_{random_chars} (40 character base64url string)
 */
function generateSecureToken(): string {
  const randomPart = randomBytes(30).toString('base64url');
  return `pd_${randomPart}`;
}

/**
 * Create a new API token for a tenant
 */
export async function createToken(
  tenantId: string,
  userId: string,
  name: string,
  permissions: LightroomPermission[] = ['lightroom:upload', 'lightroom:galleries', 'lightroom:portfolio'],
  expiresInDays?: number
): Promise<TokenCreationResult> {
  try {
    // Generate the token
    const plainToken = generateSecureToken();
    const hashedToken = hashToken(plainToken);
    const tokenPrefix = plainToken.substring(0, 11); // "pd_" + 8 chars

    // Calculate expiration if provided
    let expiresAt: Timestamp | undefined;
    if (expiresInDays && expiresInDays > 0) {
      const expirationDate = new Date();
      expirationDate.setDate(expirationDate.getDate() + expiresInDays);
      expiresAt = Timestamp.fromDate(expirationDate);
    }

    // Create the token document
    const tokenData: Omit<ApiToken, 'id'> = {
      tenantId,
      userId,
      hashedToken,
      tokenPrefix,
      name,
      permissions,
      createdAt: Timestamp.now(),
      isActive: true,
      ...(expiresAt && { expiresAt }),
    };

    const docRef = await db.collection('api-tokens').add(tokenData);

    const tokenDisplay: ApiTokenDisplay = {
      id: docRef.id,
      tenantId,
      tokenPrefix,
      name,
      permissions,
      createdAt: new Date().toISOString(),
      isActive: true,
      ...(expiresAt && { expiresAt: expiresAt.toDate().toISOString() }),
    };

    return {
      success: true,
      token: plainToken, // Return plain token ONLY during creation
      tokenDisplay,
    };
  } catch (error) {
    console.error('Error creating API token:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create token',
    };
  }
}

/**
 * Validate an API token
 * Returns tenant and permission info if valid
 */
export async function validateToken(token: string): Promise<TokenValidationResult> {
  try {
    // Check token format
    if (!token || !token.startsWith('pd_')) {
      return { valid: false, error: 'Invalid token format' };
    }

    // Hash the token for lookup
    const hashedToken = hashToken(token);

    // Find the token in Firestore
    const tokensQuery = await db
      .collection('api-tokens')
      .where('hashedToken', '==', hashedToken)
      .where('isActive', '==', true)
      .limit(1)
      .get();

    if (tokensQuery.empty) {
      return { valid: false, error: 'Token not found or inactive' };
    }

    const tokenDoc = tokensQuery.docs[0];
    const tokenData = tokenDoc.data() as ApiToken;

    // Check expiration
    if (tokenData.expiresAt) {
      const expirationDate = tokenData.expiresAt.toDate();
      if (expirationDate < new Date()) {
        return { valid: false, error: 'Token has expired' };
      }
    }

    // Update last used timestamp (fire and forget)
    db.collection('api-tokens')
      .doc(tokenDoc.id)
      .update({
        lastUsedAt: FieldValue.serverTimestamp(),
      })
      .catch((err) => console.error('Failed to update lastUsedAt:', err));

    return {
      valid: true,
      tenantId: tokenData.tenantId,
      userId: tokenData.userId,
      permissions: tokenData.permissions,
      tokenId: tokenDoc.id,
    };
  } catch (error) {
    console.error('Error validating API token:', error);
    return {
      valid: false,
      error: 'Token validation failed',
    };
  }
}

/**
 * List all tokens for a tenant (hides sensitive data)
 */
export async function listTokens(tenantId: string): Promise<ApiTokenDisplay[]> {
  try {
    // Query without orderBy to avoid needing a composite index
    const tokensQuery = await db
      .collection('api-tokens')
      .where('tenantId', '==', tenantId)
      .get();

    const tokens = tokensQuery.docs.map((doc) => {
      const data = doc.data() as ApiToken;
      return {
        id: doc.id,
        tenantId: data.tenantId,
        tokenPrefix: data.tokenPrefix,
        name: data.name,
        permissions: data.permissions,
        // Convert to ISO strings for proper serialization over HTTP
        createdAt: data.createdAt?.toDate()?.toISOString() || new Date().toISOString(),
        lastUsedAt: data.lastUsedAt?.toDate()?.toISOString() || null,
        expiresAt: data.expiresAt?.toDate()?.toISOString() || null,
        isActive: data.isActive,
      };
    });

    // Sort by createdAt descending in memory (ISO strings sort correctly)
    tokens.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return tokens;
  } catch (error) {
    console.error('Error listing API tokens:', error);
    throw error; // Re-throw so the caller knows something went wrong
  }
}

/**
 * Revoke (deactivate) a token
 */
export async function revokeToken(
  tokenId: string,
  tenantId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const tokenRef = db.collection('api-tokens').doc(tokenId);
    const tokenDoc = await tokenRef.get();

    if (!tokenDoc.exists) {
      return { success: false, error: 'Token not found' };
    }

    const tokenData = tokenDoc.data() as ApiToken;

    // Verify token belongs to the tenant
    if (tokenData.tenantId !== tenantId) {
      return { success: false, error: 'Token does not belong to this tenant' };
    }

    // Deactivate the token
    await tokenRef.update({
      isActive: false,
    });

    return { success: true };
  } catch (error) {
    console.error('Error revoking API token:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to revoke token',
    };
  }
}

/**
 * Delete a token permanently
 */
export async function deleteToken(
  tokenId: string,
  tenantId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const tokenRef = db.collection('api-tokens').doc(tokenId);
    const tokenDoc = await tokenRef.get();

    if (!tokenDoc.exists) {
      return { success: false, error: 'Token not found' };
    }

    const tokenData = tokenDoc.data() as ApiToken;

    // Verify token belongs to the tenant
    if (tokenData.tenantId !== tenantId) {
      return { success: false, error: 'Token does not belong to this tenant' };
    }

    await tokenRef.delete();

    return { success: true };
  } catch (error) {
    console.error('Error deleting API token:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete token',
    };
  }
}

/**
 * Check if a permission is valid
 */
export function hasPermission(
  userPermissions: string[],
  requiredPermission: LightroomPermission
): boolean {
  return userPermissions.includes(requiredPermission);
}
