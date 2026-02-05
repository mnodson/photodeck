import { Injectable, inject, signal, computed } from '@angular/core';
import { Firestore, doc, updateDoc, serverTimestamp } from '@angular/fire/firestore';
import { TenantService } from './tenant.service';
import { GalleryCategory, DEFAULT_GALLERY_CATEGORIES } from '../models/gallery.model';

/**
 * Service for managing gallery categories per tenant
 * Categories are stored on the tenant document for simplicity
 */
@Injectable({
  providedIn: 'root'
})
export class GalleryCategoryService {
  private firestore = inject(Firestore);
  private tenantService = inject(TenantService);

  // State signals
  categories = signal<GalleryCategory[]>([]);
  loading = signal(false);
  error = signal<string | null>(null);

  // Computed signals
  activeCategories = computed(() =>
    this.categories()
      .filter(c => c.isActive)
      .sort((a, b) => a.order - b.order)
  );

  /**
   * Load categories from current tenant
   * Seeds defaults if tenant has no categories yet
   */
  async loadCategories(): Promise<GalleryCategory[]> {
    const tenant = this.tenantService.currentTenant();
    if (!tenant) {
      this.error.set('No tenant context');
      return [];
    }

    // Don't attempt Firestore operations on the synthetic platform tenant
    if (tenant.isPlatformTenant) {
      return [];
    }

    this.loading.set(true);
    this.error.set(null);

    try {
      let categories = tenant.galleryCategories;

      // Lazy init: seed defaults if no categories exist
      if (!categories || categories.length === 0) {
        await this.seedDefaultCategories(tenant.id);
        // Refresh tenant to get new categories
        await this.tenantService.refreshTenant();
        categories = this.tenantService.currentTenant()?.galleryCategories || [];
      }

      this.categories.set(categories);
      return categories;
    } catch (err) {
      console.error('Error loading categories:', err);
      this.error.set('Failed to load categories');
      return [];
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * Add a new category
   */
  async addCategory(name: string): Promise<GalleryCategory | null> {
    const tenant = this.tenantService.currentTenant();
    if (!tenant || tenant.isPlatformTenant) {
      this.error.set('No tenant context');
      return null;
    }

    const trimmedName = name.trim();
    if (!trimmedName) {
      this.error.set('Category name is required');
      return null;
    }

    // Check for duplicates
    const existingCategories = this.categories();
    const duplicate = existingCategories.find(
      c => c.name.toLowerCase() === trimmedName.toLowerCase()
    );
    if (duplicate) {
      this.error.set('A category with this name already exists');
      return null;
    }

    this.loading.set(true);
    this.error.set(null);

    try {
      const newCategory: GalleryCategory = {
        id: this.generateCategoryId(trimmedName),
        name: trimmedName,
        order: existingCategories.length,
        isDefault: false,
        isActive: true,
      };

      const updatedCategories = [...existingCategories, newCategory];
      await this.updateTenantCategories(tenant.id, updatedCategories);
      this.categories.set(updatedCategories);

      return newCategory;
    } catch (err) {
      console.error('Error adding category:', err);
      this.error.set('Failed to add category');
      return null;
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * Update an existing category
   */
  async updateCategory(id: string, updates: Partial<GalleryCategory>): Promise<boolean> {
    const tenant = this.tenantService.currentTenant();
    if (!tenant || tenant.isPlatformTenant) {
      this.error.set('No tenant context');
      return false;
    }

    this.loading.set(true);
    this.error.set(null);

    try {
      const existingCategories = this.categories();
      const index = existingCategories.findIndex(c => c.id === id);

      if (index === -1) {
        this.error.set('Category not found');
        return false;
      }

      // Check for name duplicates if name is being changed
      if (updates.name) {
        const trimmedName = updates.name.trim();
        const duplicate = existingCategories.find(
          c => c.id !== id && c.name.toLowerCase() === trimmedName.toLowerCase()
        );
        if (duplicate) {
          this.error.set('A category with this name already exists');
          return false;
        }
        updates.name = trimmedName;
      }

      const updatedCategories = [...existingCategories];
      updatedCategories[index] = { ...updatedCategories[index], ...updates };

      await this.updateTenantCategories(tenant.id, updatedCategories);
      this.categories.set(updatedCategories);

      return true;
    } catch (err) {
      console.error('Error updating category:', err);
      this.error.set('Failed to update category');
      return false;
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * Delete a category (only non-default categories can be deleted)
   */
  async deleteCategory(id: string): Promise<boolean> {
    const tenant = this.tenantService.currentTenant();
    if (!tenant || tenant.isPlatformTenant) {
      this.error.set('No tenant context');
      return false;
    }

    const existingCategories = this.categories();
    const category = existingCategories.find(c => c.id === id);

    if (!category) {
      this.error.set('Category not found');
      return false;
    }

    if (category.isDefault) {
      this.error.set('Default categories cannot be deleted. You can disable them instead.');
      return false;
    }

    this.loading.set(true);
    this.error.set(null);

    try {
      const updatedCategories = existingCategories.filter(c => c.id !== id);

      // Reorder remaining categories
      const reorderedCategories = updatedCategories.map((c, index) => ({
        ...c,
        order: index,
      }));

      await this.updateTenantCategories(tenant.id, reorderedCategories);
      this.categories.set(reorderedCategories);

      return true;
    } catch (err) {
      console.error('Error deleting category:', err);
      this.error.set('Failed to delete category');
      return false;
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * Toggle category active state
   */
  async toggleCategoryActive(id: string): Promise<boolean> {
    const category = this.categories().find(c => c.id === id);
    if (!category) {
      this.error.set('Category not found');
      return false;
    }

    return this.updateCategory(id, { isActive: !category.isActive });
  }

  /**
   * Reorder categories
   */
  async reorderCategories(orderedIds: string[]): Promise<boolean> {
    const tenant = this.tenantService.currentTenant();
    if (!tenant || tenant.isPlatformTenant) {
      this.error.set('No tenant context');
      return false;
    }

    this.loading.set(true);
    this.error.set(null);

    try {
      const existingCategories = this.categories();
      const reorderedCategories = orderedIds.map((id, index) => {
        const category = existingCategories.find(c => c.id === id);
        if (!category) {
          throw new Error(`Category ${id} not found`);
        }
        return { ...category, order: index };
      });

      await this.updateTenantCategories(tenant.id, reorderedCategories);
      this.categories.set(reorderedCategories);

      return true;
    } catch (err) {
      console.error('Error reordering categories:', err);
      this.error.set('Failed to reorder categories');
      return false;
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * Get category by ID
   */
  getCategoryById(id: string): GalleryCategory | undefined {
    return this.categories().find(c => c.id === id);
  }

  /**
   * Get category name by ID (useful for display)
   */
  getCategoryName(id: string): string {
    const category = this.getCategoryById(id);
    return category?.name || id;
  }

  /**
   * Seed default categories for a tenant
   */
  private async seedDefaultCategories(tenantId: string): Promise<void> {
    const defaultCategories: GalleryCategory[] = DEFAULT_GALLERY_CATEGORIES.map(
      (cat, index) => ({
        ...cat,
        order: index,
      })
    );

    await this.updateTenantCategories(tenantId, defaultCategories);
  }

  /**
   * Generate a URL-safe category ID from name
   */
  private generateCategoryId(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  /**
   * Update tenant document with new categories
   */
  private async updateTenantCategories(
    tenantId: string,
    categories: GalleryCategory[]
  ): Promise<void> {
    const tenantRef = doc(this.firestore, 'tenants', tenantId);
    await updateDoc(tenantRef, {
      galleryCategories: categories,
      updatedAt: serverTimestamp(),
    });
  }

  /**
   * Clear error state
   */
  clearError(): void {
    this.error.set(null);
  }
}
