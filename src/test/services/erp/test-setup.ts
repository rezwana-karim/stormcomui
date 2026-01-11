/**
 * Test setup and utilities for ERP service tests
 * Provides mock Prisma client and common test utilities
 */

/* eslint-disable @typescript-eslint/no-explicit-any */

import { beforeEach } from 'vitest';
import { mockDeep, mockReset, DeepMockProxy } from 'vitest-mock-extended';
import { PrismaClient } from '@prisma/client';

// Mock Prisma client
export type MockPrismaClient = DeepMockProxy<PrismaClient>;

export const prismaMock = mockDeep<PrismaClient>();

// Reset mocks before each test
beforeEach(() => {
  mockReset(prismaMock);
});

// Mock user for testing
export const mockUser = {
  id: 'user_123',
  name: 'Test User',
  email: 'test@example.com',
};

// Mock organization
export const mockOrganization = {
  id: 'org_123',
  name: 'Test Organization',
  slug: 'test-org',
};

// Mock warehouse
export const mockWarehouse = {
  id: 'wh_001',
  organizationId: 'org_123',
  code: 'WH-001',
  name: 'Main Warehouse',
  address: '123 Main St',
  isActive: true,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
};

// Mock location
export const mockLocation = {
  id: 'loc_A1',
  warehouseId: 'wh_001',
  code: 'A1',
  zone: 'A',
  aisle: '1',
  bin: null,
  storageCondition: 'Room temp',
  isRestricted: false,
  capacity: 1000,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
};

// Mock item
export const mockItem = {
  id: 'item_001',
  organizationId: 'org_123',
  storeId: null,
  sku: 'MED-001',
  name: 'Paracetamol 500mg',
  genericName: 'Paracetamol',
  brandName: 'TestBrand',
  description: 'Pain reliever',
  dosageForm: 'Tablet',
  strength: '500mg',
  packSize: 10,
  uom: 'EA',
  storageCondition: 'Room temp',
  isControlledSubstance: false,
  scheduleClass: null,
  requiresPrescription: false,
  shelfLifeDays: 730,
  minShelfLifeDays: 180,
  barcodes: JSON.stringify(['1234567890']),
  standardCost: 0.25,
  status: 'ACTIVE' as const,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
};

// Mock supplier
export const mockSupplier = {
  id: 'sup_001',
  organizationId: 'org_123',
  code: 'SUP-001',
  name: 'Test Supplier',
  approvalStatus: 'APPROVED' as const,
  leadTimeDays: 7,
  paymentTermsDays: 30,
  taxId: 'TAX123',
  contactInfo: JSON.stringify({ email: 'supplier@test.com' }),
  isActive: true,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
};

// Mock lot
export const mockLot = {
  id: 'lot_001',
  organizationId: 'org_123',
  itemId: 'item_001',
  lotNumber: 'LOT-2026-001',
  expiryDate: new Date('2028-01-01'),
  manufactureDate: new Date('2025-06-01'),
  supplierId: 'sup_001',
  status: 'RELEASED' as const,
  qcCertificate: null,
  qaApprovedBy: 'user_123',
  qaApprovedAt: new Date('2026-01-01'),
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
};

// Mock chart of account
export const mockAccount = {
  id: 'acc_001',
  organizationId: 'org_123',
  accountCode: '1000',
  accountName: 'Cash',
  accountType: 'ASSET' as const,
  isControl: false,
  parentId: null,
  isActive: true,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
};

/**
 * Generate a mock transaction client that mimics Prisma transaction
 */
export function createMockTransaction() {
  return prismaMock as any;
}

/**
 * Helper to create date in the future
 */
export function futureDate(daysFromNow: number): Date {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  return date;
}

/**
 * Helper to create date in the past
 */
export function pastDate(daysAgo: number): Date {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return date;
}
