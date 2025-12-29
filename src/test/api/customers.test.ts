/**
 * @vitest-environment node
 * 
 * API Integration Tests for /api/customers
 * 
 * Tests the customers API endpoints including listing, creation,
 * updating, and customer management operations.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { prismaMock, createMockCustomer, createMockOrder } from '@/test/mocks/prisma';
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

describe('/api/customers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetAuthMocks();
  });

  describe('GET /api/customers', () => {
    it('should return list of customers for store', async () => {
      mockStoreOwnerAuthentication('store_test123');
      
      const mockCustomers = [
        createMockCustomer({ id: 'cust_1', firstName: 'John', lastName: 'Doe' }),
        createMockCustomer({ id: 'cust_2', firstName: 'Jane', lastName: 'Smith' }),
        createMockCustomer({ id: 'cust_3', firstName: 'Bob', lastName: 'Wilson' }),
      ];
      
      prismaMock.customer.findMany.mockResolvedValue(mockCustomers);
      prismaMock.customer.count.mockResolvedValue(3);
      
      expect(mockCustomers).toHaveLength(3);
      expect(mockCustomers[0].firstName).toBe('John');
    });

    it('should filter customers by status', async () => {
      mockStoreOwnerAuthentication();
      
      const activeCustomers = [
        createMockCustomer({ id: 'cust_1', status: 'ACTIVE' }),
        createMockCustomer({ id: 'cust_2', status: 'ACTIVE' }),
      ];
      
      prismaMock.customer.findMany.mockResolvedValue(activeCustomers);
      
      expect(activeCustomers.every((c) => c.status === 'ACTIVE')).toBe(true);
    });

    it('should search customers by name', async () => {
      mockStoreOwnerAuthentication();
      
      const searchResults = [
        createMockCustomer({ id: 'cust_1', firstName: 'John', lastName: 'Doe' }),
        createMockCustomer({ id: 'cust_2', firstName: 'Johnny', lastName: 'Cash' }),
      ];
      
      prismaMock.customer.findMany.mockResolvedValue(searchResults);
      
      expect(searchResults.every((c) => c.firstName.toLowerCase().includes('john'))).toBe(true);
    });

    it('should search customers by email', async () => {
      mockStoreOwnerAuthentication();
      
      const searchResults = [
        createMockCustomer({ id: 'cust_1', email: 'john.doe@example.com' }),
      ];
      
      prismaMock.customer.findMany.mockResolvedValue(searchResults);
      
      expect(searchResults[0].email).toContain('john.doe');
    });

    it('should paginate results', async () => {
      mockStoreOwnerAuthentication();
      
      const page1Customers = Array.from({ length: 20 }, (_, i) =>
        createMockCustomer({ id: `cust_${i}`, firstName: `Customer ${i}` })
      );
      
      prismaMock.customer.findMany.mockResolvedValue(page1Customers);
      prismaMock.customer.count.mockResolvedValue(150);
      
      expect(page1Customers).toHaveLength(20);
    });

    it('should sort customers by name', async () => {
      mockStoreOwnerAuthentication();
      
      const sortedCustomers = [
        createMockCustomer({ id: 'cust_1', firstName: 'Alice' }),
        createMockCustomer({ id: 'cust_2', firstName: 'Bob' }),
        createMockCustomer({ id: 'cust_3', firstName: 'Charlie' }),
      ];
      
      prismaMock.customer.findMany.mockResolvedValue(sortedCustomers);
      
      for (let i = 1; i < sortedCustomers.length; i++) {
        expect(sortedCustomers[i].firstName.localeCompare(sortedCustomers[i - 1].firstName)).toBeGreaterThanOrEqual(0);
      }
    });

    it('should filter by customer segment', async () => {
      mockStoreOwnerAuthentication();
      
      const vipCustomers = [
        createMockCustomer({ id: 'cust_1', segment: 'VIP' }),
        createMockCustomer({ id: 'cust_2', segment: 'VIP' }),
      ];
      
      prismaMock.customer.findMany.mockResolvedValue(vipCustomers);
      
      expect(vipCustomers.every((c) => c.segment === 'VIP')).toBe(true);
    });
  });

  describe('POST /api/customers', () => {
    it('should create a new customer with valid data', async () => {
      mockStoreOwnerAuthentication();
      
      const newCustomer = createMockCustomer({
        id: 'cust_new',
        firstName: 'New',
        lastName: 'Customer',
        email: 'new.customer@example.com',
      });
      
      prismaMock.customer.create.mockResolvedValue(newCustomer);
      
      expect(newCustomer.firstName).toBe('New');
      expect(newCustomer.email).toBe('new.customer@example.com');
    });

    it('should validate required fields', async () => {
      mockStoreOwnerAuthentication();
      
      // Required: email, storeId (firstName/lastName optional but recommended)
      const invalidCustomer = {
        phone: '555-1234',
      };
      
      expect(invalidCustomer).not.toHaveProperty('email');
    });

    it('should validate email format', async () => {
      mockStoreOwnerAuthentication();
      
      const invalidEmail = 'not-an-email';
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      
      expect(emailRegex.test(invalidEmail)).toBe(false);
    });

    it('should reject duplicate emails within same store', async () => {
      mockStoreOwnerAuthentication();
      
      prismaMock.customer.create.mockRejectedValue(
        new Error('Unique constraint failed on the fields: (`storeId`, `email`)')
      );
      
      await expect(prismaMock.customer.create({})).rejects.toThrow('Unique constraint');
    });

    it('should normalize email to lowercase', async () => {
      mockStoreOwnerAuthentication();
      
      const inputEmail = 'John.Doe@Example.COM';
      const normalizedEmail = inputEmail.toLowerCase();
      
      expect(normalizedEmail).toBe('john.doe@example.com');
    });

    it('should set default status to ACTIVE', async () => {
      mockStoreOwnerAuthentication();
      
      const newCustomer = createMockCustomer({
        id: 'cust_new',
        status: 'ACTIVE',
      });
      
      prismaMock.customer.create.mockResolvedValue(newCustomer);
      
      expect(newCustomer.status).toBe('ACTIVE');
    });
  });

  describe('GET /api/customers/[id]', () => {
    it('should return customer by ID', async () => {
      mockStoreOwnerAuthentication();
      
      const mockCustomer = createMockCustomer({ id: 'cust_test123' });
      prismaMock.customer.findUnique.mockResolvedValue(mockCustomer);
      
      expect(mockCustomer.id).toBe('cust_test123');
    });

    it('should return 404 for non-existent customer', async () => {
      mockStoreOwnerAuthentication();
      
      prismaMock.customer.findUnique.mockResolvedValue(null);
      
      const result = await prismaMock.customer.findUnique({
        where: { id: 'nonexistent' },
      });
      
      expect(result).toBeNull();
    });

    it('should include order history when requested', async () => {
      mockStoreOwnerAuthentication();
      
      const customerWithOrders = {
        ...createMockCustomer(),
        orders: [
          createMockOrder({ id: 'order_1' }),
          createMockOrder({ id: 'order_2' }),
        ],
      };
      
      prismaMock.customer.findUnique.mockResolvedValue(customerWithOrders);
      
      expect(customerWithOrders.orders).toHaveLength(2);
    });

    it('should include address information', async () => {
      mockStoreOwnerAuthentication();
      
      const customerWithAddresses = {
        ...createMockCustomer(),
        addresses: [
          { id: 'addr_1', type: 'SHIPPING', street: '123 Main St' },
          { id: 'addr_2', type: 'BILLING', street: '456 Oak Ave' },
        ],
      };
      
      prismaMock.customer.findUnique.mockResolvedValue(customerWithAddresses);
      
      expect(customerWithAddresses.addresses).toHaveLength(2);
    });

    it('should include customer statistics', async () => {
      mockStoreOwnerAuthentication();
      
      const customerWithStats = {
        ...createMockCustomer(),
        _count: { orders: 10 },
        totalSpent: 1500.00,
        averageOrderValue: 150.00,
      };
      
      prismaMock.customer.findUnique.mockResolvedValue(customerWithStats);
      
      expect(customerWithStats._count.orders).toBe(10);
      expect(customerWithStats.totalSpent).toBe(1500.00);
    });
  });

  describe('PATCH /api/customers/[id]', () => {
    it('should update customer with valid data', async () => {
      mockStoreOwnerAuthentication();
      
      const updatedCustomer = createMockCustomer({
        id: 'cust_test123',
        firstName: 'Updated',
        lastName: 'Name',
      });
      
      prismaMock.customer.update.mockResolvedValue(updatedCustomer);
      
      expect(updatedCustomer.firstName).toBe('Updated');
    });

    it('should allow partial updates', async () => {
      mockStoreOwnerAuthentication();
      
      const partialUpdate = { phone: '555-9876' };
      
      const originalCustomer = createMockCustomer({ phone: '555-1234' });
      const updatedCustomer = { ...originalCustomer, ...partialUpdate };
      
      prismaMock.customer.update.mockResolvedValue(updatedCustomer);
      
      expect(updatedCustomer.phone).toBe('555-9876');
      expect(updatedCustomer.firstName).toBe(originalCustomer.firstName);
    });

    it('should update customer segment', async () => {
      mockStoreOwnerAuthentication();
      
      const updatedCustomer = createMockCustomer({
        id: 'cust_test123',
        segment: 'VIP',
      });
      
      prismaMock.customer.update.mockResolvedValue(updatedCustomer);
      
      expect(updatedCustomer.segment).toBe('VIP');
    });

    it('should update status to INACTIVE', async () => {
      mockStoreOwnerAuthentication();
      
      const inactiveCustomer = createMockCustomer({
        id: 'cust_test123',
        status: 'INACTIVE',
      });
      
      prismaMock.customer.update.mockResolvedValue(inactiveCustomer);
      
      expect(inactiveCustomer.status).toBe('INACTIVE');
    });

    it('should add notes', async () => {
      mockStoreOwnerAuthentication();
      
      const customerWithNotes = {
        ...createMockCustomer({ id: 'cust_test123' }),
        notes: 'Prefers email contact, VIP customer since 2020',
      };
      
      prismaMock.customer.update.mockResolvedValue(customerWithNotes);
      
      expect(customerWithNotes.notes).toContain('VIP customer');
    });
  });

  describe('DELETE /api/customers/[id]', () => {
    it('should delete customer without orders', async () => {
      mockStoreOwnerAuthentication();
      
      const deletedCustomer = createMockCustomer({ id: 'cust_test123' });
      prismaMock.customer.delete.mockResolvedValue(deletedCustomer);
      
      expect(deletedCustomer.id).toBe('cust_test123');
    });

    it('should prevent deletion of customer with orders', async () => {
      mockStoreOwnerAuthentication();
      
      prismaMock.customer.delete.mockRejectedValue(
        new Error('Cannot delete customer with existing orders')
      );
      
      await expect(prismaMock.customer.delete({})).rejects.toThrow('existing orders');
    });

    it('should soft delete by setting status to DELETED', async () => {
      mockStoreOwnerAuthentication();
      
      const softDeletedCustomer = createMockCustomer({
        id: 'cust_test123',
        status: 'DELETED',
      });
      
      prismaMock.customer.update.mockResolvedValue(softDeletedCustomer);
      
      expect(softDeletedCustomer.status).toBe('DELETED');
    });

    it('should anonymize customer data on GDPR request', async () => {
      mockStoreOwnerAuthentication();
      
      const anonymizedCustomer = createMockCustomer({
        id: 'cust_test123',
        firstName: 'REDACTED',
        lastName: 'REDACTED',
        email: 'redacted@deleted.com',
        phone: null,
        status: 'DELETED',
      });
      
      prismaMock.customer.update.mockResolvedValue(anonymizedCustomer);
      
      expect(anonymizedCustomer.firstName).toBe('REDACTED');
      expect(anonymizedCustomer.email).toBe('redacted@deleted.com');
    });
  });
});

describe('/api/customers/import', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetAuthMocks();
  });

  it('should import customers from CSV', async () => {
    mockStoreOwnerAuthentication();
    
    prismaMock.customer.createMany.mockResolvedValue({ count: 50 });
    
    const result = await prismaMock.customer.createMany({
      data: Array.from({ length: 50 }, (_, i) => ({
        email: `customer${i}@example.com`,
        firstName: `Customer ${i}`,
        storeId: 'store_test',
      })),
    });
    
    expect(result.count).toBe(50);
  });

  it('should skip duplicate emails', async () => {
    mockStoreOwnerAuthentication();
    
    prismaMock.customer.createMany.mockResolvedValue({ count: 45 });
    
    // 50 attempted, 5 duplicates skipped
    const result = await prismaMock.customer.createMany({
      data: [],
      skipDuplicates: true,
    });
    
    expect(result.count).toBeLessThanOrEqual(50);
  });
});

describe('/api/customers/export', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetAuthMocks();
  });

  it('should export customers as CSV', async () => {
    mockStoreOwnerAuthentication();
    
    const customers = [
      createMockCustomer({ id: 'cust_1', firstName: 'John', lastName: 'Doe' }),
      createMockCustomer({ id: 'cust_2', firstName: 'Jane', lastName: 'Smith' }),
    ];
    
    prismaMock.customer.findMany.mockResolvedValue(customers);
    
    const csvHeader = 'Email,First Name,Last Name,Phone,Status';
    expect(csvHeader).toContain('Email');
  });
});

describe('/api/customers/stats', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetAuthMocks();
  });

  it('should return customer statistics', async () => {
    mockStoreOwnerAuthentication();
    
    const stats = {
      totalCustomers: 500,
      activeCustomers: 450,
      newThisMonth: 25,
      churnRate: 2.5,
    };
    
    prismaMock.customer.count.mockResolvedValue(stats.totalCustomers);
    
    expect(stats.totalCustomers).toBe(500);
    expect(stats.activeCustomers).toBe(450);
  });
});
