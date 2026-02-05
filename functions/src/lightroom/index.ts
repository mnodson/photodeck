import { onCall, onRequest, HttpsError } from 'firebase-functions/v2/https';
import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import sharp from 'sharp';
import {
  createToken,
  validateToken,
  listTokens,
  revokeToken,
  deleteToken,
  hasPermission,
  LightroomPermission,
  LIGHTROOM_PERMISSIONS,
} from './token-service';

const db = getFirestore();
const storage = getStorage();

/**
 * Feature flags by subscription tier
 */
const TIER_FEATURES: Record<string, { lightroomIntegration: boolean }> = {
  basic: { lightroomIntegration: false },
  premium: { lightroomIntegration: true },
  enterprise: { lightroomIntegration: true },
};

/**
 * Check if tenant has Lightroom integration access
 */
function canUseLightroom(tier: string): boolean {
  return TIER_FEATURES[tier]?.lightroomIntegration === true;
}

/**
 * Validate tenant access for Firebase Auth users
 */
async function validateTenantAccess(
  tenantId: string,
  userEmail: string
): Promise<{
  valid: boolean;
  tenant?: FirebaseFirestore.DocumentData;
  error?: string;
}> {
  const tenantDoc = await db.collection('tenants').doc(tenantId).get();

  if (!tenantDoc.exists) {
    return { valid: false, error: 'Tenant not found' };
  }

  const tenant = tenantDoc.data()!;

  // Check if user is owner or admin
  const isOwner = tenant.ownerEmail === userEmail;
  const isAdmin = tenant.adminEmails?.includes(userEmail);

  // Check super admin status
  const superAdminDoc = await db
    .collection('super-admins')
    .where('email', '==', userEmail)
    .limit(1)
    .get();
  const isSuperAdmin = !superAdminDoc.empty;

  if (!isOwner && !isAdmin && !isSuperAdmin) {
    return { valid: false, error: 'Access denied to this tenant' };
  }

  return { valid: true, tenant };
}

/**
 * Extract Bearer token from Authorization header
 */
function extractBearerToken(authHeader: string | undefined): string | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.substring(7);
}

/**
 * Set CORS headers for Lightroom API responses
 */
function setCorsHeaders(response: any): void {
  response.set('Access-Control-Allow-Origin', '*');
  response.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  response.set('Access-Control-Allow-Headers', 'Authorization, Content-Type');
}

// ============================================
// Token Management Functions (Firebase Auth)
// ============================================

/**
 * Create a new API token
 * Requires Firebase Authentication
 */
