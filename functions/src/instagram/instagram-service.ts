import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore';

const db = getFirestore();

/**
 * Instagram connection stored in Firestore
 */
export interface InstagramConnection {
  tenantId: string;
  instagramUserId: string;
  instagramUsername: string;
  accessToken: string;
  tokenExpiresAt: Timestamp;
  pageId: string;
  pageName: string;
  connectedAt: Timestamp;
  updatedAt: Timestamp;
}

/**
 * Instagram post stored in Firestore
 */
export interface InstagramPost {
  id: string;
  tenantId: string;
  instagramMediaId: string;
  portfolioImageId: string;
  imageUrl: string;
  /** Original portfolio image URL (Firebase Storage) - fallback when Instagram URL expires */
  originalImageUrl?: string;
  /** Multiple portfolio image IDs for carousel posts */
  portfolioImageIds?: string[];
  /** Multiple image URLs for carousel posts */
  imageUrls?: string[];
  /** Multiple original portfolio image URLs for carousel posts */
  originalImageUrls?: string[];
  /** True if this is a carousel post with multiple images */
  isCarousel?: boolean;
  caption: string;
  permalink: string;
  postedAt: Timestamp;
  stats?: {
    likes: number;
    comments: number;
    reach?: number;
    impressions?: number;
    lastUpdated: Timestamp;
  };
  /** True if the post was deleted on Instagram */
  deletedOnInstagram?: boolean;
  /** Timestamp when deletion was detected */
  deletedDetectedAt?: Timestamp;
}

/**
 * Instagram Graph API Service
 */
export class InstagramService {
  private appId: string;
  private appSecret: string;
  private redirectUri: string;

  constructor(appId: string, appSecret: string, redirectUri: string) {
    this.appId = appId;
    this.appSecret = appSecret;
    this.redirectUri = redirectUri;
  }

  /**
   * Generate OAuth URL for Instagram login
   */
  generateOAuthUrl(tenantId: string, state: string): string {
    const params = new URLSearchParams({
      client_id: this.appId,
      redirect_uri: this.redirectUri,
      // Added business_management for Business Suite managed pages
      scope: 'instagram_basic,instagram_content_publish,pages_show_list,pages_read_engagement,business_management',
      response_type: 'code',
      state: `${tenantId}:${state}`,
      // Force re-authentication so user can pick the correct Facebook account
      auth_type: 'rerequest',
    });

    return `https://www.facebook.com/v18.0/dialog/oauth?${params.toString()}`;
  }

  /**
   * Exchange authorization code for short-lived access token
   */
  async exchangeCodeForToken(code: string): Promise<{ accessToken: string; userId: string }> {
    const params = new URLSearchParams({
      client_id: this.appId,
      client_secret: this.appSecret,
      redirect_uri: this.redirectUri,
      code,
    });

    const response = await fetch(
      `https://graph.facebook.com/v18.0/oauth/access_token?${params.toString()}`
    );

    if (!response.ok) {
      const error = await response.json();
      console.error('Token exchange error:', error);
      throw new Error(error.error?.message || 'Failed to exchange code for token');
    }

    const data = await response.json();
    return {
      accessToken: data.access_token,
      userId: data.user_id || '',
    };
  }

  /**
   * Exchange short-lived token for long-lived token (60 days)
   */
  async getLongLivedToken(shortLivedToken: string): Promise<{ accessToken: string; expiresIn: number }> {
    const params = new URLSearchParams({
      grant_type: 'fb_exchange_token',
      client_id: this.appId,
      client_secret: this.appSecret,
      fb_exchange_token: shortLivedToken,
    });

    const response = await fetch(
      `https://graph.facebook.com/v18.0/oauth/access_token?${params.toString()}`
    );

    if (!response.ok) {
      const error = await response.json();
      console.error('Long-lived token error:', error);
      throw new Error(error.error?.message || 'Failed to get long-lived token');
    }

    const data = await response.json();
    return {
      accessToken: data.access_token,
      expiresIn: data.expires_in || 5184000, // Default 60 days
    };
  }

