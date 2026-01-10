/**
 * FEFOAllocationService - First-Expire-First-Out allocation logic
 * Manages stock allocation prioritizing lots closest to expiry
 * 
 * @module FEFOAllocationService
 */

import { ErpBaseService } from './erp-base.service';
import { Prisma } from '@prisma/client';

/**
 * Stock allocation parameters
 */
export interface AllocateStockParams {
  organizationId: string;
  itemId: string;
  quantity: number;
  warehouseId: string;
  minShelfLifeDays?: number;
}

/**
 * Allocation result
 */
export interface AllocationResult {
  lotId: string;
  lotNumber: string;
  quantity: number;
  expiryDate: Date;
  daysToExpiry: number;
}

/**
 * Availability check parameters
 */
export interface CheckAvailabilityParams {
  organizationId: string;
  itemId: string;
  quantity: number;
  warehouseId: string;
  minShelfLifeDays?: number;
}

/**
 * Availability result
 */
export interface AvailabilityResult {
  available: boolean;
  totalAvailable: number;
  shortfall: number;
  lots: Array<{
    lotId: string;
    lotNumber: string;
    quantity: number;
    expiryDate: Date;
    daysToExpiry: number;
  }>;
}

/**
 * Shelf life validation parameters
 */
export interface ValidateShelfLifeParams {
  lotId: string;
  minShelfLifeDays: number;
}

/**
 * FEFOAllocationService implements First-Expire-First-Out logic
 * Ensures lots closest to expiry are allocated first while respecting minimum shelf life
 */
export class FEFOAllocationService extends ErpBaseService {
  private static instance: FEFOAllocationService;

  private constructor() {
    super('FEFOAllocationService');
  }

  /**
   * Get singleton instance
   */
  static getInstance(): FEFOAllocationService {
    if (!FEFOAllocationService.instance) {
      FEFOAllocationService.instance = new FEFOAllocationService();
    }
    return FEFOAllocationService.instance;
  }

