/**
 * Prisma Mock Utility
 * 
 * Provides a deep mock of the Prisma client for unit testing.
 * Uses vitest-mock-extended for complete type-safe mocking.
 */

import { beforeEach, vi } from 'vitest';
import { mockDeep, mockReset, type DeepMockProxy } from 'vitest-mock-extended';
import { type PrismaClient } from '@prisma/client';

// Create a deep mock of PrismaClient
export const prismaMock = mockDeep<PrismaClient>();

// Mock the prisma module
vi.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: prismaMock,
  prisma: prismaMock,
}));

// Reset mocks before each test
beforeEach(() => {
  mockReset(prismaMock);
});

// Export types for use in tests
export type MockPrismaClient = DeepMockProxy<PrismaClient>;

/**
 * Helper to create mock data with proper typing
 */
export function createMockProduct(overrides: Partial<{
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  compareAtPrice: number | null;
  status: string;
  storeId: string;
  categoryId: string | null;
  brandId: string | null;
  createdAt: Date;
  updatedAt: Date;
}> = {}) {
  return {
    id: 'prod_test123',
    name: 'Test Product',
    slug: 'test-product',
    description: 'A test product description',
    price: 29.99,
    compareAtPrice: 39.99,
    status: 'ACTIVE',
    storeId: 'store_test123',
    categoryId: 'cat_test123',
    brandId: 'brand_test123',
    createdAt: new Date('2025-01-01'),
    updatedAt: new Date('2025-01-01'),
    ...overrides,
  };
}

export function createMockOrder(overrides: Partial<{
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  total: number;
  subtotal: number;
  tax: number;
  discount: number;
  storeId: string;
  customerId: string;
  createdAt: Date;
  updatedAt: Date;
}> = {}) {
  return {
    id: 'order_test123',
    orderNumber: 'ORD-2025-0001',
    status: 'PENDING',
    paymentStatus: 'UNPAID',
    total: 99.99,
    subtotal: 89.99,
    tax: 10.00,
    discount: 0,
    storeId: 'store_test123',
    customerId: 'cust_test123',
    createdAt: new Date('2025-01-01'),
    updatedAt: new Date('2025-01-01'),
    ...overrides,
  };
}

export function createMockCustomer(overrides: Partial<{
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  storeId: string;
  totalOrders: number;
  totalSpent: number;
  createdAt: Date;
  updatedAt: Date;
}> = {}) {
  return {
    id: 'cust_test123',
    email: 'customer@example.com',
    firstName: 'John',
    lastName: 'Doe',
    phone: '+1234567890',
    storeId: 'store_test123',
    totalOrders: 5,
    totalSpent: 499.99,
    createdAt: new Date('2025-01-01'),
    updatedAt: new Date('2025-01-01'),
    ...overrides,
  };
}

export function createMockStore(overrides: Partial<{
  id: string;
  name: string;
  slug: string;
  description: string | null;
  organizationId: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}> = {}) {
  return {
    id: 'store_test123',
    name: 'Test Store',
    slug: 'test-store',
    description: 'A test store',
    organizationId: 'org_test123',
    isActive: true,
    createdAt: new Date('2025-01-01'),
    updatedAt: new Date('2025-01-01'),
    ...overrides,
  };
}

export function createMockUser(overrides: Partial<{
  id: string;
  email: string;
  name: string | null;
  emailVerified: Date | null;
  image: string | null;
  createdAt: Date;
  updatedAt: Date;
}> = {}) {
  return {
    id: 'user_test123',
    email: 'user@example.com',
    name: 'Test User',
    emailVerified: new Date('2025-01-01'),
    image: null,
    createdAt: new Date('2025-01-01'),
    updatedAt: new Date('2025-01-01'),
    ...overrides,
  };
}