  /**
   * Refresh a long-lived token before it expires
   */
  async refreshToken(token: string): Promise<{ accessToken: string; expiresIn: number }> {
    const params = new URLSearchParams({
      grant_type: 'fb_exchange_token',
      client_id: this.appId,
      client_secret: this.appSecret,
      fb_exchange_token: token,
    });

    const response = await fetch(
      `https://graph.facebook.com/v18.0/oauth/access_token?${params.toString()}`
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'Failed to refresh token');
    }

    const data = await response.json();
    return {
      accessToken: data.access_token,
      expiresIn: data.expires_in || 5184000,
    };
  }

  /**
   * Get Facebook Pages the user manages
   */
  async getUserPages(accessToken: string): Promise<Array<{ id: string; name: string; accessToken: string }>> {
    // First, let's see who we're authenticated as
    const meResponse = await fetch(
      `https://graph.facebook.com/v18.0/me?fields=id,name,email&access_token=${accessToken}`
    );
    if (meResponse.ok) {
      const meData = await meResponse.json();
      console.log(`Authenticated as Facebook user: ${meData.name} (${meData.email || 'no email'}, ID: ${meData.id})`);
    }

    const response = await fetch(
      `https://graph.facebook.com/v18.0/me/accounts?access_token=${accessToken}`
    );

    if (!response.ok) {
      const error = await response.json();
      console.error('Failed to get pages:', error);
      throw new Error(error.error?.message || 'Failed to get user pages');
    }

    const data = await response.json();
    console.log(`Pages API response:`, JSON.stringify(data, null, 2));

    return (data.data || []).map((page: any) => ({
      id: page.id,
      name: page.name,
      accessToken: page.access_token,
    }));
  }

  /**
   * Get Instagram Business Account ID linked to a Facebook Page
   */
  async getInstagramBusinessAccount(
    pageId: string,
    pageAccessToken: string
  ): Promise<{ id: string; username: string } | null> {
    console.log(`Checking page ${pageId} for Instagram Business Account...`);

    const response = await fetch(
      `https://graph.facebook.com/v18.0/${pageId}?fields=instagram_business_account{id,username}&access_token=${pageAccessToken}`
    );

    if (!response.ok) {
      const error = await response.json();
      console.error(`Failed to get Instagram account for page ${pageId}:`, error);
      throw new Error(error.error?.message || 'Failed to get Instagram business account');
    }

    const data = await response.json();
    console.log(`Page ${pageId} Instagram account data:`, JSON.stringify(data, null, 2));

    if (!data.instagram_business_account) {
      console.log(`Page ${pageId} has no Instagram Business Account linked`);
      return null;
    }

    console.log(`Found Instagram account: @${data.instagram_business_account.username} (ID: ${data.instagram_business_account.id})`);
    return {
      id: data.instagram_business_account.id,
      username: data.instagram_business_account.username,
    };
  }

  /**
   * Create a media container for Instagram post
   */
  async createMediaContainer(
    instagramAccountId: string,
    imageUrl: string,
    caption: string,
    accessToken: string
  ): Promise<string> {
    const params = new URLSearchParams({
      image_url: imageUrl,
      caption,
      access_token: accessToken,
    });

    const response = await fetch(
      `https://graph.facebook.com/v18.0/${instagramAccountId}/media?${params.toString()}`,
      { method: 'POST' }
    );

    if (!response.ok) {
      const error = await response.json();
      console.error('Create media container error:', error);
      throw new Error(error.error?.message || 'Failed to create media container');
    }

    const data = await response.json();
    return data.id;
  }

  /**
   * Create a carousel container for Instagram post with multiple images
   */
  async createCarouselContainer(
    instagramAccountId: string,
    childrenIds: string[],
    caption: string,
    accessToken: string
  ): Promise<string> {
    const params = new URLSearchParams({
      media_type: 'CAROUSEL',
      children: childrenIds.join(','),
      caption,
      access_token: accessToken,
    });

    const response = await fetch(
      `https://graph.facebook.com/v18.0/${instagramAccountId}/media?${params.toString()}`,
      { method: 'POST' }
    );

    if (!response.ok) {
      const error = await response.json();
      console.error('Create carousel container error:', error);
      throw new Error(error.error?.message || 'Failed to create carousel container');
    }

    const data = await response.json();
    return data.id;
  }

  /**
   * Publish a media container to Instagram
   */
  async publishMedia(
    instagramAccountId: string,
    creationId: string,
    accessToken: string
  ): Promise<{ id: string }> {
    const params = new URLSearchParams({
      creation_id: creationId,
      access_token: accessToken,
    });

    const response = await fetch(
      `https://graph.facebook.com/v18.0/${instagramAccountId}/media_publish?${params.toString()}`,
      { method: 'POST' }
    );

    if (!response.ok) {
      const error = await response.json();
      console.error('Publish media error:', error);
      throw new Error(error.error?.message || 'Failed to publish media');
    }

    const data = await response.json();
    return { id: data.id };
  }

  /**
   * Get media details including permalink and media_url
   */
  async getMediaDetails(
    mediaId: string,
    accessToken: string
  ): Promise<{ permalink: string; timestamp: string; media_url: string }> {
    const response = await fetch(
      `https://graph.facebook.com/v18.0/${mediaId}?fields=permalink,timestamp,media_url&access_token=${accessToken}`
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'Failed to get media details');
    }

    return await response.json();
  }

  /**
   * Get basic insights for a media post (likes, comments)
   */
  async getMediaInsights(
    mediaId: string,
    accessToken: string
  ): Promise<{ likes: number; comments: number }> {
    const response = await fetch(
      `https://graph.facebook.com/v18.0/${mediaId}?fields=like_count,comments_count&access_token=${accessToken}`
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'Failed to get media insights');
    }

    const data = await response.json();
    return {
      likes: data.like_count || 0,
      comments: data.comments_count || 0,
    };
  }

  /**
   * Check if a media post still exists on Instagram
   * Returns true if exists, false if deleted or inaccessible
   */
  async checkMediaExists(
    mediaId: string,
    accessToken: string
  ): Promise<boolean> {
    try {
      const response = await fetch(
        `https://graph.facebook.com/v18.0/${mediaId}?fields=id&access_token=${accessToken}`
      );

      if (!response.ok) {
        const error = await response.json();
        // Error codes that indicate the media no longer exists
        // 100 = Invalid parameter (media doesn't exist)
        // 190 = Invalid OAuth token or session expired
        // 803 = Some of the aliases you requested do not exist (media deleted)
        const errorCode = error.error?.code;
        if (errorCode === 100 || errorCode === 803) {
          return false;
        }
        // For other errors (like rate limiting), we can't determine status
        console.warn(`Unexpected error checking media ${mediaId}:`, error);
        throw new Error(error.error?.message || 'Failed to check media');
      }

      return true;
    } catch (err) {
      // If it's our thrown error, re-throw it
      if (err instanceof Error && err.message !== 'Failed to check media') {
        console.error(`Error checking if media ${mediaId} exists:`, err);
      }
      throw err;
    }
  }

  /**
   * Store Instagram connection in Firestore
   */
  async storeConnection(connection: Omit<InstagramConnection, 'connectedAt' | 'updatedAt'>): Promise<void> {
    await db.collection('instagram-connections').doc(connection.tenantId).set({
      ...connection,
      connectedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  }

  /**
   * Get Instagram connection for a tenant
   */
  async getConnection(tenantId: string): Promise<InstagramConnection | null> {
    const doc = await db.collection('instagram-connections').doc(tenantId).get();
    if (!doc.exists) {
      return null;
    }
    return doc.data() as InstagramConnection;
  }

  /**
   * Delete Instagram connection
   */
  async deleteConnection(tenantId: string): Promise<void> {
    await db.collection('instagram-connections').doc(tenantId).delete();
  }

  /**
   * Store an Instagram post record
   */
  async storePost(post: Omit<InstagramPost, 'postedAt'>): Promise<string> {
    // Don't store the 'id' field - Firestore auto-generates the document ID
    const { id, ...postData } = post;
    const docRef = await db.collection('instagram-posts').add({
      ...postData,
      postedAt: FieldValue.serverTimestamp(),
    });
    return docRef.id;
  }

  /**
   * Get posts for a tenant
   */
  async getPosts(tenantId: string, limit = 20): Promise<InstagramPost[]> {
    const snapshot = await db
      .collection('instagram-posts')
      .where('tenantId', '==', tenantId)
      .orderBy('postedAt', 'desc')
      .limit(limit)
      .get();

    return snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        ...data,
        id: doc.id, // Ensure document ID takes precedence over any stored 'id' field
      } as InstagramPost;
    });
  }

  /**
   * Update post stats
   */
  async updatePostStats(
    postId: string,
    stats: { likes: number; comments: number; reach?: number; impressions?: number }
  ): Promise<void> {
    await db.collection('instagram-posts').doc(postId).update({
      stats: {
        ...stats,
        lastUpdated: FieldValue.serverTimestamp(),
      },
    });
  }

  /**
   * Mark a post as deleted on Instagram
   */
  async markPostAsDeleted(postId: string): Promise<void> {
    await db.collection('instagram-posts').doc(postId).update({
      deletedOnInstagram: true,
      deletedDetectedAt: FieldValue.serverTimestamp(),
    });
  }

  /**
   * Delete a post record from Firestore
   */
  async deletePost(postId: string): Promise<void> {
    await db.collection('instagram-posts').doc(postId).delete();
  }

  /**
   * Get all posts for deletion check (not limited, for scheduled task)
   * Returns posts that haven't been marked as deleted yet
   */
  async getAllPostsForTenant(tenantId: string): Promise<InstagramPost[]> {
    // Note: We can't use '!= true' because Firestore won't return docs where field doesn't exist
    // So we get all posts and filter in memory
    const snapshot = await db
      .collection('instagram-posts')
      .where('tenantId', '==', tenantId)
      .get();

    return snapshot.docs
      .map((doc) => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
        } as InstagramPost;
      })
      .filter((post) => !post.deletedOnInstagram); // Filter out already-deleted posts in memory
  }

  /**
   * Store OAuth state for CSRF protection
   */
  async storeOAuthState(state: string, tenantId: string, returnUrl?: string, expiresInMinutes = 10): Promise<void> {
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + expiresInMinutes);

    await db.collection('instagram-oauth-states').doc(state).set({
      tenantId,
      returnUrl: returnUrl || null,
      createdAt: FieldValue.serverTimestamp(),
      expiresAt: Timestamp.fromDate(expiresAt),
    });
  }

  /**
   * Verify and consume OAuth state
   */
  async verifyOAuthState(state: string, tenantId: string): Promise<boolean> {
    const doc = await db.collection('instagram-oauth-states').doc(state).get();

    if (!doc.exists) {
      return false;
    }

    const data = doc.data()!;

    // Check if state matches tenant and hasn't expired
    if (data.tenantId !== tenantId) {
      return false;
    }

    const expiresAt = data.expiresAt?.toDate();
    if (expiresAt && expiresAt < new Date()) {
      return false;
    }

    // Delete the state to prevent reuse
    await doc.ref.delete();
    return true;
  }

  /**
   * Get connections with tokens expiring soon (within 7 days)
   */
  async getExpiringConnections(): Promise<InstagramConnection[]> {
    const sevenDaysFromNow = new Date();
    sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);

    const snapshot = await db
      .collection('instagram-connections')
      .where('tokenExpiresAt', '<=', Timestamp.fromDate(sevenDaysFromNow))
      .get();

    return snapshot.docs.map((doc) => doc.data() as InstagramConnection);
  }
}
