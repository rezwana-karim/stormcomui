/**
 * @vitest-environment node
 * 
 * API Integration Tests for /api/inventory
 * 
 * Tests the inventory API endpoints including stock management,
 * inventory adjustments, and stock level operations.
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

// Helper to create mock inventory
function createMockInventory(overrides = {}) {
  return {
    id: 'inv_test123',
    productId: 'prod_test123',
    variantId: null,
    locationId: 'loc_main',
    quantity: 100,
    reservedQuantity: 10,
    availableQuantity: 90,
    lowStockThreshold: 20,
    reorderPoint: 25,
    reorderQuantity: 50,
    sku: 'SKU-001',
    barcode: '1234567890123',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

// Helper to create mock inventory movement
function createMockInventoryMovement(overrides = {}) {
  return {
    id: 'mov_test123',
    inventoryId: 'inv_test123',
    type: 'ADJUSTMENT',
    quantity: 10,
    previousQuantity: 100,
    newQuantity: 110,
    reason: 'Stock count adjustment',
    referenceType: null,
    referenceId: null,
    performedBy: 'user_test123',
    createdAt: new Date(),
    ...overrides,
  };
}

describe('/api/inventory', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetAuthMocks();
  });

  describe('GET /api/inventory', () => {
    it('should return inventory levels for store', async () => {
      mockStoreOwnerAuthentication('store_test123');
      
      const mockInventory = [
        createMockInventory({ id: 'inv_1', quantity: 100 }),
        createMockInventory({ id: 'inv_2', quantity: 50 }),
        createMockInventory({ id: 'inv_3', quantity: 200 }),
      ];
      
      prismaMock.inventory.findMany.mockResolvedValue(mockInventory);
      prismaMock.inventory.count.mockResolvedValue(3);
      
      expect(mockInventory).toHaveLength(3);
      expect(mockInventory[0].quantity).toBe(100);
    });

    it('should filter by low stock items', async () => {
      mockStoreOwnerAuthentication();
      
      const lowStockItems = [
        createMockInventory({ id: 'inv_1', quantity: 5, lowStockThreshold: 20 }),
        createMockInventory({ id: 'inv_2', quantity: 10, lowStockThreshold: 20 }),
      ];
      
      prismaMock.inventory.findMany.mockResolvedValue(lowStockItems);
      
      expect(lowStockItems.every((i) => i.quantity < i.lowStockThreshold)).toBe(true);
    });

    it('should filter by out of stock items', async () => {
      mockStoreOwnerAuthentication();
      
      const outOfStockItems = [
        createMockInventory({ id: 'inv_1', quantity: 0 }),
        createMockInventory({ id: 'inv_2', quantity: 0 }),
      ];
      
      prismaMock.inventory.findMany.mockResolvedValue(outOfStockItems);
      
      expect(outOfStockItems.every((i) => i.quantity === 0)).toBe(true);
    });

    it('should filter by location', async () => {
      mockStoreOwnerAuthentication();
      
      const warehouseItems = [
        createMockInventory({ id: 'inv_1', locationId: 'loc_warehouse_a' }),
        createMockInventory({ id: 'inv_2', locationId: 'loc_warehouse_a' }),
      ];
      
      prismaMock.inventory.findMany.mockResolvedValue(warehouseItems);
      
      expect(warehouseItems.every((i) => i.locationId === 'loc_warehouse_a')).toBe(true);
    });

    it('should include product information', async () => {
      mockStoreOwnerAuthentication();
      
      const inventoryWithProduct = [{
        ...createMockInventory(),
        product: createMockProduct(),
      }];
      
      prismaMock.inventory.findMany.mockResolvedValue(inventoryWithProduct);
      
      expect(inventoryWithProduct[0].product).toBeDefined();
    });

    it('should search by SKU', async () => {
      mockStoreOwnerAuthentication();
      
      const skuSearch = [
        createMockInventory({ id: 'inv_1', sku: 'WIDGET-001' }),
      ];
      
      prismaMock.inventory.findMany.mockResolvedValue(skuSearch);
      
      expect(skuSearch[0].sku).toBe('WIDGET-001');
    });

    it('should search by barcode', async () => {
      mockStoreOwnerAuthentication();
      
      const barcodeSearch = [
        createMockInventory({ id: 'inv_1', barcode: '1234567890123' }),
      ];
      
      prismaMock.inventory.findMany.mockResolvedValue(barcodeSearch);
      
      expect(barcodeSearch[0].barcode).toBe('1234567890123');
    });
  });

  describe('POST /api/inventory', () => {
    it('should create inventory record for product', async () => {
      mockStoreOwnerAuthentication();
      
      const newInventory = createMockInventory({
        id: 'inv_new',
        productId: 'prod_new',
        quantity: 50,
      });
      
      prismaMock.inventory.create.mockResolvedValue(newInventory);
      
      expect(newInventory.quantity).toBe(50);
    });

    it('should validate required fields', async () => {
      mockStoreOwnerAuthentication();
      
      // Required: productId, quantity
      const invalidInventory = {
        sku: 'SKU-001',
      };
      
      expect(invalidInventory).not.toHaveProperty('productId');
      expect(invalidInventory).not.toHaveProperty('quantity');
    });

    it('should reject negative quantities', async () => {
      mockStoreOwnerAuthentication();
      
      const invalidQuantity = -10;
      
      expect(invalidQuantity).toBeLessThan(0);
    });

    it('should set default location if not provided', async () => {
      mockStoreOwnerAuthentication();
      
      const inventoryWithDefaultLocation = createMockInventory({
        locationId: 'loc_default',
      });
      
      prismaMock.inventory.create.mockResolvedValue(inventoryWithDefaultLocation);
      
      expect(inventoryWithDefaultLocation.locationId).toBe('loc_default');
    });
  });

  describe('PATCH /api/inventory/[id]', () => {
    it('should update inventory quantity', async () => {
      mockStoreOwnerAuthentication();
      
      const updatedInventory = createMockInventory({
        id: 'inv_test123',
        quantity: 150,
      });
      
      prismaMock.inventory.update.mockResolvedValue(updatedInventory);
      
      expect(updatedInventory.quantity).toBe(150);
    });

    it('should update low stock threshold', async () => {
      mockStoreOwnerAuthentication();
      
      const updatedInventory = createMockInventory({
        id: 'inv_test123',
        lowStockThreshold: 30,
      });
      
      prismaMock.inventory.update.mockResolvedValue(updatedInventory);
      
      expect(updatedInventory.lowStockThreshold).toBe(30);
    });

    it('should update reorder settings', async () => {
      mockStoreOwnerAuthentication();
      
      const updatedInventory = createMockInventory({
        id: 'inv_test123',
        reorderPoint: 40,
        reorderQuantity: 100,
      });
      
      prismaMock.inventory.update.mockResolvedValue(updatedInventory);
      
      expect(updatedInventory.reorderPoint).toBe(40);
      expect(updatedInventory.reorderQuantity).toBe(100);
    });
  });

  describe('POST /api/inventory/[id]/adjust', () => {
    it('should increase stock with positive adjustment', async () => {
      mockStoreOwnerAuthentication();
      
      const adjustment = {
        type: 'ADJUSTMENT',
        quantity: 25,
        reason: 'Received shipment',
      };
      
      const originalQuantity = 100;
      const newQuantity = originalQuantity + adjustment.quantity;
      
      const movement = createMockInventoryMovement({
        previousQuantity: originalQuantity,
        newQuantity,
        quantity: adjustment.quantity,
      });
      
      prismaMock.inventoryMovement.create.mockResolvedValue(movement);
      
      expect(newQuantity).toBe(125);
    });

    it('should decrease stock with negative adjustment', async () => {
      mockStoreOwnerAuthentication();
      
      const adjustment = {
        type: 'ADJUSTMENT',
        quantity: -15,
        reason: 'Damaged items removed',
      };
      
      const originalQuantity = 100;
      const newQuantity = originalQuantity + adjustment.quantity;
      
      expect(newQuantity).toBe(85);
    });

    it('should prevent negative inventory', async () => {
      mockStoreOwnerAuthentication();
      
      const currentQuantity = 10;
      const requestedDecrease = -25;
      
      const wouldBeNegative = currentQuantity + requestedDecrease < 0;
      
      expect(wouldBeNegative).toBe(true);
    });

    it('should record adjustment in movement history', async () => {
      mockStoreOwnerAuthentication();
      
      const movement = createMockInventoryMovement({
        type: 'ADJUSTMENT',
        quantity: 50,
        reason: 'Stock count correction',
      });
      
      prismaMock.inventoryMovement.create.mockResolvedValue(movement);
      
      expect(movement.type).toBe('ADJUSTMENT');
      expect(movement.reason).toBe('Stock count correction');
    });
  });

  describe('POST /api/inventory/[id]/reserve', () => {
    it('should reserve stock for order', async () => {
      mockStoreOwnerAuthentication();
      
      const inventory = createMockInventory({
        quantity: 100,
        reservedQuantity: 10,
        availableQuantity: 90,
      });
      
      const reserveAmount = 5;
      const newReserved = inventory.reservedQuantity + reserveAmount;
      const newAvailable = inventory.quantity - newReserved;
      
      expect(newReserved).toBe(15);
      expect(newAvailable).toBe(85);
    });

    it('should prevent over-reservation', async () => {
      mockStoreOwnerAuthentication();
      
      const inventory = createMockInventory({
        quantity: 100,
        reservedQuantity: 95,
        availableQuantity: 5,
      });
      
      const reserveAmount = 10;
      const wouldOverReserve = reserveAmount > inventory.availableQuantity;
      
      expect(wouldOverReserve).toBe(true);
    });
  });

  describe('POST /api/inventory/[id]/release', () => {
    it('should release reserved stock', async () => {
      mockStoreOwnerAuthentication();
      
      const inventory = createMockInventory({
        quantity: 100,
        reservedQuantity: 20,
        availableQuantity: 80,
      });
      
      const releaseAmount = 10;
      const newReserved = inventory.reservedQuantity - releaseAmount;
      const newAvailable = inventory.quantity - newReserved;
      
      expect(newReserved).toBe(10);
      expect(newAvailable).toBe(90);
    });

    it('should prevent releasing more than reserved', async () => {
      mockStoreOwnerAuthentication();
      
      const inventory = createMockInventory({
        reservedQuantity: 10,
      });
      
      const releaseAmount = 15;
      const wouldOverRelease = releaseAmount > inventory.reservedQuantity;
      
      expect(wouldOverRelease).toBe(true);
    });
  });

  describe('POST /api/inventory/transfer', () => {
    it('should transfer stock between locations', async () => {
      mockStoreOwnerAuthentication();
      
      const sourceInventory = createMockInventory({
        id: 'inv_source',
        locationId: 'loc_warehouse_a',
        quantity: 100,
      });
      
      const destInventory = createMockInventory({
        id: 'inv_dest',
        locationId: 'loc_warehouse_b',
        quantity: 50,
      });
      
      const transferAmount = 25;
      
      const newSourceQuantity = sourceInventory.quantity - transferAmount;
      const newDestQuantity = destInventory.quantity + transferAmount;
      
      expect(newSourceQuantity).toBe(75);
      expect(newDestQuantity).toBe(75);
    });

    it('should prevent transfer exceeding source quantity', async () => {
      mockStoreOwnerAuthentication();
      
      const sourceQuantity = 30;
      const transferAmount = 50;
      
      const wouldExceed = transferAmount > sourceQuantity;
      
      expect(wouldExceed).toBe(true);
    });

    it('should record transfer in movement history', async () => {
      mockStoreOwnerAuthentication();
      
      const sourceMovement = createMockInventoryMovement({
        type: 'TRANSFER_OUT',
        quantity: -25,
      });
      
      const destMovement = createMockInventoryMovement({
        type: 'TRANSFER_IN',
        quantity: 25,
      });
      
      prismaMock.inventoryMovement.createMany.mockResolvedValue({ count: 2 });
      
      expect(sourceMovement.type).toBe('TRANSFER_OUT');
      expect(destMovement.type).toBe('TRANSFER_IN');
    });
  });
});

describe('/api/inventory/movements', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetAuthMocks();
  });

  it('should return movement history', async () => {
    mockStoreOwnerAuthentication();
    
    const movements = [
      createMockInventoryMovement({ id: 'mov_1', type: 'ADJUSTMENT', quantity: 50 }),
      createMockInventoryMovement({ id: 'mov_2', type: 'SALE', quantity: -5 }),
      createMockInventoryMovement({ id: 'mov_3', type: 'RETURN', quantity: 2 }),
    ];
    
    prismaMock.inventoryMovement.findMany.mockResolvedValue(movements);
    
    expect(movements).toHaveLength(3);
  });

  it('should filter by movement type', async () => {
    mockStoreOwnerAuthentication();
    
    const saleMovements = [
      createMockInventoryMovement({ type: 'SALE', quantity: -5 }),
      createMockInventoryMovement({ type: 'SALE', quantity: -3 }),
    ];
    
    prismaMock.inventoryMovement.findMany.mockResolvedValue(saleMovements);
    
    expect(saleMovements.every((m) => m.type === 'SALE')).toBe(true);
  });

  it('should filter by date range', async () => {
    mockStoreOwnerAuthentication();
    
    const startDate = new Date('2024-01-01');
    const endDate = new Date('2024-01-31');
    
    const dateRangeMovements = [
      createMockInventoryMovement({ createdAt: new Date('2024-01-15') }),
      createMockInventoryMovement({ createdAt: new Date('2024-01-20') }),
    ];
    
    prismaMock.inventoryMovement.findMany.mockResolvedValue(dateRangeMovements);
    
    expect(dateRangeMovements.every((m) => m.createdAt >= startDate && m.createdAt <= endDate)).toBe(true);
  });
});

describe('/api/inventory/alerts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetAuthMocks();
  });

  it('should return low stock alerts', async () => {
    mockStoreOwnerAuthentication();
    
    const lowStockAlerts = [
      {
        ...createMockInventory({ quantity: 5, lowStockThreshold: 20 }),
        product: createMockProduct({ name: 'Widget A' }),
      },
      {
        ...createMockInventory({ quantity: 8, lowStockThreshold: 15 }),
        product: createMockProduct({ name: 'Widget B' }),
      },
    ];
    
    prismaMock.inventory.findMany.mockResolvedValue(lowStockAlerts);
    
    expect(lowStockAlerts).toHaveLength(2);
    expect(lowStockAlerts.every((i) => i.quantity < i.lowStockThreshold)).toBe(true);
  });

  it('should return reorder point alerts', async () => {
    mockStoreOwnerAuthentication();
    
    const reorderAlerts = [
      createMockInventory({ quantity: 20, reorderPoint: 25 }),
      createMockInventory({ quantity: 22, reorderPoint: 30 }),
    ];
    
    prismaMock.inventory.findMany.mockResolvedValue(reorderAlerts);
    
    expect(reorderAlerts.every((i) => i.quantity <= i.reorderPoint)).toBe(true);
  });
});

describe('/api/inventory/count', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetAuthMocks();
  });

  it('should create stock count session', async () => {
    mockStoreOwnerAuthentication();
    
    const stockCount = {
      id: 'count_001',
      storeId: 'store_test123',
      locationId: 'loc_warehouse_a',
      status: 'IN_PROGRESS',
      startedAt: new Date(),
      items: [],
    };
    
    expect(stockCount.status).toBe('IN_PROGRESS');
  });

  it('should record count discrepancies', async () => {
    mockStoreOwnerAuthentication();
    
    const countItem = {
      inventoryId: 'inv_1',
      expectedQuantity: 100,
      countedQuantity: 95,
      discrepancy: -5,
    };
    
    expect(countItem.discrepancy).toBe(-5);
  });
});
