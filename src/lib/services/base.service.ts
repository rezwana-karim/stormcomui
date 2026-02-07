/**
 * Base Service Class
 * Provides common patterns and utilities for service layer
 * Reduces code duplication across product, inventory, order services
 */

import { createLogger } from '@/lib/logger';

/**
 * Pagination result structure
 */
export interface PaginationResult<T> {
  data: T[];
  pagination: {
    page: number;
    perPage: number;
    total: number;
    totalPages: number;
  };
}

/**
 * Base filter options that all services can extend
 * @deprecated Import BaseFilters from @/lib/validation-utils instead
 * Kept for backwards compatibility
 */
export interface BaseFilters {
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

/**
 * Base Service class with common patterns
 */
export abstract class BaseService {
  protected logger;
  private static instances: Map<string, BaseService> = new Map();

  protected constructor(serviceName: string) {
    this.logger = createLogger(serviceName);
  }

  /**
   * Singleton pattern helper
   * Usage in child class: 
   *   static getInstance() { 
   *     return super.getSingletonInstance('ProductService', () => new ProductService()); 
   *   }
   */
  protected static getSingletonInstance<T extends BaseService>(
    key: string,
    factory: () => T
  ): T {
    if (!this.instances.has(key)) {
      this.instances.set(key, factory());
    }
    return this.instances.get(key) as T;
  }

  /**
   * Create pagination metadata
   */
  protected createPagination(page: number, perPage: number, total: number) {
    return {
      page,
      perPage,
      total,
      totalPages: Math.ceil(total / perPage),
    };
  }

  /**
   * Create paginated result
   */
  protected createPaginatedResult<T>(
    data: T[],
    page: number,
    perPage: number,
    total: number
  ): PaginationResult<T> {
    return {
      data,
      pagination: this.createPagination(page, perPage, total),
    };
  }

  /**
   * Validate pagination parameters
   */
  protected validatePagination(page?: number, perPage?: number) {
    const validPage = Math.max(1, page || 1);
    const validPerPage = Math.min(Math.max(1, perPage || 10), 100);
    return { page: validPage, perPage: validPerPage };
  }

  /**
   * Build sort order for Prisma
   */
  protected buildSortOrder<T extends string>(
    sortBy?: T,
    sortOrder: 'asc' | 'desc' = 'desc',
    defaultSort?: T
  ): { [key: string]: 'asc' | 'desc' } {
    const field = sortBy || defaultSort;
    if (!field) return {};
    return { [field]: sortOrder };
  }

  /**
   * Handle service errors consistently
   */
  protected handleError(operation: string, error: unknown): never {
    if (error instanceof Error) {
      this.logger.error(`${operation} failed`, error);
      throw error;
    }
    
    const errorMessage = `${operation} failed: ${String(error)}`;
    this.logger.error(errorMessage);
    throw new Error(errorMessage);
  }

  /**
   * Execute with error handling
   */
  protected async executeWithErrorHandling<T>(
    operation: string,
    fn: () => Promise<T>
  ): Promise<T> {
    try {
      this.logger.debug(`Starting ${operation}`);
      const result = await fn();
      this.logger.debug(`Completed ${operation}`);
      return result;
    } catch (error) {
      this.handleError(operation, error);
    }
  }

  /**
   * Validate required fields
   * Note: For more comprehensive validation, use validateRequired from @/lib/validation-utils
   * This method is kept for backwards compatibility and simple cases
   */
  protected validateRequired<T>(
    data: Partial<T>,
    requiredFields: (keyof T)[],
    entityName: string = 'Entity'
  ): void {
    const missing = requiredFields.filter((field) => {
      const value = data[field];
      return value === undefined || value === null;
    });
    
    if (missing.length > 0) {
      const message = `${entityName} validation failed: Missing required fields: ${missing.join(', ')}`;
      this.logger.warn(message);
      throw new Error(message);
    }
  }

  /**
   * Ensure slug is unique by appending number if needed
   */
  protected async ensureUniqueSlug(
    baseSlug: string,
    checkExists: (slug: string) => Promise<boolean>
  ): Promise<string> {
    let slug = baseSlug;
    let counter = 1;

    while (await checkExists(slug)) {
      slug = `${baseSlug}-${counter}`;
      counter++;
    }

    return slug;
  }

  /**
   * Generate slug from name
   * Note: Prefer using generateSlug from @/lib/validation-utils for consistency
   * This method is kept for convenience in service classes
   */
  protected generateSlug(name: string): string {
    return name
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  /**
   * Safe JSON parse with fallback
   */
  protected safeJsonParse<T>(json: string | null | undefined, fallback: T): T {
    if (!json) return fallback;
    
    try {
      return JSON.parse(json) as T;
    } catch (error) {
      this.logger.warn('Failed to parse JSON', { json, error });
      return fallback;
    }
  }

  /**
   * Safe JSON stringify
   */
  protected safeJsonStringify(data: unknown, fallback: string = '{}'): string {
    try {
      return JSON.stringify(data);
    } catch (error) {
      this.logger.warn('Failed to stringify JSON', { error });
      return fallback;
    }
  }
}