  /**
   * Allocate stock using FEFO logic with optional minimum shelf life requirement
   * 
   * @param params - Allocation parameters
   * @returns Array of lot allocations
   * @throws Error if insufficient stock available
   * 
   * @example
   * ```typescript
   * // Allocate 500 units with minimum 90 days shelf life
   * const allocations = await fefoService.allocateStock({
   *   organizationId: 'org_123',
   *   itemId: 'item_456',
   *   quantity: 500,
   *   warehouseId: 'wh_001',
   *   minShelfLifeDays: 90
   * });
   * 
   * // Result: [
   * //   { lotId: 'lot_789', quantity: 300, expiryDate: Date(...), daysToExpiry: 120 },
   * //   { lotId: 'lot_790', quantity: 200, expiryDate: Date(...), daysToExpiry: 150 }
   * // ]
   * ```
   */
  async allocateStock(params: AllocateStockParams): Promise<AllocationResult[]> {
    return this.executeWithErrorHandling('allocateStock', async () => {
      const { organizationId, itemId, quantity, warehouseId, minShelfLifeDays } = params;

      this.validateRequired(params, [
        'organizationId',
        'itemId',
        'quantity',
        'warehouseId',
      ], 'Stock allocation');

      if (quantity <= 0) {
        throw new Error('Quantity must be greater than zero');
      }

      // Build shelf life filter
      const shelfLifeCondition = minShelfLifeDays
        ? Prisma.sql`AND l.expiry_date > NOW() + INTERVAL '${Prisma.raw(minShelfLifeDays.toString())} days'`
        : Prisma.empty;

      // Query available lots sorted by expiry (FEFO)
      // Use FOR UPDATE to lock rows and prevent concurrent allocation conflicts
      const availableLots = await this.prisma.$queryRaw<
        Array<{
          lot_id: string;
          lot_number: string;
          expiry_date: Date;
          available_qty: number;
        }>
      >`
        SELECT 
          sb.lot_id,
          l.lot_number,
          l.expiry_date,
          sb.quantity as available_qty
        FROM erp_stock_balance sb
        JOIN erp_lot l ON l.id = sb.lot_id
        WHERE sb.organization_id = ${organizationId}
          AND sb.item_id = ${itemId}
          AND sb.warehouse_id = ${warehouseId}
          AND sb.status = 'RELEASED'
          AND l.expiry_date > NOW()
          ${shelfLifeCondition}
          AND sb.quantity > 0
        ORDER BY l.expiry_date ASC
        FOR UPDATE
      `;

      if (availableLots.length === 0) {
        throw new Error(
          `No available stock for item ${itemId} in warehouse ${warehouseId}` +
          (minShelfLifeDays ? ` with minimum ${minShelfLifeDays} days shelf life` : '')
        );
      }

      // Allocate across lots using FEFO
      let remaining = quantity;
      const allocations: AllocationResult[] = [];

      for (const lot of availableLots) {
        if (remaining <= 0) break;

        const allocQty = Math.min(remaining, Number(lot.available_qty));
        const daysToExpiry = Math.floor(
          (new Date(lot.expiry_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
        );

        allocations.push({
          lotId: lot.lot_id,
          lotNumber: lot.lot_number,
          quantity: allocQty,
          expiryDate: new Date(lot.expiry_date),
          daysToExpiry,
        });

        remaining -= allocQty;
      }

      if (remaining > 0) {
        const totalAvailable = availableLots.reduce(
          (sum, lot) => sum + Number(lot.available_qty),
          0
        );
        throw new Error(
          `Insufficient stock: requested ${quantity}, available ${totalAvailable}, short ${remaining} units`
        );
      }

      this.logger.info('Stock allocated successfully', {
        itemId,
        quantity,
        allocations: allocations.length,
      });

      return allocations;
    });
  }

  /**
   * Check stock availability without locking
   * Use this for pre-validation before attempting allocation
   * 
   * @param params - Availability check parameters
   * @returns Availability result with lot details
   * 
   * @example
   * ```typescript
   * const availability = await fefoService.checkAvailability({
   *   organizationId: 'org_123',
   *   itemId: 'item_456',
   *   quantity: 500,
   *   warehouseId: 'wh_001',
   *   minShelfLifeDays: 90
   * });
   * 
   * if (!availability.available) {
   *   console.log(`Short by ${availability.shortfall} units`);
   * }
   * ```
   */
  async checkAvailability(params: CheckAvailabilityParams): Promise<AvailabilityResult> {
    return this.executeWithErrorHandling('checkAvailability', async () => {
      const { organizationId, itemId, quantity, warehouseId, minShelfLifeDays } = params;

      const shelfLifeCondition = minShelfLifeDays
        ? Prisma.sql`AND l.expiry_date > NOW() + INTERVAL '${Prisma.raw(minShelfLifeDays.toString())} days'`
        : Prisma.empty;

      const availableLots = await this.prisma.$queryRaw<
        Array<{
          lot_id: string;
          lot_number: string;
          expiry_date: Date;
          available_qty: number;
        }>
      >`
        SELECT 
          sb.lot_id,
          l.lot_number,
          l.expiry_date,
          sb.quantity as available_qty
        FROM erp_stock_balance sb
        JOIN erp_lot l ON l.id = sb.lot_id
        WHERE sb.organization_id = ${organizationId}
          AND sb.item_id = ${itemId}
          AND sb.warehouse_id = ${warehouseId}
          AND sb.status = 'RELEASED'
          AND l.expiry_date > NOW()
          ${shelfLifeCondition}
          AND sb.quantity > 0
        ORDER BY l.expiry_date ASC
      `;

      const totalAvailable = availableLots.reduce(
        (sum, lot) => sum + Number(lot.available_qty),
        0
      );
      const available = totalAvailable >= quantity;
      const shortfall = available ? 0 : quantity - totalAvailable;

      const lots = availableLots.map((lot) => ({
        lotId: lot.lot_id,
        lotNumber: lot.lot_number,
        quantity: Number(lot.available_qty),
        expiryDate: new Date(lot.expiry_date),
        daysToExpiry: Math.floor(
          (new Date(lot.expiry_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
        ),
      }));

      return {
        available,
        totalAvailable,
        shortfall,
        lots,
      };
    });
  }

  /**
   * Validate that a lot meets minimum shelf life requirements
   * 
   * @param params - Validation parameters
   * @returns True if lot meets requirements
   * @throws Error if lot doesn't meet requirements or is not found
   * 
   * @example
   * ```typescript
   * const isValid = await fefoService.validateShelfLife({
   *   lotId: 'lot_789',
   *   minShelfLifeDays: 90
   * });
   * ```
   */
  async validateShelfLife(params: ValidateShelfLifeParams): Promise<boolean> {
    return this.executeWithErrorHandling('validateShelfLife', async () => {
      const { lotId, minShelfLifeDays } = params;

      const lot = await this.prisma.erpLot.findUnique({
        where: { id: lotId },
        select: {
          id: true,
          lotNumber: true,
          expiryDate: true,
          status: true,
        },
      });

      if (!lot) {
        throw new Error(`Lot not found: ${lotId}`);
      }

      if (lot.status !== 'RELEASED') {
        throw new Error(`Lot ${lot.lotNumber} is not in RELEASED status (current: ${lot.status})`);
      }

      const daysToExpiry = Math.floor(
        (lot.expiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
      );

      if (daysToExpiry < 0) {
        throw new Error(`Lot ${lot.lotNumber} is expired`);
      }

      if (daysToExpiry < minShelfLifeDays) {
        throw new Error(
          `Lot ${lot.lotNumber} has only ${daysToExpiry} days remaining, ` +
          `minimum required is ${minShelfLifeDays} days`
        );
      }

      return true;
    });
  }

  /**
   * Get lots nearing expiry for a warehouse
   * Useful for identifying stock that needs priority sales or rotation
   * 
   * @param organizationId - Organization ID
   * @param warehouseId - Warehouse ID
   * @param daysThreshold - Days to expiry threshold (default: 30)
   * @returns Array of lots nearing expiry
   */
  async getLotsNearingExpiry(
    organizationId: string,
    warehouseId: string,
    daysThreshold = 30
  ) {
    return this.executeWithErrorHandling('getLotsNearingExpiry', async () => {
      const thresholdDate = new Date();
      thresholdDate.setDate(thresholdDate.getDate() + daysThreshold);

      const lots = await this.prisma.erpLot.findMany({
        where: {
          organizationId,
          status: 'RELEASED',
          expiryDate: {
            gte: new Date(),
            lte: thresholdDate,
          },
          stockBalances: {
            some: {
              warehouseId,
              quantity: {
                gt: 0,
              },
            },
          },
        },
        include: {
          item: true,
          stockBalances: {
            where: {
              warehouseId,
              quantity: {
                gt: 0,
              },
            },
            include: {
              warehouse: true,
              location: true,
            },
          },
        },
        orderBy: {
          expiryDate: 'asc',
        },
      });

      return lots.map((lot) => ({
        ...lot,
        daysToExpiry: Math.floor(
          (lot.expiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
        ),
      }));
    });
  }
}
