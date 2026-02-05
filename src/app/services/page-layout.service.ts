import { Injectable, inject } from '@angular/core';
import {
  Firestore,
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp,
  setDoc
} from '@angular/fire/firestore';
import { Observable, from, map } from 'rxjs';
import {
  PageLayout,
  ContentBlock,
  createNewPageLayout,
  PageExport,
  exportPageLayout,
  importPageLayout,
  validatePageExport
} from '../models/page-layout.model';
import { TenantService } from './tenant.service';
import { TenantUsageService } from './tenant-usage.service';

/**
 * Service for managing page layouts and content blocks
 */
@Injectable({
  providedIn: 'root'
})
export class PageLayoutService {
  private firestore = inject(Firestore);
  private tenantService = inject(TenantService);
  private usageService = inject(TenantUsageService);
  private readonly COLLECTION_NAME = 'page-layouts';

  /**
   * Get published page by slug for current tenant
   * @param slug Page slug (e.g., 'home', 'about')
   */
  getPublishedPageBySlug(slug: string): Observable<PageLayout | null> {
    return from(this.getPublishedPageBySlugAsync(slug));
  }

  private async getPublishedPageBySlugAsync(slug: string): Promise<PageLayout | null> {
    const tenantId = this.tenantService.getCurrentTenantId();
    if (!tenantId) {
      throw new Error('No tenant context available');
    }

    try {
      const q = query(
        collection(this.firestore, this.COLLECTION_NAME),
        where('tenantId', '==', tenantId),
        where('pageSlug', '==', slug),
        where('status', '==', 'published'),
        where('isActive', '==', true)
      );

      const snapshot = await getDocs(q);

      if (snapshot.empty) {
        return null;
      }

      return this.convertToPageLayout(snapshot.docs[0].id, snapshot.docs[0].data());
    } catch (error) {
      console.error('Error getting published page by slug:', error);
      throw error;
    }
  }

  /**
   * Get page layout by ID
   * @param id Page layout ID
   */
  getPageById(id: string): Observable<PageLayout | null> {
    return from(this.getPageByIdAsync(id));
  }

