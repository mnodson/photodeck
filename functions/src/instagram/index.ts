import { onCall, onRequest, HttpsError } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { getFirestore, FieldValue, Timestamp, FieldPath } from 'firebase-admin/firestore';
import { InstagramService } from './instagram-service';
import {
  facebookAppId,
  facebookAppSecret,
  INSTAGRAM_REDIRECT_URI,
  APP_URL,
} from '../config';
import { TIER_FEATURES } from '../stripe/stripe-service';

const db = getFirestore();

/**
 * Validate tenant access and return tenant data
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
 * Check if tenant has Instagram integration access (enterprise tier)
 */
function canUseInstagram(tier: string): boolean {
  return TIER_FEATURES[tier as keyof typeof TIER_FEATURES]?.instagramIntegration === true;
}

/**
 * Generate a random state token for OAuth CSRF protection
 */
function generateStateToken(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < 32; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

/**
 * Initiate Instagram OAuth flow
 * Returns the OAuth URL for the user to authorize
 */
export const instagramInitiateOAuth = onCall(
  {
    secrets: [facebookAppId, facebookAppSecret],
    enforceAppCheck: false,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { tenantId, returnUrl } = request.data as { tenantId: string; returnUrl?: string };

    if (!tenantId) {
      throw new HttpsError('invalid-argument', 'tenantId is required');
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
    if (!canUseInstagram(tenant.subscriptionTier || 'basic')) {
      throw new HttpsError(
        'failed-precondition',
        'Instagram integration is only available for Enterprise tier'
      );
    }

    try {
      const instagramService = new InstagramService(
        facebookAppId.value(),
        facebookAppSecret.value(),
        INSTAGRAM_REDIRECT_URI
      );

      // Generate and store state token with return URL
      const state = generateStateToken();
      await instagramService.storeOAuthState(state, tenantId, returnUrl);

      // Generate OAuth URL
      const oauthUrl = instagramService.generateOAuthUrl(tenantId, state);

      return { oauthUrl };
    } catch (err) {
      console.error('Error initiating Instagram OAuth:', err);
      throw new HttpsError(
        'internal',
        `Failed to initiate OAuth: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    }
  }
);

/**
 * OAuth callback handler
 * Handles the redirect from Facebook after user authorization
 */
export const instagramOAuthCallback = onRequest(
  {
    secrets: [facebookAppId, facebookAppSecret],
  },
  async (request, response) => {
    const { code, state, error, error_description } = request.query as {
      code?: string;
      state?: string;
      error?: string;
      error_description?: string;
    };

    // Default fallback URL
    let returnUrl = APP_URL;

    // Parse state to get tenantId and stateToken early so we can look up returnUrl
    let tenantId = '';
    let stateToken = '';
    if (state) {
      [tenantId, stateToken] = (state as string).split(':');
    }

    // Try to get stored return URL
    if (tenantId && stateToken) {
      try {
        const stateDoc = await db.collection('instagram-oauth-states').doc(stateToken).get();
        if (stateDoc.exists) {
          const stateData = stateDoc.data();
          if (stateData?.returnUrl) {
            returnUrl = stateData.returnUrl;
          }
        }
      } catch (e) {
        console.error('Error fetching state for return URL:', e);
      }
    }

    // Handle OAuth errors
    if (error) {
      console.error('OAuth error:', error, error_description);
      response.redirect(`${returnUrl}/instagram-admin?error=${encodeURIComponent(error_description || error)}`);
      return;
    }

    if (!code || !state) {
      response.redirect(`${returnUrl}/instagram-admin?error=missing_parameters`);
      return;
    }

    if (!tenantId || !stateToken) {
      response.redirect(`${returnUrl}/instagram-admin?error=invalid_state`);
      return;
    }

    try {
      const instagramService = new InstagramService(
        facebookAppId.value(),
        facebookAppSecret.value(),
        INSTAGRAM_REDIRECT_URI
      );

      // Verify state token (this also deletes it)
      const validState = await instagramService.verifyOAuthState(stateToken, tenantId);
      if (!validState) {
        response.redirect(`${returnUrl}/instagram-admin?error=invalid_state_token`);
        return;
      }

      // Exchange code for short-lived token
      const { accessToken: shortToken } = await instagramService.exchangeCodeForToken(code as string);

      // Get long-lived token
      const { accessToken: longToken, expiresIn } = await instagramService.getLongLivedToken(shortToken);

      // Get user's Facebook Pages
      const pages = await instagramService.getUserPages(longToken);
      console.log(`Found ${pages.length} Facebook Pages for user`);

      if (pages.length === 0) {
        console.log('No Facebook Pages found. User needs to: 1) Have a Facebook Page they manage, 2) Grant access to it during OAuth');
        response.redirect(`${returnUrl}/instagram-admin?error=no_facebook_pages&detail=${encodeURIComponent('You need a Facebook Page that you manage. During login, make sure to grant access to your Page.')}`);
        return;
      }

      // Find a page with an Instagram Business Account
      let instagramAccount: { id: string; username: string } | null = null;
      let connectedPage: { id: string; name: string; accessToken: string } | null = null;

      for (const page of pages) {
        const igAccount = await instagramService.getInstagramBusinessAccount(page.id, page.accessToken);
        if (igAccount) {
          instagramAccount = igAccount;
          connectedPage = page;
          break;
        }
      }

      if (!instagramAccount || !connectedPage) {
        console.log('No Instagram Business Account found on any Facebook Page');
        response.redirect(`${returnUrl}/instagram-admin?error=no_instagram_business_account&detail=${encodeURIComponent('Your Facebook Page does not have an Instagram Business/Creator account linked. Go to your Instagram app → Settings → Account → Switch to Professional Account, then connect it to your Facebook Page.')}`);
        return;
      }

      // Calculate token expiration
      const tokenExpiresAt = new Date();
      tokenExpiresAt.setSeconds(tokenExpiresAt.getSeconds() + expiresIn);

      // Store connection
      await instagramService.storeConnection({
        tenantId,
        instagramUserId: instagramAccount.id,
        instagramUsername: instagramAccount.username,
        accessToken: connectedPage.accessToken, // Use page access token for Instagram API
        tokenExpiresAt: Timestamp.fromDate(tokenExpiresAt),
        pageId: connectedPage.id,
        pageName: connectedPage.name,
      });

      // Redirect back to the origin
      response.redirect(`${returnUrl}/instagram-admin?success=true`);
    } catch (err) {
      console.error('OAuth callback error:', err);
      response.redirect(
        `${returnUrl}/instagram-admin?error=${encodeURIComponent(err instanceof Error ? err.message : 'Connection failed')}`
      );
    }
  }
);

/**
 * Disconnect Instagram account
 */
export const instagramDisconnect = onCall(
  {
    secrets: [facebookAppId, facebookAppSecret],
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
      const instagramService = new InstagramService(
        facebookAppId.value(),
        facebookAppSecret.value(),
        INSTAGRAM_REDIRECT_URI
      );

      await instagramService.deleteConnection(tenantId);

      return { success: true };
    } catch (err) {
      console.error('Error disconnecting Instagram:', err);
      throw new HttpsError(
        'internal',
        `Failed to disconnect: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    }
  }
);

/**
 * Get Instagram connection status
 */
export const instagramGetConnection = onCall(
  {
    secrets: [facebookAppId, facebookAppSecret],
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
      const instagramService = new InstagramService(
        facebookAppId.value(),
        facebookAppSecret.value(),
        INSTAGRAM_REDIRECT_URI
      );

      const connection = await instagramService.getConnection(tenantId);

      if (!connection) {
        return { connected: false };
      }

      return {
        connected: true,
        username: connection.instagramUsername,
        pageName: connection.pageName,
        connectedAt: connection.connectedAt?.toDate?.()?.toISOString(),
        tokenExpiresAt: connection.tokenExpiresAt?.toDate?.()?.toISOString(),
      };
    } catch (err) {
      console.error('Error getting Instagram connection:', err);
      throw new HttpsError(
        'internal',
        `Failed to get connection: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    }
  }
);

/**
 * Create a post on Instagram
 */
export const instagramCreatePost = onCall(
  {
    secrets: [facebookAppId, facebookAppSecret],
    enforceAppCheck: false,
    timeoutSeconds: 60,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { tenantId, imageUrl, caption, portfolioImageId, originalImageUrl } = request.data as {
      tenantId: string;
      imageUrl: string;
      caption: string;
      portfolioImageId: string;
      originalImageUrl?: string;
    };

    if (!tenantId || !imageUrl) {
      throw new HttpsError('invalid-argument', 'tenantId and imageUrl are required');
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
    if (!canUseInstagram(tenant.subscriptionTier || 'basic')) {
      throw new HttpsError(
        'failed-precondition',
        'Instagram integration is only available for Enterprise tier'
      );
    }

    try {
      const instagramService = new InstagramService(
        facebookAppId.value(),
        facebookAppSecret.value(),
        INSTAGRAM_REDIRECT_URI
      );

      // Get connection
      const connection = await instagramService.getConnection(tenantId);
      if (!connection) {
        throw new HttpsError('failed-precondition', 'Instagram account not connected');
      }

      // Check if token is expired
      const tokenExpiry = connection.tokenExpiresAt?.toDate?.();
      if (tokenExpiry && tokenExpiry < new Date()) {
        throw new HttpsError('failed-precondition', 'Instagram token expired. Please reconnect.');
      }

      // Create media container
      const containerId = await instagramService.createMediaContainer(
        connection.instagramUserId,
        imageUrl,
        caption || '',
        connection.accessToken
      );

      // Wait a moment for container to be ready
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Publish the media
      const { id: mediaId } = await instagramService.publishMedia(
        connection.instagramUserId,
        containerId,
        connection.accessToken
      );

      // Get permalink and Instagram's hosted image URL
      const { permalink, media_url } = await instagramService.getMediaDetails(mediaId, connection.accessToken);

      // Lookup original portfolio image URL for fallback
      let portfolioImageUrl: string | undefined;
      if (portfolioImageId) {
        const portfolioDoc = await db.collection('portfolio-images').doc(portfolioImageId).get();
        if (portfolioDoc.exists) {
          const portfolioData = portfolioDoc.data();
          portfolioImageUrl = portfolioData?.thumbnailUrl || portfolioData?.url;
        }
      }
      // Also accept originalImageUrl passed from frontend (for cropped images that get uploaded)
      const finalOriginalUrl = originalImageUrl || portfolioImageUrl;

      // Store post record - use Instagram's CDN URL for reliable display
      const postId = await instagramService.storePost({
        id: '',
        tenantId,
        instagramMediaId: mediaId,
        portfolioImageId: portfolioImageId || '',
        imageUrl: media_url || imageUrl, // Prefer Instagram's CDN URL
        originalImageUrl: finalOriginalUrl, // Store our own URL as fallback
        caption: caption || '',
        permalink,
      });

      return {
        success: true,
        postId,
        mediaId,
        permalink,
      };
    } catch (err) {
      console.error('Error creating Instagram post:', err);
      throw new HttpsError(
        'internal',
        `Failed to create post: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    }
  }
);

/**
 * Create a carousel post on Instagram with multiple images
 */
export const instagramCreateCarouselPost = onCall(
  {
    secrets: [facebookAppId, facebookAppSecret],
    enforceAppCheck: false,
    timeoutSeconds: 120,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { tenantId, images, caption } = request.data as {
      tenantId: string;
      images: Array<{ portfolioImageId: string; imageUrl: string; originalImageUrl: string }>;
      caption: string;
    };

    if (!tenantId || !images || !Array.isArray(images) || images.length < 2) {
      throw new HttpsError('invalid-argument', 'tenantId and at least 2 images are required');
    }

    if (images.length > 10) {
      throw new HttpsError('invalid-argument', 'Maximum 10 images allowed for carousel posts');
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
    if (!canUseInstagram(tenant.subscriptionTier || 'basic')) {
      throw new HttpsError(
        'failed-precondition',
        'Instagram integration is only available for Enterprise tier'
      );
    }

    try {
      const instagramService = new InstagramService(
        facebookAppId.value(),
        facebookAppSecret.value(),
        INSTAGRAM_REDIRECT_URI
      );

      // Get connection
      const connection = await instagramService.getConnection(tenantId);
      if (!connection) {
        throw new HttpsError('failed-precondition', 'Instagram account not connected');
      }

      // Check if token is expired
      const tokenExpiry = connection.tokenExpiresAt?.toDate?.();
      if (tokenExpiry && tokenExpiry < new Date()) {
        throw new HttpsError('failed-precondition', 'Instagram token expired. Please reconnect.');
      }

      // Create media containers for each image
      const mediaContainerIds: string[] = [];
      for (const image of images) {
        const containerId = await instagramService.createMediaContainer(
          connection.instagramUserId,
          image.imageUrl,
          '', // No caption for individual items
          connection.accessToken
        );
        mediaContainerIds.push(containerId);

        // Small delay between API calls to avoid rate limiting
        await new Promise((resolve) => setTimeout(resolve, 500));
      }

      // Create carousel container
      const carouselContainerId = await instagramService.createCarouselContainer(
        connection.instagramUserId,
        mediaContainerIds,
        caption || '',
        connection.accessToken
      );

      // Wait for carousel to be ready
      await new Promise((resolve) => setTimeout(resolve, 3000));

      // Publish the carousel
      const { id: mediaId } = await instagramService.publishMedia(
        connection.instagramUserId,
        carouselContainerId,
        connection.accessToken
      );

      // Get permalink
      const { permalink, media_url } = await instagramService.getMediaDetails(mediaId, connection.accessToken);

      // Store post record with carousel data
      const postId = await instagramService.storePost({
        id: '',
        tenantId,
        instagramMediaId: mediaId,
        portfolioImageId: images[0].portfolioImageId, // Use first image as primary
        imageUrl: media_url || images[0].imageUrl,
        originalImageUrl: images[0].originalImageUrl,
        portfolioImageIds: images.map(img => img.portfolioImageId),
        imageUrls: images.map(img => img.imageUrl),
        originalImageUrls: images.map(img => img.originalImageUrl),
        isCarousel: true,
        caption: caption || '',
        permalink,
      });

      return {
        success: true,
        postId,
        mediaId,
        permalink,
      };
    } catch (err) {
      console.error('Error creating Instagram carousel post:', err);
      throw new HttpsError(
        'internal',
        `Failed to create carousel post: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    }
  }
);

/**
 * Get Instagram posts for a tenant
 */
export const instagramGetPosts = onCall(
  {
    secrets: [facebookAppId, facebookAppSecret],
    enforceAppCheck: false,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { tenantId, limit } = request.data as { tenantId: string; limit?: number };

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
      const instagramService = new InstagramService(
        facebookAppId.value(),
        facebookAppSecret.value(),
        INSTAGRAM_REDIRECT_URI
      );

      const posts = await instagramService.getPosts(tenantId, limit || 20);

      // Collect unique portfolio image IDs to lookup fallback URLs
      const portfolioImageIds = posts
        .map((p) => p.portfolioImageId)
        .filter((id): id is string => !!id && id.length > 0);

      console.log('Posts portfolioImageIds:', portfolioImageIds);

      // Lookup portfolio images for fallback URLs
      const fallbackUrls: Record<string, string> = {};
      if (portfolioImageIds.length > 0) {
        // Batch lookup portfolio images (max 30 at a time for Firestore 'in' query)
        const uniqueIds = [...new Set(portfolioImageIds)];
        console.log('Looking up portfolio images:', uniqueIds);

        const batches = [];
        for (let i = 0; i < uniqueIds.length; i += 30) {
          batches.push(uniqueIds.slice(i, i + 30));
        }

        for (const batch of batches) {
          const imagesSnapshot = await db
            .collection('portfolio-images')
            .where(FieldPath.documentId(), 'in', batch)
            .get();

          console.log(`Found ${imagesSnapshot.size} portfolio images for batch of ${batch.length}`);

          imagesSnapshot.docs.forEach((doc) => {
            const data = doc.data();
            // Use thumbnailUrl if available (smaller/faster), otherwise full URL
            fallbackUrls[doc.id] = data.thumbnailUrl || data.url || '';
            console.log(`Portfolio image ${doc.id}: thumbnailUrl=${!!data.thumbnailUrl}, url=${!!data.url}`);
          });
        }
      }

      console.log('Fallback URLs map:', Object.keys(fallbackUrls));

      // For posts without fallback URLs, try to refresh image URL from Instagram API
      const connection = await instagramService.getConnection(tenantId);
      const refreshedUrls: Record<string, string> = {};

      if (connection && connection.accessToken) {
        // Check token expiry
        const tokenExpiry = connection.tokenExpiresAt?.toDate?.();
        const tokenValid = !tokenExpiry || tokenExpiry > new Date();

        if (tokenValid) {
          // Find posts that need URL refresh (no portfolio fallback and not deleted)
          const postsNeedingRefresh = posts.filter(
            (p) =>
              !p.deletedOnInstagram &&
              p.instagramMediaId &&
              (!p.portfolioImageId || !fallbackUrls[p.portfolioImageId])
          );

          console.log(`Refreshing URLs for ${postsNeedingRefresh.length} posts from Instagram API`);

          // Refresh URLs in parallel (with limit to avoid rate limiting)
          const refreshPromises = postsNeedingRefresh.slice(0, 10).map(async (post) => {
            try {
              const details = await instagramService.getMediaDetails(
                post.instagramMediaId,
                connection.accessToken
              );
              if (details.media_url) {
                refreshedUrls[post.id] = details.media_url;
                // Also update the stored URL in Firestore for future requests
                await db.collection('instagram-posts').doc(post.id).update({
                  imageUrl: details.media_url,
                  urlRefreshedAt: FieldValue.serverTimestamp(),
                });
                console.log(`Refreshed URL for post ${post.id}`);
              }
            } catch (err) {
              console.error(`Failed to refresh URL for post ${post.id}:`, err);
            }
          });

          await Promise.all(refreshPromises);
        }
      }

      // For deleted posts without fallback, try to find portfolio image by querying with tenantId
      // This helps when portfolioImageId doesn't match but the image still exists
      const deletedPostsWithoutFallback = posts.filter(
        (p) => p.deletedOnInstagram && p.portfolioImageId && !fallbackUrls[p.portfolioImageId]
      );

      if (deletedPostsWithoutFallback.length > 0) {
        console.log(`Looking for portfolio images for ${deletedPostsWithoutFallback.length} deleted posts`);

        // Try using originalImageUrl if stored, otherwise check if we can find by other means
        for (const post of deletedPostsWithoutFallback) {
          // Check if the post has originalImageUrl stored (new posts will have this)
          const postDoc = await db.collection('instagram-posts').doc(post.id).get();
          const postData = postDoc.data();
          if (postData?.originalImageUrl) {
            fallbackUrls[post.portfolioImageId] = postData.originalImageUrl;
            console.log(`Using originalImageUrl for deleted post ${post.id}`);
          }
        }
      }

      return {
        posts: posts.map((post) => {
          // Determine the best fallback URL
          const fallbackFromPortfolio = post.portfolioImageId ? fallbackUrls[post.portfolioImageId] : undefined;
          const fallback = fallbackFromPortfolio || post.originalImageUrl;

          return {
            id: post.id,
            mediaId: post.instagramMediaId,
            // Use refreshed URL if available, otherwise use stored URL
            imageUrl: refreshedUrls[post.id] || post.imageUrl,
            fallbackImageUrl: fallback,
            originalImageUrl: post.originalImageUrl,
            portfolioImageId: post.portfolioImageId,
            // Carousel fields
            isCarousel: post.isCarousel || false,
            imageUrls: post.imageUrls || undefined,
            portfolioImageIds: post.portfolioImageIds || undefined,
            originalImageUrls: post.originalImageUrls || undefined,
            caption: post.caption,
            permalink: post.permalink,
            postedAt: post.postedAt?.toDate?.()?.toISOString(),
            stats: post.stats
              ? {
                  likes: post.stats.likes,
                  comments: post.stats.comments,
                  reach: post.stats.reach,
                  impressions: post.stats.impressions,
                  lastUpdated: post.stats.lastUpdated?.toDate?.()?.toISOString(),
                }
              : null,
            deletedOnInstagram: post.deletedOnInstagram || false,
            deletedDetectedAt: post.deletedDetectedAt?.toDate?.()?.toISOString(),
          };
        }),
      };
    } catch (err) {
      console.error('Error getting Instagram posts:', err);
      throw new HttpsError(
        'internal',
        `Failed to get posts: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    }
  }
);

/**
 * Refresh stats for a specific post
 */
export const instagramRefreshPostStats = onCall(
  {
    secrets: [facebookAppId, facebookAppSecret],
    enforceAppCheck: false,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { tenantId, postId } = request.data as { tenantId: string; postId: string };

    if (!tenantId || !postId) {
      throw new HttpsError('invalid-argument', 'tenantId and postId are required');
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
      const instagramService = new InstagramService(
        facebookAppId.value(),
        facebookAppSecret.value(),
        INSTAGRAM_REDIRECT_URI
      );

      // Get connection
      const connection = await instagramService.getConnection(tenantId);
      if (!connection) {
        throw new HttpsError('failed-precondition', 'Instagram account not connected');
      }

      // Get post
      const postDoc = await db.collection('instagram-posts').doc(postId).get();
      if (!postDoc.exists) {
        throw new HttpsError('not-found', 'Post not found');
      }

      const post = postDoc.data()!;

      // Verify post belongs to tenant
      if (post.tenantId !== tenantId) {
        throw new HttpsError('permission-denied', 'Post does not belong to this tenant');
      }

      // Get fresh stats
      const stats = await instagramService.getMediaInsights(post.instagramMediaId, connection.accessToken);

      // Update post
      await instagramService.updatePostStats(postId, stats);

      return {
        success: true,
        stats: {
          likes: stats.likes,
          comments: stats.comments,
        },
      };
    } catch (err) {
      console.error('Error refreshing post stats:', err);
      throw new HttpsError(
        'internal',
        `Failed to refresh stats: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    }
  }
);

/**
 * Scheduled function to refresh tokens before they expire
 * Runs daily to check and refresh tokens expiring within 7 days
 */
export const instagramScheduledTokenRefresh = onSchedule(
  {
    schedule: 'every 24 hours',
    secrets: [facebookAppId, facebookAppSecret],
  },
  async () => {
    console.log('Running Instagram token refresh...');

    try {
      const instagramService = new InstagramService(
        facebookAppId.value(),
        facebookAppSecret.value(),
        INSTAGRAM_REDIRECT_URI
      );

      const expiringConnections = await instagramService.getExpiringConnections();

      console.log(`Found ${expiringConnections.length} connections with expiring tokens`);

      for (const connection of expiringConnections) {
        try {
          const { accessToken, expiresIn } = await instagramService.refreshToken(connection.accessToken);

          const tokenExpiresAt = new Date();
          tokenExpiresAt.setSeconds(tokenExpiresAt.getSeconds() + expiresIn);

          await db.collection('instagram-connections').doc(connection.tenantId).update({
            accessToken,
            tokenExpiresAt: Timestamp.fromDate(tokenExpiresAt),
            updatedAt: FieldValue.serverTimestamp(),
          });

          console.log(`Refreshed token for tenant ${connection.tenantId}`);
        } catch (err) {
          console.error(`Failed to refresh token for tenant ${connection.tenantId}:`, err);
        }
      }
    } catch (err) {
      console.error('Error in scheduled token refresh:', err);
    }
  }
);

/**
 * Scheduled function to sync stats for all posts
 * Runs daily to update engagement metrics
 */
export const instagramScheduledStatsSync = onSchedule(
  {
    schedule: 'every 24 hours',
    secrets: [facebookAppId, facebookAppSecret],
  },
  async () => {
    console.log('Running Instagram stats sync...');

    try {
      const instagramService = new InstagramService(
        facebookAppId.value(),
        facebookAppSecret.value(),
        INSTAGRAM_REDIRECT_URI
      );

      // Get all connections
      const connectionsSnapshot = await db.collection('instagram-connections').get();

      for (const connDoc of connectionsSnapshot.docs) {
        const connection = connDoc.data();

        // Skip if token is expired
        const tokenExpiry = connection.tokenExpiresAt?.toDate?.();
        if (tokenExpiry && tokenExpiry < new Date()) {
          console.log(`Skipping tenant ${connDoc.id} - token expired`);
          continue;
        }

        // Get posts for this tenant from the last 30 days
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const postsSnapshot = await db
          .collection('instagram-posts')
          .where('tenantId', '==', connDoc.id)
          .where('postedAt', '>=', Timestamp.fromDate(thirtyDaysAgo))
          .get();

        for (const postDoc of postsSnapshot.docs) {
          const post = postDoc.data();

          try {
            const stats = await instagramService.getMediaInsights(
              post.instagramMediaId,
              connection.accessToken
            );

            await instagramService.updatePostStats(postDoc.id, stats);
          } catch (err) {
            console.error(`Failed to update stats for post ${postDoc.id}:`, err);
          }
        }

        console.log(`Updated stats for ${postsSnapshot.size} posts for tenant ${connDoc.id}`);
      }
    } catch (err) {
      console.error('Error in scheduled stats sync:', err);
    }
  }
);

/**
 * Scheduled function to check for deleted Instagram posts
 * Runs every 12 hours to identify posts that were deleted on Instagram
 */
export const instagramScheduledDeletedPostCheck = onSchedule(
  {
    schedule: 'every 12 hours',
    secrets: [facebookAppId, facebookAppSecret],
    timeoutSeconds: 300, // 5 minutes timeout for processing all tenants
  },
  async () => {
    console.log('Running Instagram deleted post check...');

    try {
      const instagramService = new InstagramService(
        facebookAppId.value(),
        facebookAppSecret.value(),
        INSTAGRAM_REDIRECT_URI
      );

      // Get all connections
      const connectionsSnapshot = await db.collection('instagram-connections').get();
      let totalChecked = 0;
      let totalDeleted = 0;

      for (const connDoc of connectionsSnapshot.docs) {
        const connection = connDoc.data();

        // Skip if token is expired
        const tokenExpiry = connection.tokenExpiresAt?.toDate?.();
        if (tokenExpiry && tokenExpiry < new Date()) {
          console.log(`Skipping tenant ${connDoc.id} - token expired`);
          continue;
        }

        // Get all posts for this tenant (that aren't already marked deleted)
        const posts = await instagramService.getAllPostsForTenant(connDoc.id);

        for (const post of posts) {
          try {
            const exists = await instagramService.checkMediaExists(
              post.instagramMediaId,
              connection.accessToken
            );

            if (!exists) {
              console.log(`Post ${post.id} (media ${post.instagramMediaId}) no longer exists on Instagram`);
              await instagramService.markPostAsDeleted(post.id);
              totalDeleted++;
            }

            totalChecked++;

            // Add a small delay to avoid rate limiting
            await new Promise((resolve) => setTimeout(resolve, 200));
          } catch (err) {
            // If we get an error checking (not a 404-type error), skip this post
            console.error(`Error checking post ${post.id}:`, err);
          }
        }

        console.log(`Checked ${posts.length} posts for tenant ${connDoc.id}`);
      }

      console.log(`Deleted post check complete. Checked: ${totalChecked}, Marked deleted: ${totalDeleted}`);
    } catch (err) {
      console.error('Error in scheduled deleted post check:', err);
    }
  }
);

/**
 * Remove a deleted Instagram post record
 * Called by user to clean up posts that were deleted on Instagram
 */
export const instagramRemoveDeletedPost = onCall(
  {
    secrets: [facebookAppId, facebookAppSecret],
    enforceAppCheck: false,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { tenantId, postId } = request.data as { tenantId: string; postId: string };

    if (!tenantId || !postId) {
      throw new HttpsError('invalid-argument', 'tenantId and postId are required');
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
      // Verify post belongs to tenant
      const postDoc = await db.collection('instagram-posts').doc(postId).get();
      if (!postDoc.exists) {
        throw new HttpsError('not-found', 'Post not found');
      }

      const post = postDoc.data()!;
      if (post.tenantId !== tenantId) {
        throw new HttpsError('permission-denied', 'Post does not belong to this tenant');
      }

      const instagramService = new InstagramService(
        facebookAppId.value(),
        facebookAppSecret.value(),
        INSTAGRAM_REDIRECT_URI
      );

      await instagramService.deletePost(postId);

      return { success: true };
    } catch (err) {
      console.error('Error removing deleted post:', err);
      throw new HttpsError(
        'internal',
        `Failed to remove post: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    }
  }
);
