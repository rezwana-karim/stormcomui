/**
 * InventoryLedgerService - Manages immutable inventory ledger entries
 * Implements append-only pattern for inventory transactions
 * 
 * @module InventoryLedgerService
 */

import { ErpBaseService } from './erp-base.service';
import type { 
  ErpInventoryLedger, 
  ErpStockBalance,
  ErpInventoryTransactionType,
  ErpLotStatus
} from '@prisma/client';

/**
 * Parameters for creating a ledger entry
 */
export interface CreateLedgerEntryParams {
  organizationId: string;
  itemId: string;
  lotId: string;
  warehouseId: string;
  locationId: string | null;
  transactionType: ErpInventoryTransactionType;
  quantityDelta: number;
  unitCost: number;
  sourceType: string;
  sourceId: string;
  userId: string;
  notes?: string;
}

/**
 * Parameters for querying stock balance
 */
export interface StockBalanceQuery {
  organizationId: string;
  itemId?: string;
  lotId?: string;
  warehouseId?: string;
  locationId?: string;
  status?: ErpLotStatus;
}

/**
 * Parameters for querying ledger history
 */
export interface LedgerHistoryQuery {
  organizationId: string;
  itemId?: string;
  lotId?: string;
  warehouseId?: string;
  sourceType?: string;
  sourceId?: string;
  startDate?: Date;
  endDate?: Date;
  page?: number;
  perPage?: number;
}

/**
 * InventoryLedgerService manages immutable inventory transactions
 * All entries are append-only; corrections use reversal entries
 */
export class InventoryLedgerService extends ErpBaseService {
  private static instance: InventoryLedgerService;

  private constructor() {
    super('InventoryLedgerService');
  }

  /**
   * Get singleton instance
   */
  static getInstance(): InventoryLedgerService {
    if (!InventoryLedgerService.instance) {
      InventoryLedgerService.instance = new InventoryLedgerService();
    }
    return InventoryLedgerService.instance;
  }

  /**
   * Create a new ledger entry (append-only)
   * Never update or delete existing entries; use reverseEntry() for corrections
   * 
   * @param data - Ledger entry parameters
   * @returns Created ledger entry
   * 
   * @example
   * ```typescript
   * const entry = await ledgerService.createLedgerEntry({
   *   organizationId: 'org_123',
   *   itemId: 'item_456',
   *   lotId: 'lot_789',
   *   warehouseId: 'wh_001',
   *   locationId: 'loc_A1',
   *   transactionType: 'RECEIPT',
   *   quantityDelta: 100,
   *   unitCost: 15.50,
   *   sourceType: 'GRN',
   *   sourceId: 'grn_123',
   *   userId: 'user_001',
   *   notes: 'Received from supplier'
   * });
   * ```
   */
  async createLedgerEntry(data: CreateLedgerEntryParams): Promise<ErpInventoryLedger> {
    return this.executeWithErrorHandling('createLedgerEntry', async () => {
      this.validateRequired(data, [
        'organizationId',
        'itemId',
        'lotId',
        'warehouseId',
        'transactionType',
        'quantityDelta',
        'unitCost',
        'sourceType',
        'sourceId',
        'userId',
      ], 'Ledger entry');

      const totalValue = data.quantityDelta * data.unitCost;

      return await this.prisma.erpInventoryLedger.create({
        data: {
          organizationId: data.organizationId,
          itemId: data.itemId,
          lotId: data.lotId,
          warehouseId: data.warehouseId,
          locationId: data.locationId,
          transactionType: data.transactionType,
          quantityDelta: data.quantityDelta,
          unitCost: data.unitCost,
          totalValue,
          sourceType: data.sourceType,
          sourceId: data.sourceId,
          userId: data.userId,
          notes: data.notes,
          timestamp: new Date(),
        },
        include: {
          item: true,
          lot: true,
          warehouse: true,
          location: true,
        },
      });
    });
  }

  /**
   * Get current stock balance from materialized view
   * This provides optimized read performance for stock queries
   * 
   * @param params - Query parameters
   * @returns Array of stock balance records
   * 
   * @example
   * ```typescript
   * // Get all stock for an item
   * const balances = await ledgerService.getStockBalance({
   *   organizationId: 'org_123',
   *   itemId: 'item_456'
   * });
   * 
   * // Get stock for a specific lot in a warehouse
   * const lotBalance = await ledgerService.getStockBalance({
   *   organizationId: 'org_123',
   *   lotId: 'lot_789',
   *   warehouseId: 'wh_001',
   *   status: 'RELEASED'
   * });
   * ```
   */
  async getStockBalance(params: StockBalanceQuery): Promise<ErpStockBalance[]> {
    return this.executeWithErrorHandling('getStockBalance', async () => {
      const { organizationId, ...filters } = params;

      return await this.prisma.erpStockBalance.findMany({
        where: {
          organizationId,
          ...filters,
        },
        include: {
          item: true,
          lot: true,
          warehouse: true,
          location: true,
        },
        orderBy: [
          { item: { name: 'asc' } },
          { lot: { expiryDate: 'asc' } },
        ],
      });
    });
  }

