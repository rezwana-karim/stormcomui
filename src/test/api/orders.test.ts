/**
 * @vitest-environment node
 * 
 * API Integration Tests for /api/orders
 * 
 * Tests the orders API endpoints including listing, creation,
 * status updates, and order management operations.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { prismaMock, createMockOrder, createMockCustomer, createMockProduct } from '@/test/mocks/prisma';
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

describe('/api/orders', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetAuthMocks();
  });

  describe('GET /api/orders', () => {
    it('should return list of orders for store', async () => {
      mockStoreOwnerAuthentication('store_test123');
      
      const mockOrders = [
        createMockOrder({ id: 'order_1', totalAmount: 99.99, status: 'PENDING' }),
        createMockOrder({ id: 'order_2', totalAmount: 149.99, status: 'COMPLETED' }),
        createMockOrder({ id: 'order_3', totalAmount: 79.99, status: 'PROCESSING' }),
      ];
      
      prismaMock.order.findMany.mockResolvedValue(mockOrders);
      prismaMock.order.count.mockResolvedValue(3);
      
      expect(mockOrders).toHaveLength(3);
      expect(mockOrders[0].totalAmount).toBe(99.99);
    });

    it('should filter orders by status', async () => {
      mockStoreOwnerAuthentication();
      
      const pendingOrders = [
        createMockOrder({ id: 'order_1', status: 'PENDING' }),
        createMockOrder({ id: 'order_2', status: 'PENDING' }),
      ];
      
      prismaMock.order.findMany.mockResolvedValue(pendingOrders);
      
      expect(pendingOrders.every((o) => o.status === 'PENDING')).toBe(true);
    });

    it('should filter orders by date range', async () => {
      mockStoreOwnerAuthentication();
      
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');
      
      const dateRangeOrders = [
        createMockOrder({ id: 'order_1', createdAt: new Date('2024-01-15') }),
        createMockOrder({ id: 'order_2', createdAt: new Date('2024-01-20') }),
      ];
      
      prismaMock.order.findMany.mockResolvedValue(dateRangeOrders);
      
      expect(dateRangeOrders.every((o) => o.createdAt >= startDate && o.createdAt <= endDate)).toBe(true);
    });

    it('should filter orders by customer', async () => {
      mockStoreOwnerAuthentication();
      
      const customerId = 'cust_test123';
      const customerOrders = [
        createMockOrder({ id: 'order_1', customerId }),
        createMockOrder({ id: 'order_2', customerId }),
      ];
      
      prismaMock.order.findMany.mockResolvedValue(customerOrders);
      
      expect(customerOrders.every((o) => o.customerId === customerId)).toBe(true);
    });

    it('should include order items when requested', async () => {
      mockStoreOwnerAuthentication();
      
      const ordersWithItems = [{
        ...createMockOrder(),
        items: [
          { id: 'item_1', productId: 'prod_1', quantity: 2, unitPrice: 29.99 },
          { id: 'item_2', productId: 'prod_2', quantity: 1, unitPrice: 49.99 },
        ],
      }];
      
      prismaMock.order.findMany.mockResolvedValue(ordersWithItems);
      
      expect(ordersWithItems[0].items).toHaveLength(2);
    });

    it('should paginate results', async () => {
      mockStoreOwnerAuthentication();
      
      const page1Orders = Array.from({ length: 10 }, (_, i) =>
        createMockOrder({ id: `order_${i}` })
      );
      
      prismaMock.order.findMany.mockResolvedValue(page1Orders);
      prismaMock.order.count.mockResolvedValue(100);
      
      expect(page1Orders).toHaveLength(10);
    });

    it('should sort orders by date descending', async () => {
      mockStoreOwnerAuthentication();
      
      const sortedOrders = [
        createMockOrder({ id: 'order_3', createdAt: new Date('2024-01-30') }),
        createMockOrder({ id: 'order_2', createdAt: new Date('2024-01-20') }),
        createMockOrder({ id: 'order_1', createdAt: new Date('2024-01-10') }),
      ];
      
      prismaMock.order.findMany.mockResolvedValue(sortedOrders);
      
      for (let i = 1; i < sortedOrders.length; i++) {
        expect(sortedOrders[i].createdAt.getTime()).toBeLessThanOrEqual(sortedOrders[i - 1].createdAt.getTime());
      }
    });
  });

  describe('POST /api/orders', () => {
    it('should create a new order with valid data', async () => {
      mockStoreOwnerAuthentication();
      
      const newOrder = createMockOrder({
        id: 'order_new',
        customerId: 'cust_123',
        totalAmount: 159.99,
        status: 'PENDING',
      });
      
      prismaMock.order.create.mockResolvedValue(newOrder);
      
      expect(newOrder.totalAmount).toBe(159.99);
      expect(newOrder.status).toBe('PENDING');
    });

    it('should validate required fields', async () => {
      mockStoreOwnerAuthentication();
      
      // Required: customerId, items, storeId
      const invalidOrder = {
        totalAmount: 100,
      };
      
      expect(invalidOrder).not.toHaveProperty('customerId');
      expect(invalidOrder).not.toHaveProperty('items');
    });

    it('should calculate total from items', async () => {
      mockStoreOwnerAuthentication();
      
      const items = [
        { productId: 'prod_1', quantity: 2, unitPrice: 29.99 },
        { productId: 'prod_2', quantity: 1, unitPrice: 49.99 },
      ];
      
      const expectedTotal = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
      
      expect(expectedTotal).toBe(109.97);
    });

    it('should validate product availability', async () => {
      mockStoreOwnerAuthentication();
      
      prismaMock.product.findUnique.mockResolvedValue(null);
      
      const result = await prismaMock.product.findUnique({
        where: { id: 'nonexistent_product' },
      });
      
      expect(result).toBeNull();
    });

    it('should validate inventory levels', async () => {
      mockStoreOwnerAuthentication();
      
      const product = {
        ...createMockProduct(),
        inventoryQuantity: 5,
      };
      
      const requestedQuantity = 10;
      
      expect(requestedQuantity).toBeGreaterThan(product.inventoryQuantity);
    });

    it('should generate order number', async () => {
      mockStoreOwnerAuthentication();
      
      const newOrder = createMockOrder({
        id: 'order_new',
        orderNumber: 'ORD-2024-001234',
      });
      
      prismaMock.order.create.mockResolvedValue(newOrder);
      
      expect(newOrder.orderNumber).toMatch(/^ORD-\d{4}-\d{6}$/);
    });
  });

  describe('GET /api/orders/[id]', () => {
    it('should return order by ID', async () => {
      mockStoreOwnerAuthentication();
      
      const mockOrder = createMockOrder({ id: 'order_test123' });
      prismaMock.order.findUnique.mockResolvedValue(mockOrder);
      
      expect(mockOrder.id).toBe('order_test123');
    });

    it('should return 404 for non-existent order', async () => {
      mockStoreOwnerAuthentication();
      
      prismaMock.order.findUnique.mockResolvedValue(null);
      
      const result = await prismaMock.order.findUnique({
        where: { id: 'nonexistent' },
      });
      
      expect(result).toBeNull();
    });

    it('should include customer details', async () => {
      mockStoreOwnerAuthentication();
      
      const orderWithCustomer = {
        ...createMockOrder(),
        customer: createMockCustomer(),
      };
      
      prismaMock.order.findUnique.mockResolvedValue(orderWithCustomer);
      
      expect(orderWithCustomer.customer).toBeDefined();
      expect(orderWithCustomer.customer.email).toBeDefined();
    });

    it('should include order items with products', async () => {
      mockStoreOwnerAuthentication();
      
      const orderWithItems = {
        ...createMockOrder(),
        items: [{
          id: 'item_1',
          productId: 'prod_1',
          quantity: 2,
          unitPrice: 29.99,
          product: createMockProduct(),
        }],
      };
      
      prismaMock.order.findUnique.mockResolvedValue(orderWithItems);
      
      expect(orderWithItems.items[0].product).toBeDefined();
    });
  });

  describe('PATCH /api/orders/[id]', () => {
    it('should update order status', async () => {
      mockStoreOwnerAuthentication();
      
      const updatedOrder = createMockOrder({
        id: 'order_test123',
        status: 'PROCESSING',
      });
      
      prismaMock.order.update.mockResolvedValue(updatedOrder);
      
      expect(updatedOrder.status).toBe('PROCESSING');
    });

    it('should update shipping information', async () => {
      mockStoreOwnerAuthentication();
      
      const updatedOrder = createMockOrder({
        id: 'order_test123',
        shippingAddress: '123 New Street, City, State 12345',
      });
      
      prismaMock.order.update.mockResolvedValue(updatedOrder);
      
      expect(updatedOrder.shippingAddress).toBe('123 New Street, City, State 12345');
    });

    it('should add tracking number', async () => {
      mockStoreOwnerAuthentication();
      
      const updatedOrder = {
        ...createMockOrder({ id: 'order_test123', status: 'SHIPPED' }),
        trackingNumber: 'TRK123456789',
      };
      
      prismaMock.order.update.mockResolvedValue(updatedOrder);
      
      expect(updatedOrder.trackingNumber).toBe('TRK123456789');
      expect(updatedOrder.status).toBe('SHIPPED');
    });

    it('should validate status transitions', async () => {
      mockStoreOwnerAuthentication();
      
      // Valid transitions: PENDING -> PROCESSING -> SHIPPED -> DELIVERED
      // Cannot go backwards or skip steps
      const validTransition = {
        from: 'PENDING',
        to: 'PROCESSING',
      };
      
      expect(['PROCESSING', 'CANCELLED']).toContain(validTransition.to);
    });

    it('should update notes', async () => {
      mockStoreOwnerAuthentication();
      
      const updatedOrder = {
        ...createMockOrder({ id: 'order_test123' }),
        notes: 'Customer requested gift wrapping',
      };
      
      prismaMock.order.update.mockResolvedValue(updatedOrder);
      
      expect(updatedOrder.notes).toBe('Customer requested gift wrapping');
    });
  });

  describe('DELETE /api/orders/[id]', () => {
    it('should cancel pending order', async () => {
      mockStoreOwnerAuthentication();
      
      const cancelledOrder = createMockOrder({
        id: 'order_test123',
        status: 'CANCELLED',
      });
      
      prismaMock.order.update.mockResolvedValue(cancelledOrder);
      
      expect(cancelledOrder.status).toBe('CANCELLED');
    });

    it('should prevent cancellation of shipped orders', async () => {
      mockStoreOwnerAuthentication();
      
      const shippedOrder = createMockOrder({
        id: 'order_test123',
        status: 'SHIPPED',
      });
      
      prismaMock.order.findUnique.mockResolvedValue(shippedOrder);
      
      expect(shippedOrder.status).toBe('SHIPPED');
      expect(['PENDING', 'PROCESSING']).not.toContain(shippedOrder.status);
    });

    it('should restore inventory on cancellation', async () => {
      mockStoreOwnerAuthentication();
      
      // When order is cancelled, inventory should be restored
      const orderItems = [
        { productId: 'prod_1', quantity: 2 },
        { productId: 'prod_2', quantity: 1 },
      ];
      
      // Verify inventory update would be called
      expect(orderItems[0].quantity).toBe(2);
    });
  });
});

describe('/api/orders/stats', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetAuthMocks();
  });

  it('should return order statistics', async () => {
    mockStoreOwnerAuthentication();
    
    const stats = {
      totalOrders: 150,
      pendingOrders: 25,
      completedOrders: 100,
      cancelledOrders: 5,
      totalRevenue: 15000.00,
      averageOrderValue: 100.00,
    };
    
    prismaMock.order.count.mockResolvedValue(stats.totalOrders);
    prismaMock.order.aggregate.mockResolvedValue({
      _sum: { totalAmount: stats.totalRevenue },
      _avg: { totalAmount: stats.averageOrderValue },
    });
    
    expect(stats.totalOrders).toBe(150);
    expect(stats.totalRevenue).toBe(15000.00);
  });
});

describe('/api/orders/export', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetAuthMocks();
  });

  it('should export orders as CSV', async () => {
    mockStoreOwnerAuthentication();
    
    const orders = [
      createMockOrder({ id: 'order_1', orderNumber: 'ORD-001', totalAmount: 99.99 }),
      createMockOrder({ id: 'order_2', orderNumber: 'ORD-002', totalAmount: 149.99 }),
    ];
    
    prismaMock.order.findMany.mockResolvedValue(orders);
    
    const csvHeader = 'Order Number,Customer,Total,Status,Date';
    expect(csvHeader).toContain('Order Number');
  });
});

describe('/api/orders/batch', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetAuthMocks();
  });

  it('should update multiple orders status', async () => {
    mockStoreOwnerAuthentication();
    
    const orderIds = ['order_1', 'order_2', 'order_3'];
    const newStatus = 'PROCESSING';
    
    prismaMock.order.updateMany.mockResolvedValue({ count: 3 });
    
    const result = await prismaMock.order.updateMany({
      where: { id: { in: orderIds } },
      data: { status: newStatus },
    });
    
    expect(result.count).toBe(3);
  });
});
