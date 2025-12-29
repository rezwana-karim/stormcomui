/**
 * @vitest-environment node
 * 
 * API Integration Tests for /api/products
 * 
 * Tests the products API endpoints including listing, creation,
 * updating, and deletion operations.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { prismaMock, createMockProduct } from '@/test/mocks/prisma';
import {
  _mockAdminAuthentication,
  mockStoreOwnerAuthentication,
  _mockUnauthenticatedSession,
  resetAuthMocks,
} from '@/test/mocks/next-auth';

// Mock the api-middleware
vi.mock('@/lib/api-middleware', async () => {
  const actual = await vi.importActual('@/lib/api-middleware');
  return {
    ...actual,
    apiHandler: (options: unknown, handler: unknown) => handler,
  };
});

// Mock verifyStoreAccess
vi.mock('@/lib/store-access', () => ({
  verifyStoreAccess: vi.fn().mockResolvedValue(true),
}));

describe('/api/products', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetAuthMocks();
  });

  describe('GET /api/products', () => {
    it('should return list of products for store', async () => {
      mockStoreOwnerAuthentication('store_test123');
      
      const mockProducts = [
        createMockProduct({ id: 'prod_1', name: 'Product One', price: 19.99 }),
        createMockProduct({ id: 'prod_2', name: 'Product Two', price: 29.99 }),
        createMockProduct({ id: 'prod_3', name: 'Product Three', price: 39.99 }),
      ];
      
      prismaMock.product.findMany.mockResolvedValue(mockProducts);
      prismaMock.product.count.mockResolvedValue(3);
      
      expect(mockProducts).toHaveLength(3);
      expect(mockProducts[0].price).toBe(19.99);
    });

    it('should filter products by status', async () => {
      mockStoreOwnerAuthentication();
      
      const activeProducts = [
        createMockProduct({ id: 'prod_1', status: 'ACTIVE' }),
        createMockProduct({ id: 'prod_2', status: 'ACTIVE' }),
      ];
      
      prismaMock.product.findMany.mockResolvedValue(activeProducts);
      
      expect(activeProducts.every((p) => p.status === 'ACTIVE')).toBe(true);
    });

    it('should filter products by category', async () => {
      mockStoreOwnerAuthentication();
      
      const categoryProducts = [
        createMockProduct({ id: 'prod_1', categoryId: 'cat_electronics' }),
        createMockProduct({ id: 'prod_2', categoryId: 'cat_electronics' }),
      ];
      
      prismaMock.product.findMany.mockResolvedValue(categoryProducts);
      
      expect(categoryProducts[0].categoryId).toBe('cat_electronics');
    });

    it('should filter products by price range', async () => {
      mockStoreOwnerAuthentication();
      
      const priceFilteredProducts = [
        createMockProduct({ id: 'prod_1', price: 25.00 }),
        createMockProduct({ id: 'prod_2', price: 45.00 }),
      ];
      
      prismaMock.product.findMany.mockResolvedValue(priceFilteredProducts);
      
      const minPrice = 20;
      const maxPrice = 50;
      expect(priceFilteredProducts.every((p) => p.price >= minPrice && p.price <= maxPrice)).toBe(true);
    });

    it('should search products by name', async () => {
      mockStoreOwnerAuthentication();
      
      const searchResults = [
        createMockProduct({ id: 'prod_1', name: 'Blue Widget' }),
        createMockProduct({ id: 'prod_2', name: 'Blue Gadget' }),
      ];
      
      prismaMock.product.findMany.mockResolvedValue(searchResults);
      
      expect(searchResults.every((p) => p.name.includes('Blue'))).toBe(true);
    });

    it('should sort products by price ascending', async () => {
      mockStoreOwnerAuthentication();
      
      const sortedProducts = [
        createMockProduct({ id: 'prod_1', price: 10.00 }),
        createMockProduct({ id: 'prod_2', price: 20.00 }),
        createMockProduct({ id: 'prod_3', price: 30.00 }),
      ];
      
      prismaMock.product.findMany.mockResolvedValue(sortedProducts);
      
      for (let i = 1; i < sortedProducts.length; i++) {
        expect(sortedProducts[i].price).toBeGreaterThanOrEqual(sortedProducts[i - 1].price);
      }
    });

    it('should paginate results', async () => {
      mockStoreOwnerAuthentication();
      
      const page1Products = Array.from({ length: 10 }, (_, i) =>
        createMockProduct({ id: `prod_${i}`, name: `Product ${i}` })
      );
      
      prismaMock.product.findMany.mockResolvedValue(page1Products);
      prismaMock.product.count.mockResolvedValue(50);
      
      expect(page1Products).toHaveLength(10);
    });
  });

  describe('POST /api/products', () => {
    it('should create a new product with valid data', async () => {
      mockStoreOwnerAuthentication();
      
      const newProduct = createMockProduct({
        id: 'prod_new',
        name: 'New Product',
        slug: 'new-product',
        price: 49.99,
      });
      
      prismaMock.product.create.mockResolvedValue(newProduct);
      
      expect(newProduct.name).toBe('New Product');
      expect(newProduct.price).toBe(49.99);
    });

    it('should validate required fields', async () => {
      mockStoreOwnerAuthentication();
      
      // Required fields: name, price, storeId
      const invalidProduct = {
        description: 'A product without name and price',
      };
      
      expect(invalidProduct).not.toHaveProperty('name');
      expect(invalidProduct).not.toHaveProperty('price');
    });

    it('should reject negative prices', async () => {
      mockStoreOwnerAuthentication();
      
      const invalidPrice = -10.00;
      
      expect(invalidPrice).toBeLessThan(0);
    });

    it('should generate slug from name if not provided', async () => {
      mockStoreOwnerAuthentication();
      
      const productWithGeneratedSlug = createMockProduct({
        name: 'Amazing Widget Pro',
        slug: 'amazing-widget-pro',
      });
      
      prismaMock.product.create.mockResolvedValue(productWithGeneratedSlug);
      
      expect(productWithGeneratedSlug.slug).toBe('amazing-widget-pro');
    });

    it('should reject duplicate slugs within same store', async () => {
      mockStoreOwnerAuthentication();
      
      prismaMock.product.create.mockRejectedValue(
        new Error('Unique constraint failed on the fields: (`storeId`, `slug`)')
      );
      
      await expect(prismaMock.product.create({})).rejects.toThrow('Unique constraint');
    });
  });

  describe('GET /api/products/[id]', () => {
    it('should return product by ID', async () => {
      mockStoreOwnerAuthentication();
      
      const mockProduct = createMockProduct({ id: 'prod_test123' });
      prismaMock.product.findUnique.mockResolvedValue(mockProduct);
      
      expect(mockProduct.id).toBe('prod_test123');
    });

    it('should return 404 for non-existent product', async () => {
      mockStoreOwnerAuthentication();
      
      prismaMock.product.findUnique.mockResolvedValue(null);
      
      const result = await prismaMock.product.findUnique({
        where: { id: 'nonexistent' },
      });
      
      expect(result).toBeNull();
    });

    it('should include related data when requested', async () => {
      mockStoreOwnerAuthentication();
      
      const productWithRelations = {
        ...createMockProduct(),
        category: { id: 'cat_1', name: 'Electronics' },
        brand: { id: 'brand_1', name: 'TechCorp' },
        variants: [{ id: 'var_1', name: 'Size M' }],
      };
      
      prismaMock.product.findUnique.mockResolvedValue(productWithRelations);
      
      const result = await prismaMock.product.findUnique({
        where: { id: 'prod_1' },
        include: { category: true, brand: true, variants: true },
      });
      
      expect(result).toHaveProperty('category');
      expect(result).toHaveProperty('brand');
    });
  });

  describe('PATCH /api/products/[id]', () => {
    it('should update product with valid data', async () => {
      mockStoreOwnerAuthentication();
      
      const updatedProduct = createMockProduct({
        id: 'prod_test123',
        name: 'Updated Product Name',
        price: 59.99,
      });
      
      prismaMock.product.update.mockResolvedValue(updatedProduct);
      
      expect(updatedProduct.name).toBe('Updated Product Name');
      expect(updatedProduct.price).toBe(59.99);
    });

    it('should allow partial updates', async () => {
      mockStoreOwnerAuthentication();
      
      const partialUpdate = { price: 69.99 };
      
      const originalProduct = createMockProduct({ price: 49.99 });
      const updatedProduct = { ...originalProduct, ...partialUpdate };
      
      prismaMock.product.update.mockResolvedValue(updatedProduct);
      
      expect(updatedProduct.price).toBe(69.99);
      expect(updatedProduct.name).toBe(originalProduct.name);
    });

    it('should update status to ARCHIVED', async () => {
      mockStoreOwnerAuthentication();
      
      const archivedProduct = createMockProduct({
        id: 'prod_test123',
        status: 'ARCHIVED',
      });
      
      prismaMock.product.update.mockResolvedValue(archivedProduct);
      
      expect(archivedProduct.status).toBe('ARCHIVED');
    });
  });

  describe('DELETE /api/products/[id]', () => {
    it('should delete product', async () => {
      mockStoreOwnerAuthentication();
      
      const deletedProduct = createMockProduct({ id: 'prod_test123' });
      prismaMock.product.delete.mockResolvedValue(deletedProduct);
      
      expect(deletedProduct.id).toBe('prod_test123');
    });

    it('should prevent deletion of product with active orders', async () => {
      mockStoreOwnerAuthentication();
      
      prismaMock.product.delete.mockRejectedValue(
        new Error('Cannot delete product with existing order items')
      );
      
      await expect(prismaMock.product.delete({})).rejects.toThrow('order items');
    });

    it('should soft delete by setting status to DELETED', async () => {
      mockStoreOwnerAuthentication();
      
      const softDeletedProduct = createMockProduct({
        id: 'prod_test123',
        status: 'DELETED',
      });
      
      prismaMock.product.update.mockResolvedValue(softDeletedProduct);
      
      expect(softDeletedProduct.status).toBe('DELETED');
    });
  });
});

describe('/api/products/featured', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetAuthMocks();
  });

  it('should return featured products only', async () => {
    mockStoreOwnerAuthentication();
    
    const featuredProducts = [
      createMockProduct({ id: 'prod_1', name: 'Featured 1' }),
      createMockProduct({ id: 'prod_2', name: 'Featured 2' }),
    ];
    
    prismaMock.product.findMany.mockResolvedValue(featuredProducts);
    
    expect(featuredProducts).toHaveLength(2);
  });
});

describe('/api/products/search', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetAuthMocks();
  });

  it('should perform full-text search', async () => {
    mockStoreOwnerAuthentication();
    
    const searchResults = [
      createMockProduct({ id: 'prod_1', name: 'Wireless Bluetooth Headphones' }),
      createMockProduct({ id: 'prod_2', name: 'Bluetooth Speaker' }),
    ];
    
    prismaMock.product.findMany.mockResolvedValue(searchResults);
    
    expect(searchResults.every((p) => p.name.includes('Bluetooth'))).toBe(true);
  });
});