  private async getPageByIdAsync(id: string): Promise<PageLayout | null> {
    try {
      const docRef = doc(this.firestore, this.COLLECTION_NAME, id);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        return null;
      }

      // Verify tenant access
      const tenantId = this.tenantService.getCurrentTenantId();
      if (docSnap.data()['tenantId'] !== tenantId) {
        throw new Error('Unauthorized access to page layout');
      }

      return this.convertToPageLayout(docSnap.id, docSnap.data());
    } catch (error) {
      console.error('Error getting page by ID:', error);
      throw error;
    }
  }

  /**
   * Get all pages for current tenant
   * @param includeInactive Include inactive/archived pages
   */
  getAllPages(includeInactive: boolean = false): Observable<PageLayout[]> {
    return from(this.getAllPagesAsync(includeInactive));
  }

  private async getAllPagesAsync(includeInactive: boolean): Promise<PageLayout[]> {
    const tenantId = this.tenantService.getCurrentTenantId();
    if (!tenantId) {
      throw new Error('No tenant context available');
    }

    try {
      const constraints = [
        where('tenantId', '==', tenantId),
        orderBy('updatedAt', 'desc')
      ];

      if (!includeInactive) {
        constraints.push(where('isActive', '==', true));
      }

      const q = query(collection(this.firestore, this.COLLECTION_NAME), ...constraints);
      const snapshot = await getDocs(q);

      return snapshot.docs.map(doc =>
        this.convertToPageLayout(doc.id, doc.data())
      );
    } catch (error) {
      console.error('Error getting all pages:', error);
      throw error;
    }
  }

  /**
   * Get all published pages for current tenant
   * Used for linking between pages
   */
  getPublishedPages(): Observable<PageLayout[]> {
    return from(this.getPublishedPagesAsync());
  }

  private async getPublishedPagesAsync(): Promise<PageLayout[]> {
    const tenantId = this.tenantService.getCurrentTenantId();
    if (!tenantId) {
      throw new Error('No tenant context available');
    }

    try {
      const q = query(
        collection(this.firestore, this.COLLECTION_NAME),
        where('tenantId', '==', tenantId),
        where('status', '==', 'published'),
        where('isActive', '==', true),
        orderBy('pageTitle', 'asc')
      );

      const snapshot = await getDocs(q);

      return snapshot.docs.map(doc =>
        this.convertToPageLayout(doc.id, doc.data())
      );
    } catch (error) {
      console.error('Error getting published pages:', error);
      throw error;
    }
  }

  /**
   * Get custom pages for current tenant
   */
  getCustomPages(): Observable<PageLayout[]> {
    return from(this.getCustomPagesAsync());
  }

  private async getCustomPagesAsync(): Promise<PageLayout[]> {
    const tenantId = this.tenantService.getCurrentTenantId();
    if (!tenantId) {
      throw new Error('No tenant context available');
    }

    try {
      const q = query(
        collection(this.firestore, this.COLLECTION_NAME),
        where('tenantId', '==', tenantId),
        where('pageType', '==', 'custom'),
        where('isActive', '==', true),
        orderBy('createdAt', 'desc')
      );

      const snapshot = await getDocs(q);

      return snapshot.docs.map(doc =>
        this.convertToPageLayout(doc.id, doc.data())
      );
    } catch (error) {
      console.error('Error getting custom pages:', error);
      throw error;
    }
  }

  /**
   * Create a new page layout
   * @param pageLayout Page layout to create (without ID)
   */
  createPage(pageLayout: Omit<PageLayout, 'id'>): Observable<string> {
    return from(this.createPageAsync(pageLayout));
  }

  private async createPageAsync(pageLayout: Omit<PageLayout, 'id'>): Promise<string> {
    const tenantId = this.tenantService.getCurrentTenantId();
    if (!tenantId) {
      throw new Error('No tenant context available');
    }

    // Verify tenant ID matches
    if (pageLayout.tenantId !== tenantId) {
      throw new Error('Tenant ID mismatch');
    }

    // Check custom page limit for custom pages
    if (pageLayout.pageType === 'custom') {
      const canCreate = await this.canCreateCustomPage();
      if (!canCreate) {
        throw new Error('Custom page limit reached for current subscription tier');
      }
    }

    // Check if slug already exists for this tenant
    const slugExists = await this.checkSlugExists(pageLayout.pageSlug);
    if (slugExists) {
      throw new Error(`Page with slug "${pageLayout.pageSlug}" already exists`);
    }

    try {
      // Use the timestamps from pageLayout (already set with new Date())
      // Don't use serverTimestamp() to avoid permission issues on immediate read
      const docRef = await addDoc(collection(this.firestore, this.COLLECTION_NAME), pageLayout);

      // Update pages count for custom pages only
      if (pageLayout.pageType === 'custom') {
        this.usageService.incrementPages(tenantId).catch(err => {
          console.error('Failed to update pages count:', err);
        });
      }

      return docRef.id;
    } catch (error) {
      console.error('Error creating page:', error);
      throw error;
    }
  }

  /**
   * Save page as draft
   * @param pageLayout Page layout to save
   */
  saveDraft(pageLayout: PageLayout): Observable<void> {
    return from(this.saveDraftAsync(pageLayout));
  }

  private async saveDraftAsync(pageLayout: PageLayout): Promise<void> {
    const tenantId = this.tenantService.getCurrentTenantId();
    if (!tenantId) {
      throw new Error('No tenant context available');
    }

    // Verify tenant access
    if (pageLayout.tenantId !== tenantId) {
      throw new Error('Unauthorized access to page layout');
    }

    try {
      const docRef = doc(this.firestore, this.COLLECTION_NAME, pageLayout.id);

      const data = {
        ...pageLayout,
        status: 'draft',
        // Version only increments on publish, not on draft saves
        updatedAt: serverTimestamp(),
        lastModifiedBy: this.tenantService.currentTenant()?.ownerEmail
      };

      await updateDoc(docRef, data);
    } catch (error) {
      console.error('Error saving draft:', error);
      throw error;
    }
  }

  /**
   * Publish a page layout
   * @param pageLayoutId Page layout ID to publish
   */
  publishPage(pageLayoutId: string): Observable<void> {
    return from(this.publishPageAsync(pageLayoutId));
  }

  private async publishPageAsync(pageLayoutId: string): Promise<void> {
    const tenantId = this.tenantService.getCurrentTenantId();
    if (!tenantId) {
      throw new Error('No tenant context available');
    }

    try {
      const docRef = doc(this.firestore, this.COLLECTION_NAME, pageLayoutId);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        throw new Error('Page layout not found');
      }

      // Verify tenant access
      if (docSnap.data()['tenantId'] !== tenantId) {
        throw new Error('Unauthorized access to page layout');
      }

      const currentVersion = docSnap.data()['version'] || 1;
      const draftBlocks = docSnap.data()['draftBlocks'];
      const currentBlocks = docSnap.data()['blocks'];

      // Increment version on publish
      const newVersion = currentVersion + 1;

      const updateData: any = {
        status: 'published',
        version: newVersion,
        publishedVersion: newVersion,
        publishedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        hasDraftChanges: false
      };

      // If there are draft changes, publish them
      if (draftBlocks && draftBlocks.length > 0) {
        updateData.blocks = draftBlocks;
        updateData.draftBlocks = []; // Clear draft blocks after publishing
      } else if (!currentBlocks || currentBlocks.length === 0) {
        // If no blocks exist (new page), ensure blocks is initialized
        updateData.blocks = [];
      }

      await updateDoc(docRef, updateData);
    } catch (error) {
      console.error('Error publishing page:', error);
      throw error;
    }
  }

  /**
   * Revert draft changes to published version
   * Discards draftBlocks and returns to the published blocks
   * @param pageLayoutId Page layout ID to revert
   */
  revertToPublished(pageLayoutId: string): Observable<ContentBlock[]> {
    return from(this.revertToPublishedAsync(pageLayoutId));
  }

  private async revertToPublishedAsync(pageLayoutId: string): Promise<ContentBlock[]> {
    const tenantId = this.tenantService.getCurrentTenantId();
    if (!tenantId) {
      throw new Error('No tenant context available');
    }

    try {
      const docRef = doc(this.firestore, this.COLLECTION_NAME, pageLayoutId);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        throw new Error('Page layout not found');
      }

      // Verify tenant access
      if (docSnap.data()['tenantId'] !== tenantId) {
        throw new Error('Unauthorized access to page layout');
      }

      const currentStatus = docSnap.data()['status'];
      if (currentStatus !== 'published') {
        throw new Error('Can only revert published pages with draft changes');
      }

      const publishedBlocks = docSnap.data()['blocks'] || [];

      // Clear draft blocks and reset hasDraftChanges flag
      await updateDoc(docRef, {
        draftBlocks: [],
        hasDraftChanges: false,
        updatedAt: serverTimestamp()
      });

      return publishedBlocks;
    } catch (error) {
      console.error('Error reverting to published:', error);
      throw error;
    }
  }

  /**
   * Update page blocks (saves to draft)
   * For published pages, saves to draftBlocks without affecting the live published version
   * For draft pages, saves to blocks directly
   * @param pageLayoutId Page layout ID
   * @param blocks Updated blocks array
   */
  updateBlocks(pageLayoutId: string, blocks: ContentBlock[]): Observable<void> {
    return from(this.updateBlocksAsync(pageLayoutId, blocks));
  }

  private async updateBlocksAsync(pageLayoutId: string, blocks: ContentBlock[]): Promise<void> {
    const tenantId = this.tenantService.getCurrentTenantId();
    if (!tenantId) {
      throw new Error('No tenant context available');
    }

    try {
      const docRef = doc(this.firestore, this.COLLECTION_NAME, pageLayoutId);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        throw new Error('Page layout not found');
      }

      // Verify tenant access
      if (docSnap.data()['tenantId'] !== tenantId) {
        throw new Error('Unauthorized access to page layout');
      }

      const currentStatus = docSnap.data()['status'];

      if (currentStatus === 'published') {
        // For published pages, save to draftBlocks to keep published version live
        await updateDoc(docRef, {
          draftBlocks: blocks,
          hasDraftChanges: true,
          updatedAt: serverTimestamp()
        });
      } else {
        // For draft pages, update blocks directly
        await updateDoc(docRef, {
          blocks: blocks,
          updatedAt: serverTimestamp()
        });
      }
    } catch (error) {
      console.error('Error updating blocks:', error);
      throw error;
    }
  }

  /**
   * Update page metadata (title, slug, SEO, theme, customCSS)
   * @param pageLayoutId Page layout ID
   * @param updates Partial page layout updates
   */
  updatePageMetadata(pageLayoutId: string, updates: Partial<Pick<PageLayout, 'pageTitle' | 'pageSlug' | 'seo' | 'theme' | 'customCSS'>>): Observable<void> {
    return from(this.updatePageMetadataAsync(pageLayoutId, updates));
  }

  private async updatePageMetadataAsync(pageLayoutId: string, updates: Partial<Pick<PageLayout, 'pageTitle' | 'pageSlug' | 'seo' | 'theme' | 'customCSS'>>): Promise<void> {
    const tenantId = this.tenantService.getCurrentTenantId();
    if (!tenantId) {
      throw new Error('No tenant context available');
    }

    try {
      const docRef = doc(this.firestore, this.COLLECTION_NAME, pageLayoutId);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        throw new Error('Page layout not found');
      }

      // Verify tenant access
      if (docSnap.data()['tenantId'] !== tenantId) {
        throw new Error('Unauthorized access to page layout');
      }

      await updateDoc(docRef, {
        ...updates,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      console.error('Error updating page metadata:', error);
      throw error;
    }
  }

  /**
   * Update page layout mode (linear or grid)
   * @param pageLayoutId Page layout ID
   * @param layoutMode New layout mode
   */
  updateLayoutMode(pageLayoutId: string, layoutMode: 'linear' | 'grid'): Observable<void> {
    return from(this.updateLayoutModeAsync(pageLayoutId, layoutMode));
  }

  private async updateLayoutModeAsync(pageLayoutId: string, layoutMode: 'linear' | 'grid'): Promise<void> {
    const tenantId = this.tenantService.getCurrentTenantId();
    if (!tenantId) {
      throw new Error('No tenant context available');
    }

    try {
      const docRef = doc(this.firestore, this.COLLECTION_NAME, pageLayoutId);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        throw new Error('Page layout not found');
      }

      // Verify tenant access
      if (docSnap.data()['tenantId'] !== tenantId) {
        throw new Error('Unauthorized access to page layout');
      }

      await updateDoc(docRef, {
        layoutMode: layoutMode,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      console.error('Error updating layout mode:', error);
      throw error;
    }
  }

  /**
   * Delete a page layout (soft delete by marking as inactive)
   * @param pageLayoutId Page layout ID to delete
   */
  deletePage(pageLayoutId: string): Observable<void> {
    return from(this.deletePageAsync(pageLayoutId));
  }

  private async deletePageAsync(pageLayoutId: string): Promise<void> {
    const tenantId = this.tenantService.getCurrentTenantId();
    if (!tenantId) {
      throw new Error('No tenant context available');
    }

    try {
      const docRef = doc(this.firestore, this.COLLECTION_NAME, pageLayoutId);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        throw new Error('Page layout not found');
      }

      // Verify tenant access
      if (docSnap.data()['tenantId'] !== tenantId) {
        throw new Error('Unauthorized access to page layout');
      }

      // Don't allow deleting core pages
      if (docSnap.data()['pageType'] === 'core') {
        throw new Error('Cannot delete core pages');
      }

      const isCustomPage = docSnap.data()['pageType'] === 'custom';

      await updateDoc(docRef, {
        isActive: false,
        updatedAt: serverTimestamp()
      });

      // Update pages count for custom pages only
      if (isCustomPage) {
        this.usageService.decrementPages(tenantId).catch(err => {
          console.error('Failed to update pages count:', err);
        });
      }
    } catch (error) {
      console.error('Error deleting page:', error);
      throw error;
    }
  }

  /**
   * Check if tenant can create more custom pages
   */
  private async canCreateCustomPage(): Promise<boolean> {
    const tenant = this.tenantService.currentTenant();
    if (!tenant) {
      return false;
    }

    const customPages = await this.getCustomPagesAsync();
    const limit = this.getCustomPageLimit(tenant.subscriptionTier);

    return customPages.length < limit;
  }

  /**
   * Get custom page limit based on subscription tier
   */
  private getCustomPageLimit(tier: string): number {
    const limits: Record<string, number> = {
      basic: 3,
      premium: 10,
      enterprise: 50
    };
    return limits[tier] || 3;
  }

  /**
   * Check if a slug already exists for current tenant
   */
  private async checkSlugExists(slug: string): Promise<boolean> {
    const tenantId = this.tenantService.getCurrentTenantId();
    if (!tenantId) {
      return false;
    }

    try {
      const q = query(
        collection(this.firestore, this.COLLECTION_NAME),
        where('tenantId', '==', tenantId),
        where('pageSlug', '==', slug),
        where('isActive', '==', true)
      );

      const snapshot = await getDocs(q);
      return !snapshot.empty;
    } catch (error) {
      console.error('Error checking slug exists:', error);
      return false;
    }
  }

  /**
   * Get a page by its slug for the current tenant
   */
  private async getPageBySlugAsync(slug: string): Promise<PageLayout | null> {
    const tenantId = this.tenantService.getCurrentTenantId();
    if (!tenantId) {
      return null;
    }

    try {
      const q = query(
        collection(this.firestore, this.COLLECTION_NAME),
        where('tenantId', '==', tenantId),
        where('pageSlug', '==', slug),
        where('isActive', '==', true)
      );

      const snapshot = await getDocs(q);
      if (snapshot.empty) {
        return null;
      }

      const docData = snapshot.docs[0];
      return { id: docData.id, ...docData.data() } as PageLayout;
    } catch (error) {
      console.error('Error getting page by slug:', error);
      return null;
    }
  }

  /**
   * Get all unique pricing card packages from all pages
   * Used for promotion targeting
   */
  getAllPricingPackages(): Observable<Array<{id: string, name: string}>> {
    return from(this.getAllPricingPackagesAsync());
  }

  private async getAllPricingPackagesAsync(): Promise<Array<{id: string, name: string}>> {
    try {
      const pages = await this.getAllPagesAsync(true);
      console.log('Found pages:', pages.length);

      const packages = new Map<string, string>();
      let pricingCardsFound = 0;
      let pricingCardsWithoutId = 0;

      // Extract all pricing card blocks from all pages
      pages.forEach(page => {
        const pricingCards = page.blocks.filter(block => block.type === 'pricing-card');
        pricingCardsFound += pricingCards.length;

        pricingCards.forEach(block => {
          const config = block.config as any;
          console.log('Pricing card config:', config);

          if (config.packageId && config.packageName) {
            packages.set(config.packageId, config.packageName);
          } else {
            pricingCardsWithoutId++;
            console.warn('Pricing card found without packageId:', config.packageName);
          }
        });
      });

      console.log(`Found ${pricingCardsFound} pricing cards, ${pricingCardsWithoutId} without packageId`);
      console.log('Unique packages:', Array.from(packages.entries()));

      // Convert map to array (UUIDs don't need sorting)
      return Array.from(packages.entries())
        .map(([id, name]) => ({ id, name }));
    } catch (error) {
      console.error('Error getting pricing packages:', error);
      return [];
    }
  }

  /**
   * Convert Firestore document to PageLayout interface
   */
  private convertToPageLayout(id: string, data: any): PageLayout {
    return {
      id,
      tenantId: data.tenantId,
      pageType: data.pageType,
      pageSlug: data.pageSlug,
      pageTitle: data.pageTitle,
      blocks: data.blocks || [],
      draftBlocks: data.draftBlocks,
      layoutMode: data.layoutMode || 'linear',
      status: data.status,
      isActive: data.isActive !== undefined ? data.isActive : true,
      version: data.version || 1,
      publishedVersion: data.publishedVersion,
      hasDraftChanges: data.hasDraftChanges,
      seo: data.seo,
      theme: data.theme,
      customCSS: data.customCSS,
      rowStyling: data.rowStyling,
      createdAt: data.createdAt instanceof Timestamp
        ? data.createdAt.toDate()
        : data.createdAt,
      updatedAt: data.updatedAt instanceof Timestamp
        ? data.updatedAt.toDate()
        : data.updatedAt,
      publishedAt: data.publishedAt instanceof Timestamp
        ? data.publishedAt.toDate()
        : data.publishedAt,
      createdBy: data.createdBy,
      lastModifiedBy: data.lastModifiedBy
    };
  }

  /**
   * Create default core pages for a new tenant
   * Called when a tenant is created to set up the 4 core pages: Home, About, Packages, Contact
   */
  async createDefaultCorePages(tenantId: string): Promise<void> {
    console.log('Creating default core pages for tenant:', tenantId);

    const generateId = () => crypto.randomUUID();
    const blockTimestamp = new Date();

    const corePages = [
      // Home Page
      {
        tenantId,
        pageType: 'core' as const,
        pageSlug: 'home',
        pageTitle: 'Home',
        status: 'published' as const,
        isActive: true,
        version: 1,
        publishedVersion: 1,
        layoutMode: 'grid' as const,
        seo: {
          title: 'Home - Professional Photography',
          description: 'Professional photography that tells your unique story',
          keywords: ['photography', 'professional photographer', 'portraits']
        },
        blocks: [
          {
            id: generateId(),
            type: 'hero' as const,
            order: 0,
            gridRow: 0,
            gridColumn: 0,
            columnSpan: 3 as const,
            isVisible: true,
            createdAt: blockTimestamp,
            updatedAt: blockTimestamp,
            config: {
              type: 'hero' as const,
              title: 'Capturing Life\'s Most Beautiful Moments',
              subtitle: 'Professional photography that tells your unique story',
              textAlignment: 'center' as const,
              height: 'large' as const,
              buttons: []
            }
          }
        ]
      },
      // About Page
      {
        tenantId,
        pageType: 'core' as const,
        pageSlug: 'about',
        pageTitle: 'About Us',
        status: 'published' as const,
        isActive: true,
        version: 1,
        publishedVersion: 1,
        layoutMode: 'grid' as const,
        seo: {
          title: 'About Us',
          description: 'Learn about our passion for photography',
          keywords: ['about', 'photographer']
        },
        blocks: [
          {
            id: generateId(),
            type: 'hero' as const,
            order: 0,
            gridRow: 0,
            gridColumn: 0,
            columnSpan: 3 as const,
            isVisible: true,
            createdAt: blockTimestamp,
            updatedAt: blockTimestamp,
            config: {
              type: 'hero' as const,
              title: 'About Us',
              subtitle: 'Passionate about capturing your story',
              textAlignment: 'center' as const,
              height: 'medium' as const,
              buttons: []
            }
          }
        ]
      },
      // Packages Page
      {
        tenantId,
        pageType: 'core' as const,
        pageSlug: 'packages',
        pageTitle: 'Packages & Pricing',
        status: 'published' as const,
        isActive: true,
        version: 1,
        publishedVersion: 1,
        layoutMode: 'grid' as const,
        seo: {
          title: 'Packages & Pricing',
          description: 'Explore our photography packages',
          keywords: ['packages', 'pricing']
        },
        blocks: [
          {
            id: generateId(),
            type: 'hero' as const,
            order: 0,
            gridRow: 0,
            gridColumn: 0,
            columnSpan: 3 as const,
            isVisible: true,
            createdAt: blockTimestamp,
            updatedAt: blockTimestamp,
            config: {
              type: 'hero' as const,
              title: 'Packages & Pricing',
              subtitle: 'Professional photography packages tailored to your needs',
              textAlignment: 'center' as const,
              height: 'medium' as const,
              buttons: []
            }
          }
        ]
      },
      // Contact Page
      {
        tenantId,
        pageType: 'core' as const,
        pageSlug: 'contact',
        pageTitle: 'Contact Us',
        status: 'published' as const,
        isActive: true,
        version: 1,
        publishedVersion: 1,
        layoutMode: 'grid' as const,
        seo: {
          title: 'Contact Us',
          description: 'Get in touch with us',
          keywords: ['contact']
        },
        blocks: [
          {
            id: generateId(),
            type: 'hero' as const,
            order: 0,
            gridRow: 0,
            gridColumn: 0,
            columnSpan: 3 as const,
            isVisible: true,
            createdAt: blockTimestamp,
            updatedAt: blockTimestamp,
            config: {
              type: 'hero' as const,
              title: 'Get In Touch',
              subtitle: 'We\'d love to hear from you',
              textAlignment: 'center' as const,
              height: 'small' as const,
              buttons: []
            }
          }
        ]
      }
    ];

    try {
      for (const pageData of corePages) {
        // Check if page already exists
        const q = query(
          collection(this.firestore, this.COLLECTION_NAME),
          where('tenantId', '==', tenantId),
          where('pageSlug', '==', pageData.pageSlug)
        );

        const snapshot = await getDocs(q);

        if (snapshot.empty) {
          // Create the page
          await addDoc(collection(this.firestore, this.COLLECTION_NAME), {
            ...pageData,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
            publishedAt: serverTimestamp()
          });
          console.log(`Created core page: ${pageData.pageTitle}`);
        } else {
          console.log(`Core page already exists: ${pageData.pageTitle}`);
        }
      }

      console.log('Default core pages created successfully');
    } catch (error) {
      console.error('Error creating default core pages:', error);
      throw error;
    }
  }

  /**
   * Export a page to a portable JSON format
   * @param pageId Page ID to export
   * @returns Observable with the exported page data
   */
  exportPage(pageId: string): Observable<PageExport> {
    return from(this.exportPageAsync(pageId));
  }

  private async exportPageAsync(pageId: string): Promise<PageExport> {
    const page = await this.getPageByIdAsync(pageId);
    if (!page) {
      throw new Error('Page not found');
    }
    return exportPageLayout(page);
  }

  /**
   * Import a page from exported JSON data
   * @param exportData The exported page data
   * @param options Import options (new slug, title, etc.)
   * @returns Observable with the new page ID
   */
  importPage(
    exportData: PageExport,
    options?: {
      newSlug?: string;
      newTitle?: string;
      asCustomPage?: boolean;
    }
  ): Observable<string> {
    return from(this.importPageAsync(exportData, options));
  }

  private async importPageAsync(
    exportData: PageExport,
    options?: {
      newSlug?: string;
      newTitle?: string;
      asCustomPage?: boolean;
    }
  ): Promise<string> {
    const tenantId = this.tenantService.getCurrentTenantId();
    if (!tenantId) {
      throw new Error('No tenant context available');
    }

    // Validate the export data
    if (!validatePageExport(exportData)) {
      throw new Error('Invalid page export format');
    }

    // Determine the page type and slug
    const pageType = options?.asCustomPage ? 'custom' : exportData.page.pageType;
    const slug = options?.newSlug || exportData.page.pageSlug;

    // Core page slugs that should be updated rather than duplicated
    const corePageSlugs = ['home', 'about', 'packages', 'contact'];

    // Check if this is a core page that already exists
    if (pageType === 'core' && corePageSlugs.includes(slug)) {
      const existingPage = await this.getPageBySlugAsync(slug);
      if (existingPage) {
        // Update the existing core page instead of creating a duplicate
        const pageLayout = importPageLayout(exportData, tenantId, {
          newSlug: slug,
          newTitle: options?.newTitle,
          asCustomPage: false
        });

        const cleanedLayout = this.removeUndefinedValues(pageLayout);

        // Update the existing page, preserving its ID and some metadata
        const updateData = {
          ...cleanedLayout,
          updatedAt: new Date(),
          version: (existingPage.version || 0) + 1
        };

        await updateDoc(doc(this.firestore, this.COLLECTION_NAME, existingPage.id), updateData);
        return existingPage.id;
      }
    }

    // For custom pages, check limit
    if (pageType === 'custom') {
      const canCreate = await this.canCreateCustomPage();
      if (!canCreate) {
        throw new Error('Custom page limit reached for current subscription tier');
      }
    }

    // For custom pages, make slug unique if needed
    let finalSlug = slug;
    if (pageType === 'custom') {
      let slugExists = await this.checkSlugExists(finalSlug);
      let counter = 1;
      while (slugExists) {
        finalSlug = `${slug}-${counter}`;
        slugExists = await this.checkSlugExists(finalSlug);
        counter++;
      }
    }

    // Create the page layout from the export
    const pageLayout = importPageLayout(exportData, tenantId, {
      newSlug: finalSlug,
      newTitle: options?.newTitle,
      asCustomPage: options?.asCustomPage
    });

    // Create the page - clean undefined values before saving
    try {
      const cleanedLayout = this.removeUndefinedValues(pageLayout);
      const docRef = await addDoc(collection(this.firestore, this.COLLECTION_NAME), cleanedLayout);
      return docRef.id;
    } catch (error) {
      console.error('Error importing page:', error);
      throw error;
    }
  }

  /**
   * Recursively remove undefined values from an object
   * Firestore doesn't accept undefined values
   */
  private removeUndefinedValues<T>(obj: T): T {
    if (obj === null || obj === undefined) {
      return obj;
    }

    if (Array.isArray(obj)) {
      return obj.map(item => this.removeUndefinedValues(item)) as T;
    }

    if (typeof obj === 'object' && !(obj instanceof Date)) {
      const cleaned: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(obj)) {
        if (value !== undefined) {
          cleaned[key] = this.removeUndefinedValues(value);
        }
      }
      return cleaned as T;
    }

    return obj;
  }

  /**
   * Download page export as a JSON file
   * @param pageId Page ID to export
   */
  async downloadPageExport(pageId: string): Promise<void> {
    const exportData = await this.exportPageAsync(pageId);

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `page-${exportData.page.pageSlug}-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  /**
   * Validate an imported file
   * @param file The file to validate
   * @returns The parsed export data if valid, throws if invalid
   */
  async parseImportFile(file: File): Promise<PageExport> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = (e) => {
        try {
          const content = e.target?.result as string;
          const data = JSON.parse(content);

          if (!validatePageExport(data)) {
            reject(new Error('Invalid page export format. Please select a valid page export file.'));
            return;
          }

          resolve(data);
        } catch (err) {
          reject(new Error('Failed to parse file. Please ensure it is a valid JSON file.'));
        }
      };

      reader.onerror = () => {
        reject(new Error('Failed to read file.'));
      };

      reader.readAsText(file);
    });
  }
}