export const createApiToken = onCall(
  {
    enforceAppCheck: false,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { tenantId, name, permissions, expiresInDays } = request.data as {
      tenantId: string;
      name: string;
      permissions?: LightroomPermission[];
      expiresInDays?: number;
    };

    if (!tenantId || !name) {
      throw new HttpsError('invalid-argument', 'tenantId and name are required');
    }

    const userEmail = request.auth.token.email;
    if (!userEmail) {
      throw new HttpsError('unauthenticated', 'User email not found');
    }

    const { valid, tenant, error } = await validateTenantAccess(tenantId, userEmail);
    if (!valid || !tenant) {
      throw new HttpsError('permission-denied', error || 'Access denied');
    }

    // Check subscription tier
    if (!canUseLightroom(tenant.subscriptionTier || 'basic')) {
      throw new HttpsError(
        'failed-precondition',
        'Lightroom integration is only available for Premium and Enterprise tiers'
      );
    }

    // Validate permissions if provided
    const tokenPermissions = permissions || ['lightroom:upload', 'lightroom:galleries', 'lightroom:portfolio'];
    for (const perm of tokenPermissions) {
      if (!LIGHTROOM_PERMISSIONS.includes(perm as any)) {
        throw new HttpsError('invalid-argument', `Invalid permission: ${perm}`);
      }
    }

    try {
      const result = await createToken(
        tenantId,
        request.auth.uid,
        name,
        tokenPermissions,
        expiresInDays
      );

      if (!result.success) {
        throw new HttpsError('internal', result.error || 'Failed to create token');
      }

      return {
        success: true,
        token: result.token, // Plain token - shown only once
        tokenDisplay: result.tokenDisplay,
      };
    } catch (err) {
      console.error('Error creating API token:', err);
      if (err instanceof HttpsError) throw err;
      throw new HttpsError(
        'internal',
        `Failed to create token: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    }
  }
);

/**
 * List API tokens for a tenant
 * Requires Firebase Authentication
 */
export const listApiTokens = onCall(
  {
    enforceAppCheck: false,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { tenantId } = request.data as { tenantId: string };

    if (!tenantId) {
      throw new HttpsError('invalid-argument', 'tenantId is required');
    }

    const userEmail = request.auth.token.email;
    if (!userEmail) {
      throw new HttpsError('unauthenticated', 'User email not found');
    }

    const { valid, error } = await validateTenantAccess(tenantId, userEmail);
    if (!valid) {
      throw new HttpsError('permission-denied', error || 'Access denied');
    }

    try {
      const tokens = await listTokens(tenantId);
      return { tokens };
    } catch (err) {
      console.error('Error listing API tokens:', err);
      throw new HttpsError(
        'internal',
        `Failed to list tokens: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    }
  }
);

/**
 * Revoke an API token
 * Requires Firebase Authentication
 */
export const revokeApiToken = onCall(
  {
    enforceAppCheck: false,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { tenantId, tokenId, permanent } = request.data as {
      tenantId: string;
      tokenId: string;
      permanent?: boolean;
    };

    if (!tenantId || !tokenId) {
      throw new HttpsError('invalid-argument', 'tenantId and tokenId are required');
    }

    const userEmail = request.auth.token.email;
    if (!userEmail) {
      throw new HttpsError('unauthenticated', 'User email not found');
    }

    const { valid, error } = await validateTenantAccess(tenantId, userEmail);
    if (!valid) {
      throw new HttpsError('permission-denied', error || 'Access denied');
    }

    try {
      const result = permanent
        ? await deleteToken(tokenId, tenantId)
        : await revokeToken(tokenId, tenantId);

      if (!result.success) {
        throw new HttpsError('internal', result.error || 'Failed to revoke token');
      }

      return { success: true };
    } catch (err) {
      console.error('Error revoking API token:', err);
      if (err instanceof HttpsError) throw err;
      throw new HttpsError(
        'internal',
        `Failed to revoke token: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    }
  }
);

// ============================================
// Lightroom API Functions (API Token Auth)
// ============================================

/**
 * List galleries for Lightroom plugin
 * Uses API token authentication
 */
export const lightroomListGalleries = onRequest(
  {
    cors: true,
  },
  async (request, response) => {
    setCorsHeaders(response);

    // Handle preflight
    if (request.method === 'OPTIONS') {
      response.status(204).send('');
      return;
    }

    if (request.method !== 'GET') {
      response.status(405).json({ error: 'Method not allowed' });
      return;
    }

    // Validate API token
    const token = extractBearerToken(request.headers.authorization);
    if (!token) {
      response.status(401).json({ error: 'Missing or invalid Authorization header' });
      return;
    }

    const validation = await validateToken(token);
    if (!validation.valid) {
      response.status(401).json({ error: validation.error || 'Invalid token' });
      return;
    }

    // Check permission
    if (!hasPermission(validation.permissions!, 'lightroom:galleries')) {
      response.status(403).json({ error: 'Insufficient permissions' });
      return;
    }

    try {
      // Get tenant to check tier
      const tenantDoc = await db.collection('tenants').doc(validation.tenantId!).get();
      if (!tenantDoc.exists) {
        response.status(404).json({ error: 'Tenant not found' });
        return;
      }

      const tenant = tenantDoc.data()!;
      if (!canUseLightroom(tenant.subscriptionTier || 'basic')) {
        response.status(403).json({ error: 'Lightroom integration not available for this tier' });
        return;
      }

      // Fetch active galleries for the tenant (no orderBy to avoid index requirement)
      const galleriesQuery = await db
        .collection('personal-galleries')
        .where('tenantId', '==', validation.tenantId)
        .where('isActive', '==', true)
        .limit(100)
        .get();

      const galleries = galleriesQuery.docs.map((doc) => {
        const data = doc.data();
        return {
          id: doc.id,
          title: data.title,
          clientName: data.clientName,
          imageCount: data.imageUrls?.length || 0,
          createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
          expiresAt: data.expiresAt?.toDate?.()?.toISOString(),
        };
      });

      // Sort by createdAt descending in memory
      galleries.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

      response.json({
        success: true,
        galleries,
        tenantName: tenant.businessName,
      });
    } catch (err) {
      console.error('Error listing galleries:', err);
      response.status(500).json({
        error: `Failed to list galleries: ${err instanceof Error ? err.message : 'Unknown error'}`,
      });
    }
  }
);

/**
 * Upload an image from Lightroom
 * Uses API token authentication
 */
export const lightroomUploadImage = onRequest(
  {
    cors: true,
    timeoutSeconds: 120,
    memory: '512MiB',
  },
  async (request, response) => {
    setCorsHeaders(response);

    // Handle preflight
    if (request.method === 'OPTIONS') {
      response.status(204).send('');
      return;
    }

    if (request.method !== 'POST') {
      response.status(405).json({ error: 'Method not allowed' });
      return;
    }

    // Validate API token
    const token = extractBearerToken(request.headers.authorization);
    if (!token) {
      response.status(401).json({ error: 'Missing or invalid Authorization header' });
      return;
    }

    const validation = await validateToken(token);
    if (!validation.valid) {
      response.status(401).json({ error: validation.error || 'Invalid token' });
      return;
    }

    // Check permission
    if (!hasPermission(validation.permissions!, 'lightroom:upload')) {
      response.status(403).json({ error: 'Insufficient permissions' });
      return;
    }

    try {
      const { galleryId, imageData, filename, mimeType } = request.body as {
        galleryId: string;
        imageData: string; // Base64 encoded
        filename: string;
        mimeType?: string;
      };

      if (!galleryId || !imageData || !filename) {
        response.status(400).json({ error: 'galleryId, imageData, and filename are required' });
        return;
      }

      // Verify gallery belongs to tenant
      const galleryDoc = await db.collection('personal-galleries').doc(galleryId).get();
      if (!galleryDoc.exists) {
        response.status(404).json({ error: 'Gallery not found' });
        return;
      }

      const gallery = galleryDoc.data()!;
      if (gallery.tenantId !== validation.tenantId) {
        response.status(403).json({ error: 'Gallery does not belong to this tenant' });
        return;
      }

      // Check tier
      const tenantDoc = await db.collection('tenants').doc(validation.tenantId!).get();
      const tenant = tenantDoc.data()!;
      if (!canUseLightroom(tenant.subscriptionTier || 'basic')) {
        response.status(403).json({ error: 'Lightroom integration not available for this tier' });
        return;
      }

      // Decode base64 image
      let imageBuffer: Buffer;
      try {
        imageBuffer = Buffer.from(imageData, 'base64');
      } catch (decodeErr) {
        console.error('Base64 decode error:', decodeErr);
        response.status(400).json({ error: 'Invalid base64 image data' });
        return;
      }

      // Check file size (10MB limit)
      const MAX_FILE_SIZE = 10 * 1024 * 1024;
      if (imageBuffer.length > MAX_FILE_SIZE) {
        response.status(400).json({
          error: `Image exceeds 10MB limit (${(imageBuffer.length / 1024 / 1024).toFixed(2)}MB)`
        });
        return;
      }

      // Convert to WebP using Sharp
      let webpBuffer: Buffer;
      try {
        webpBuffer = await sharp(imageBuffer)
          .webp({ quality: 85 })
          .toBuffer();
      } catch (sharpErr) {
        console.error('Sharp processing error:', sharpErr);
        response.status(400).json({
          error: `Failed to process image: ${sharpErr instanceof Error ? sharpErr.message : 'Unknown format'}`
        });
        return;
      }

      // Generate unique filename
      const timestamp = Date.now();
      const sanitizedFilename = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
      const webpFilename = sanitizedFilename.replace(/\.[^.]+$/, '') + '.webp';
      const storagePath = `tenants/${validation.tenantId}/galleries/${galleryId}/images/${timestamp}_${webpFilename}`;

      // Upload to Firebase Storage
      const bucket = storage.bucket();
      const file = bucket.file(storagePath);

      await file.save(webpBuffer, {
        metadata: {
          contentType: 'image/webp',
          metadata: {
            uploadedFrom: 'lightroom',
            originalFilename: filename,
            originalMimeType: mimeType || 'image/jpeg',
          },
        },
      });

      // Make the file publicly accessible
      await file.makePublic();

      // Get the public URL
      const publicUrl = `https://storage.googleapis.com/${bucket.name}/${storagePath}`;

      // Update gallery's imageUrls array and mark as having Lightroom uploads
      await db.collection('personal-galleries').doc(galleryId).update({
        imageUrls: FieldValue.arrayUnion(publicUrl),
        'uploadSources.hasLightroomUploads': true,
        'uploadSources.lastLightroomUploadAt': FieldValue.serverTimestamp(),
      });

      response.json({
        success: true,
        imageUrl: publicUrl,
        storagePath,
      });
    } catch (err) {
      console.error('Error uploading image:', err);
      response.status(500).json({
        error: `Failed to upload image: ${err instanceof Error ? err.message : 'Unknown error'}`,
      });
    }
  }
);

/**
 * Create a new gallery from Lightroom
 * Uses API token authentication
 */
export const lightroomCreateGallery = onRequest(
  {
    cors: true,
  },
  async (request, response) => {
    setCorsHeaders(response);

    // Handle preflight
    if (request.method === 'OPTIONS') {
      response.status(204).send('');
      return;
    }

    if (request.method !== 'POST') {
      response.status(405).json({ error: 'Method not allowed' });
      return;
    }

    // Validate API token
    const token = extractBearerToken(request.headers.authorization);
    if (!token) {
      response.status(401).json({ error: 'Missing or invalid Authorization header' });
      return;
    }

    const validation = await validateToken(token);
    if (!validation.valid) {
      response.status(401).json({ error: validation.error || 'Invalid token' });
      return;
    }

    // Check permission
    if (!hasPermission(validation.permissions!, 'lightroom:create-gallery')) {
      response.status(403).json({ error: 'Insufficient permissions' });
      return;
    }

    try {
      const { title, clientName, clientEmail, description, expirationDays } = request.body as {
        title: string;
        clientName: string;
        clientEmail?: string;
        description?: string;
        expirationDays?: number;
      };

      if (!title || !clientName) {
        response.status(400).json({ error: 'title and clientName are required' });
        return;
      }

      // Get tenant to check tier and limits
      const tenantDoc = await db.collection('tenants').doc(validation.tenantId!).get();
      if (!tenantDoc.exists) {
        response.status(404).json({ error: 'Tenant not found' });
        return;
      }

      const tenant = tenantDoc.data()!;
      if (!canUseLightroom(tenant.subscriptionTier || 'basic')) {
        response.status(403).json({ error: 'Lightroom integration not available for this tier' });
        return;
      }

      // Generate share token
      const shareToken = generateShareToken();

      // Calculate expiration (default 30 days)
      const days = expirationDays || 30;
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + days);

      // Create the gallery
      const galleryData = {
        tenantId: validation.tenantId,
        title,
        clientName,
        clientEmail: clientEmail || null,
        description: description || null,
        imageUrls: [],
        shareToken,
        createdAt: FieldValue.serverTimestamp(),
        expiresAt: Timestamp.fromDate(expiresAt),
        lastAccessedAt: null,
        accessCount: 0,
        isActive: true,
        metadata: {
          createdFrom: 'lightroom',
        },
      };

      const docRef = await db.collection('personal-galleries').add(galleryData);

      // Create share token lookup document
      await db.collection('gallery-share-tokens').doc(shareToken).set({
        galleryId: docRef.id,
        tenantId: validation.tenantId,
        createdAt: FieldValue.serverTimestamp(),
      });

      response.json({
        success: true,
        gallery: {
          id: docRef.id,
          title,
          clientName,
          shareToken,
          expiresAt: expiresAt.toISOString(),
        },
      });
    } catch (err) {
      console.error('Error creating gallery:', err);
      response.status(500).json({
        error: `Failed to create gallery: ${err instanceof Error ? err.message : 'Unknown error'}`,
      });
    }
  }
);

/**
 * Verify API token (for Lightroom "Test Connection" feature)
 */
export const lightroomVerifyToken = onRequest(
  {
    cors: true,
  },
  async (request, response) => {
    setCorsHeaders(response);

    // Handle preflight
    if (request.method === 'OPTIONS') {
      response.status(204).send('');
      return;
    }

    if (request.method !== 'GET' && request.method !== 'POST') {
      response.status(405).json({ error: 'Method not allowed' });
      return;
    }

    // Validate API token
    const token = extractBearerToken(request.headers.authorization);
    if (!token) {
      response.status(401).json({ error: 'Missing or invalid Authorization header' });
      return;
    }

    const validation = await validateToken(token);
    if (!validation.valid) {
      response.status(401).json({ error: validation.error || 'Invalid token' });
      return;
    }

    try {
      // Get tenant info
      const tenantDoc = await db.collection('tenants').doc(validation.tenantId!).get();
      if (!tenantDoc.exists) {
        response.status(404).json({ error: 'Tenant not found' });
        return;
      }

      const tenant = tenantDoc.data()!;

      response.json({
        success: true,
        valid: true,
        tenantId: validation.tenantId,
        tenantName: tenant.businessName,
        permissions: validation.permissions,
        lightroomEnabled: canUseLightroom(tenant.subscriptionTier || 'basic'),
      });
    } catch (err) {
      console.error('Error verifying token:', err);
      response.status(500).json({
        error: `Failed to verify token: ${err instanceof Error ? err.message : 'Unknown error'}`,
      });
    }
  }
);

/**
 * Generate a unique share token for galleries
 */
function generateShareToken(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let token = '';
  for (let i = 0; i < 12; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}

// ============================================
// Portfolio Functions (API Token Auth)
// ============================================

/**
 * Default portfolio categories (same as Angular app defaults)
 */
const DEFAULT_PORTFOLIO_CATEGORIES = [
  { id: 'Events', name: 'Events', isDefault: true, isActive: true },
  { id: 'FamilyPortraits', name: 'Family Portraits', isDefault: true, isActive: true },
  { id: 'Headshots', name: 'Headshots', isDefault: true, isActive: true },
  { id: 'HolidayMiniSessions', name: 'Holiday Mini Sessions', isDefault: true, isActive: true },
  { id: 'Newborns', name: 'Newborns', isDefault: true, isActive: true },
  { id: 'Seniors', name: 'Seniors', isDefault: true, isActive: true },
  { id: 'Sports', name: 'Sports', isDefault: true, isActive: true },
  { id: 'BabiesChildren', name: 'Babies & Children', isDefault: true, isActive: true },
];

/**
 * List portfolio categories for Lightroom plugin
 * Uses API token authentication
 */
export const lightroomListPortfolioCategories = onRequest(
  {
    cors: true,
  },
  async (request, response) => {
    setCorsHeaders(response);

    // Handle preflight
    if (request.method === 'OPTIONS') {
      response.status(204).send('');
      return;
    }

    if (request.method !== 'GET') {
      response.status(405).json({ error: 'Method not allowed' });
      return;
    }

    // Validate API token
    const token = extractBearerToken(request.headers.authorization);
    if (!token) {
      response.status(401).json({ error: 'Missing or invalid Authorization header' });
      return;
    }

    const validation = await validateToken(token);
    if (!validation.valid) {
      response.status(401).json({ error: validation.error || 'Invalid token' });
      return;
    }

    // Check permission - allow either portfolio or upload permission
    if (!hasPermission(validation.permissions!, 'lightroom:portfolio') &&
        !hasPermission(validation.permissions!, 'lightroom:upload')) {
      response.status(403).json({ error: 'Insufficient permissions' });
      return;
    }

    try {
      // Get tenant to check tier and get categories
      const tenantDoc = await db.collection('tenants').doc(validation.tenantId!).get();
      if (!tenantDoc.exists) {
        response.status(404).json({ error: 'Tenant not found' });
        return;
      }

      const tenant = tenantDoc.data()!;
      if (!canUseLightroom(tenant.subscriptionTier || 'basic')) {
        response.status(403).json({ error: 'Lightroom integration not available for this tier' });
        return;
      }

      // Get categories from tenant document, or use defaults
      let categories = tenant.galleryCategories;
      if (!categories || categories.length === 0) {
        // Seed default categories for the tenant
        const defaultCategories = DEFAULT_PORTFOLIO_CATEGORIES.map((cat, index) => ({
          ...cat,
          order: index,
        }));

        await db.collection('tenants').doc(validation.tenantId!).update({
          galleryCategories: defaultCategories,
          updatedAt: FieldValue.serverTimestamp(),
        });

        categories = defaultCategories;
      }

      // Filter to only active categories and sort by order
      const activeCategories = categories
        .filter((cat: any) => cat.isActive !== false)
        .sort((a: any, b: any) => (a.order || 0) - (b.order || 0))
        .map((cat: any) => ({
          id: cat.id,
          name: cat.name,
        }));

      response.json({
        success: true,
        categories: activeCategories,
        tenantName: tenant.businessName,
      });
    } catch (err) {
      console.error('Error listing portfolio categories:', err);
      response.status(500).json({
        error: `Failed to list categories: ${err instanceof Error ? err.message : 'Unknown error'}`,
      });
    }
  }
);

/**
 * Upload an image to portfolio from Lightroom
 * Uses API token authentication
 */
export const lightroomUploadPortfolioImage = onRequest(
  {
    cors: true,
    timeoutSeconds: 120,
    memory: '512MiB',
  },
  async (request, response) => {
    setCorsHeaders(response);

    // Handle preflight
    if (request.method === 'OPTIONS') {
      response.status(204).send('');
      return;
    }

    if (request.method !== 'POST') {
      response.status(405).json({ error: 'Method not allowed' });
      return;
    }

    // Validate API token
    const token = extractBearerToken(request.headers.authorization);
    if (!token) {
      response.status(401).json({ error: 'Missing or invalid Authorization header' });
      return;
    }

    const validation = await validateToken(token);
    if (!validation.valid) {
      response.status(401).json({ error: validation.error || 'Invalid token' });
      return;
    }

    // Check permission - allow either portfolio or upload permission
    if (!hasPermission(validation.permissions!, 'lightroom:portfolio') &&
        !hasPermission(validation.permissions!, 'lightroom:upload')) {
      response.status(403).json({ error: 'Insufficient permissions' });
      return;
    }

    try {
      const { categoryId, imageData, filename, mimeType, caption } = request.body as {
        categoryId: string;
        imageData: string; // Base64 encoded
        filename: string;
        mimeType?: string;
        caption?: string;
      };

      if (!categoryId || !imageData || !filename) {
        response.status(400).json({ error: 'categoryId, imageData, and filename are required' });
        return;
      }

      // Check tier
      const tenantDoc = await db.collection('tenants').doc(validation.tenantId!).get();
      if (!tenantDoc.exists) {
        response.status(404).json({ error: 'Tenant not found' });
        return;
      }

      const tenant = tenantDoc.data()!;
      if (!canUseLightroom(tenant.subscriptionTier || 'basic')) {
        response.status(403).json({ error: 'Lightroom integration not available for this tier' });
        return;
      }

      // Verify category exists for this tenant
      const categories = tenant.galleryCategories || [];
      const categoryExists = categories.some((cat: any) => cat.id === categoryId && cat.isActive !== false);
      if (!categoryExists) {
        response.status(400).json({ error: 'Invalid category ID' });
        return;
      }

      // Decode base64 image
      let imageBuffer: Buffer;
      try {
        imageBuffer = Buffer.from(imageData, 'base64');
      } catch (decodeErr) {
        console.error('Base64 decode error:', decodeErr);
        response.status(400).json({ error: 'Invalid base64 image data' });
        return;
      }

      // Check file size (10MB limit)
      const MAX_FILE_SIZE = 10 * 1024 * 1024;
      if (imageBuffer.length > MAX_FILE_SIZE) {
        response.status(400).json({
          error: `Image exceeds 10MB limit (${(imageBuffer.length / 1024 / 1024).toFixed(2)}MB)`,
        });
        return;
      }

      // Get image metadata before conversion
      let imageMetadata;
      try {
        imageMetadata = await sharp(imageBuffer).metadata();
      } catch (metaErr) {
        console.error('Error reading image metadata:', metaErr);
      }

      // Convert to WebP using Sharp
      let webpBuffer: Buffer;
      try {
        webpBuffer = await sharp(imageBuffer).webp({ quality: 85 }).toBuffer();
      } catch (sharpErr) {
        console.error('Sharp processing error:', sharpErr);
        response.status(400).json({
          error: `Failed to process image: ${sharpErr instanceof Error ? sharpErr.message : 'Unknown format'}`,
        });
        return;
      }

      // Generate thumbnail (400px max dimension)
      let thumbnailBuffer: Buffer;
      try {
        thumbnailBuffer = await sharp(imageBuffer)
          .resize(400, 400, { fit: 'inside', withoutEnlargement: true })
          .webp({ quality: 70 })
          .toBuffer();
      } catch (thumbErr) {
        console.error('Thumbnail generation error:', thumbErr);
        // Continue without thumbnail if it fails
        thumbnailBuffer = webpBuffer;
      }

      // Generate unique filename
      const timestamp = Date.now();
      const sanitizedFilename = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
      const webpFilename = sanitizedFilename.replace(/\.[^.]+$/, '') + '.webp';
      const storagePath = `tenants/${validation.tenantId}/portfolio/${categoryId}/${timestamp}_${webpFilename}`;
      const thumbnailPath = `tenants/${validation.tenantId}/portfolio/${categoryId}/thumbnails/${timestamp}_${webpFilename}`;

      // Upload to Firebase Storage
      const bucket = storage.bucket();

      // Upload main image
      const mainFile = bucket.file(storagePath);
      await mainFile.save(webpBuffer, {
        metadata: {
          contentType: 'image/webp',
          metadata: {
            uploadedFrom: 'lightroom',
            originalFilename: filename,
            originalMimeType: mimeType || 'image/jpeg',
          },
        },
      });
      await mainFile.makePublic();
      const publicUrl = `https://storage.googleapis.com/${bucket.name}/${storagePath}`;

      // Upload thumbnail
      const thumbFile = bucket.file(thumbnailPath);
      await thumbFile.save(thumbnailBuffer, {
        metadata: {
          contentType: 'image/webp',
          metadata: {
            uploadedFrom: 'lightroom',
            isThumbnail: 'true',
          },
        },
      });
      await thumbFile.makePublic();
      const thumbnailUrl = `https://storage.googleapis.com/${bucket.name}/${thumbnailPath}`;

      // Get the next order number for this category
      const existingImages = await db
        .collection('portfolio-images')
        .where('tenantId', '==', validation.tenantId)
        .where('category', '==', categoryId)
        .orderBy('order', 'desc')
        .limit(1)
        .get();

      let nextOrder = 0;
      if (!existingImages.empty) {
        const lastImage = existingImages.docs[0].data();
        nextOrder = (lastImage.order || 0) + 1;
      }

      // Create portfolio image document in Firestore
      const portfolioImageData = {
        tenantId: validation.tenantId,
        category: categoryId,
        filename: webpFilename,
        path: storagePath,
        url: publicUrl,
        thumbnailUrl: thumbnailUrl,
        isVisible: true,
        order: nextOrder,
        uploadedAt: FieldValue.serverTimestamp(),
        caption: caption || null,
        fileSize: webpBuffer.length,
        dimensions: imageMetadata
          ? {
              width: imageMetadata.width || 0,
              height: imageMetadata.height || 0,
            }
          : null,
        metadata: {
          uploadedFrom: 'lightroom',
          originalFilename: filename,
        },
      };

      const docRef = await db.collection('portfolio-images').add(portfolioImageData);

      // Update tenant storage usage
      const storageIncrease = webpBuffer.length + thumbnailBuffer.length;
      await db
        .collection('tenants')
        .doc(validation.tenantId!)
        .update({
          'usage.storageUsedBytes': FieldValue.increment(storageIncrease),
          'usage.lastUpdatedAt': FieldValue.serverTimestamp(),
        });

      response.json({
        success: true,
        image: {
          id: docRef.id,
          url: publicUrl,
          thumbnailUrl: thumbnailUrl,
          category: categoryId,
        },
      });
    } catch (err) {
      console.error('Error uploading portfolio image:', err);
      response.status(500).json({
        error: `Failed to upload image: ${err instanceof Error ? err.message : 'Unknown error'}`,
      });
    }
  }
);