  /**
   * Create reversal entry for corrections
   * Never modify existing entries; create opposing entries instead
   * 
   * @param originalEntryId - ID of the entry to reverse
   * @param userId - User performing the reversal
   * @param reason - Reason for reversal
   * @returns Created reversal entry
   * 
   * @example
   * ```typescript
   * const reversal = await ledgerService.reverseEntry(
   *   'entry_123',
   *   'user_001',
   *   'Incorrect quantity recorded'
   * );
   * ```
   */
  async reverseEntry(
    originalEntryId: string,
    userId: string,
    reason: string
  ): Promise<ErpInventoryLedger> {
    return this.executeWithErrorHandling('reverseEntry', async () => {
      const original = await this.prisma.erpInventoryLedger.findUnique({
        where: { id: originalEntryId },
      });

      if (!original) {
        throw new Error(`Original ledger entry not found: ${originalEntryId}`);
      }

      return await this.createLedgerEntry({
        organizationId: original.organizationId,
        itemId: original.itemId,
        lotId: original.lotId,
        warehouseId: original.warehouseId,
        locationId: original.locationId,
        transactionType: 'ADJUSTMENT',
        quantityDelta: -original.quantityDelta,
        unitCost: original.unitCost,
        sourceType: 'REVERSAL',
        sourceId: originalEntryId,
        userId,
        notes: `Reversal of ${originalEntryId}: ${reason}`,
      });
    });
  }

  /**
   * Get ledger history with pagination and filtering
   * Provides audit trail for inventory transactions
   * 
   * @param params - Query parameters
   * @returns Paginated ledger entries
   * 
   * @example
   * ```typescript
   * // Get all transactions for an item in date range
   * const history = await ledgerService.getLedgerHistory({
   *   organizationId: 'org_123',
   *   itemId: 'item_456',
   *   startDate: new Date('2024-01-01'),
   *   endDate: new Date('2024-12-31'),
   *   page: 1,
   *   perPage: 50
   * });
   * ```
   */
  async getLedgerHistory(params: LedgerHistoryQuery) {
    return this.executeWithErrorHandling('getLedgerHistory', async () => {
      const {
        organizationId,
        itemId,
        lotId,
        warehouseId,
        sourceType,
        sourceId,
        startDate,
        endDate,
        page = 1,
        perPage = 50,
      } = params;

      const { page: validPage, perPage: validPerPage } = 
        this.validatePagination(page, perPage);

      const where = {
        organizationId,
        ...(itemId && { itemId }),
        ...(lotId && { lotId }),
        ...(warehouseId && { warehouseId }),
        ...(sourceType && { sourceType }),
        ...(sourceId && { sourceId }),
        ...(startDate || endDate
          ? {
              timestamp: {
                ...(startDate && { gte: startDate }),
                ...(endDate && { lte: endDate }),
              },
            }
          : {}),
      };

      const [data, total] = await Promise.all([
        this.prisma.erpInventoryLedger.findMany({
          where,
          include: {
            item: true,
            lot: true,
            warehouse: true,
            location: true,
          },
          orderBy: { timestamp: 'desc' },
          skip: (validPage - 1) * validPerPage,
          take: validPerPage,
        }),
        this.prisma.erpInventoryLedger.count({ where }),
      ]);

      return this.createPaginatedResult(data, validPage, validPerPage, total);
    });
  }

  /**
   * Get total quantity for an item across all lots and warehouses
   * 
   * @param organizationId - Organization ID
   * @param itemId - Item ID
   * @returns Total quantity
   */
  async getTotalQuantity(organizationId: string, itemId: string): Promise<number> {
    return this.executeWithErrorHandling('getTotalQuantity', async () => {
      const balances = await this.prisma.erpStockBalance.findMany({
        where: {
          organizationId,
          itemId,
        },
        select: {
          quantity: true,
        },
      });

      return balances.reduce((sum, balance) => sum + balance.quantity, 0);
    });
  }
}
