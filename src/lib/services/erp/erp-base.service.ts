/**
 * ErpBaseService - Base service for all ERP modules
 * Extends BaseService with transaction support and ERP-specific utilities
 * 
 * @module ErpBaseService
 */

import { prisma } from '@/lib/prisma';
import { BaseService } from '@/lib/services/base.service';
import type { Prisma } from '@prisma/client';

/**
 * Transaction options for Prisma transactions
 */
export interface TransactionOptions {
  /**
   * Transaction isolation level
   * - RepeatableRead: Default, good balance of consistency and performance
   * - Serializable: Use for critical financial operations (GL posting, payments)
   * - ReadCommitted: Use for read-heavy operations where stale reads are acceptable
   */
  isolationLevel?: 'ReadCommitted' | 'RepeatableRead' | 'Serializable';
  
  /**
   * Maximum time to wait for a transaction slot (ms)
   * @default 5000
   */
  maxWait?: number;
  
  /**
   * Maximum time a transaction can run (ms)
   * @default 10000
   */
  timeout?: number;
}

/**
 * Base service class for ERP modules
 * Provides transaction support with configurable isolation levels
 * 
 * @abstract
 * @extends BaseService
 */
export abstract class ErpBaseService extends BaseService {
  protected prisma = prisma;

  protected constructor(serviceName: string) {
    super(serviceName);
  }

  /**
   * Execute operations within a Prisma transaction
   * 
   * @template T - Return type of the transaction
   * @param fn - Transaction callback function
   * @param options - Transaction options (isolation level, timeouts)
   * @returns Promise resolving to the transaction result
   * 
   * @example
   * ```typescript
   * // Default RepeatableRead isolation
   * const result = await this.executeInTransaction(async (tx) => {
   *   const item = await tx.erpItem.create({ data: itemData });
   *   const ledger = await tx.erpInventoryLedger.create({ data: ledgerData });
   *   return { item, ledger };
   * });
   * 
   * // Serializable for critical financial operations
   * const journal = await this.executeInTransaction(
   *   async (tx) => {
   *     return await tx.erpGLJournal.create({ data: journalData });
   *   },
   *   { isolationLevel: 'Serializable' }
   * );
   * ```
   */
  protected async executeInTransaction<T>(
    fn: (tx: Prisma.TransactionClient) => Promise<T>,
    options?: TransactionOptions
  ): Promise<T> {
    const {
      isolationLevel = 'RepeatableRead',
      maxWait = 5000,
      timeout = 10000,
    } = options ?? {};

    this.logger.debug('Starting transaction', { isolationLevel, maxWait, timeout });

    try {
      const result = await this.prisma.$transaction(fn, {
        isolationLevel,
        maxWait,
        timeout,
      });
      
      this.logger.debug('Transaction completed successfully');
      return result;
    } catch (error) {
      this.logger.error('Transaction failed', error);
      throw error;
    }
  }

  /**
   * Execute multiple operations in a transaction with automatic rollback on error
   * 
   * @template T - Return type
   * @param operation - Operation name for logging
   * @param fn - Transaction callback
   * @param options - Transaction options
   * @returns Promise resolving to the result
   */
  protected async executeWithTransaction<T>(
    operation: string,
    fn: (tx: Prisma.TransactionClient) => Promise<T>,
    options?: TransactionOptions
  ): Promise<T> {
    return this.executeWithErrorHandling(operation, async () => {
      return this.executeInTransaction(fn, options);
    });
  }
}
