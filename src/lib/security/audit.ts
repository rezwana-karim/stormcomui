/**
 * Enhanced Audit Logging Module
 * 
 * Provides structured audit logging with correlation IDs,
 * request metadata, and proper change tracking.
 * 
 * Integrates with existing AuditLog Prisma model.
 * 
 * @module security/audit
 */

import { randomUUID } from 'crypto';
import { headers } from 'next/headers';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/**
 * Audit action types
 */
export type AuditAction = 
  | 'CREATE'
  | 'UPDATE'
  | 'DELETE'
  | 'VIEW'
  | 'EXPORT'
  | 'IMPORT'
  | 'LOGIN'
  | 'LOGOUT'
  | 'LOGIN_FAILED'
  | 'PERMISSION_DENIED'
  | 'ROLE_ASSIGNED'
  | 'ROLE_REMOVED'
  | 'PASSWORD_CHANGED'
  | 'PASSWORD_RESET'
  | 'SETTINGS_CHANGED'
  | 'BULK_UPDATE'
  | 'BULK_DELETE';

/**
 * Entity types for audit logging
 */
export type AuditEntityType =
  | 'User'
  | 'Store'
  | 'Product'
  | 'ProductVariant'
  | 'Order'
  | 'OrderItem'
  | 'Customer'
  | 'Category'
  | 'Brand'
  | 'Inventory'
  | 'DiscountCode'
  | 'Webhook'
  | 'StoreStaff'
  | 'CustomRole'
  | 'Settings'
  | 'PaymentAttempt'
  | 'Fulfillment';

/**
 * Audit context with request metadata
 */
export interface AuditContext {
  /** Unique ID for correlating related operations */
  correlationId: string;
  /** User ID performing the action */
  userId?: string;
  /** User's role at time of action */
  role?: string;
  /** Store context */
  storeId?: string;
  /** API endpoint called */
  endpoint?: string;
  /** HTTP method */
  method?: string;
  /** Client IP address */
  ipAddress?: string;
  /** User agent string */
  userAgent?: string;
  /** Timestamp */
  timestamp: Date;
}

/**
 * Audit log entry
 */
export interface AuditEntry {
  /** Entity type being audited */
  entityType: AuditEntityType;
  /** Entity ID */
  entityId: string;
  /** Action performed */
  action: AuditAction;
  /** Permission being checked (if applicable) */
  permission?: string;
  /** Whether permission was allowed */
  allowed?: boolean;
  /** Changes made (for UPDATE actions) */
  changes?: {
    before?: Record<string, unknown>;
    after?: Record<string, unknown>;
  };
  /** Additional metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Create audit context from current request
 */
export async function createAuditContext(): Promise<AuditContext> {
  const headersList = await headers();
  const session = await getServerSession(authOptions);
  
  // Determine user's role (prefer store role, then org role)
  const userRole = session?.user?.storeRole ?? session?.user?.organizationRole;
  
  return {
    correlationId: headersList.get('x-correlation-id') ?? randomUUID(),
    userId: session?.user?.id,
    role: userRole ?? undefined,
    storeId: headersList.get('x-store-id') ?? session?.user?.storeId ?? undefined,
    endpoint: headersList.get('x-pathname') ?? undefined,
    method: headersList.get('x-method') ?? undefined,
    ipAddress: headersList.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 
               headersList.get('x-real-ip') ?? undefined,
    userAgent: headersList.get('user-agent') ?? undefined,
    timestamp: new Date(),
  };
}

/**
 * Log an audit entry
 * 
 * Writes to the AuditLog database table with full context.
 * Runs in background to not block the main request.
 * 
 * @example
 * await logAudit({
 *   entityType: 'Product',
 *   entityId: productId,
 *   action: 'UPDATE',
 *   changes: { before: oldProduct, after: newProduct },
 * });
 */
export async function logAudit(
  entry: AuditEntry,
  context?: Partial<AuditContext>
): Promise<void> {
  try {
    const auditContext = context?.correlationId 
      ? { ...await createAuditContext(), ...context }
      : await createAuditContext();
    
    await prisma.auditLog.create({
      data: {
        storeId: auditContext.storeId,
        userId: auditContext.userId,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId,
        permission: entry.permission,
        role: auditContext.role,
        allowed: entry.allowed !== undefined ? (entry.allowed ? 1 : 0) : null,
        endpoint: auditContext.endpoint,
        method: auditContext.method,
        ipAddress: auditContext.ipAddress,
        userAgent: auditContext.userAgent,
        changes: entry.changes ? JSON.stringify({
          ...entry.changes,
          correlationId: auditContext.correlationId,
          ...entry.metadata,
        }) : null,
      },
    });
  } catch (error) {
    // Log to console but don't fail the main operation
    console.error('[Audit] Failed to write audit log:', error);
  }
}

/**
 * Log a permission check
 */
export async function logPermissionCheck(
  permission: string,
  entityType: AuditEntityType,
  entityId: string,
  allowed: boolean,
  context?: Partial<AuditContext>
): Promise<void> {
  await logAudit({
    entityType,
    entityId,
    action: allowed ? 'VIEW' : 'PERMISSION_DENIED',
    permission,
    allowed,
  }, context);
}

/**
 * Log an authentication event
 */
export async function logAuthEvent(
  action: 'LOGIN' | 'LOGOUT' | 'LOGIN_FAILED' | 'PASSWORD_CHANGED' | 'PASSWORD_RESET',
  userId: string,
  metadata?: Record<string, unknown>
): Promise<void> {
  await logAudit({
    entityType: 'User',
    entityId: userId,
    action,
    metadata,
  });
}

/**
 * Sensitive fields to redact from audit logs
 */
const SENSITIVE_FIELDS = new Set([
  'password',
  'passwordHash',
  'secret',
  'token',
  'apiKey',
  'accessToken',
  'refreshToken',
  'creditCard',
  'cardNumber',
  'cvv',
  'ssn',
  'socialSecurityNumber',
]);

/**
 * Sanitize data for audit logging
 * 
 * Removes sensitive fields and truncates large values.
 */
export function sanitizeForAudit(
  data: Record<string, unknown> | null | undefined
): Record<string, unknown> | null {
  if (!data) return null;
  
  const sanitized: Record<string, unknown> = {};
  
  for (const [key, value] of Object.entries(data)) {
    // Redact sensitive fields
    if (SENSITIVE_FIELDS.has(key.toLowerCase())) {
      sanitized[key] = '[REDACTED]';
      continue;
    }
    
    // Truncate long strings
    if (typeof value === 'string' && value.length > 1000) {
      sanitized[key] = value.substring(0, 1000) + '...[truncated]';
      continue;
    }
    
    // Recursively sanitize nested objects
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      sanitized[key] = sanitizeForAudit(value as Record<string, unknown>);
      continue;
    }
    
    // Truncate long arrays
    if (Array.isArray(value) && value.length > 10) {
      sanitized[key] = [...value.slice(0, 10), `...[${value.length - 10} more items]`];
      continue;
    }
    
    sanitized[key] = value;
  }
  
  return sanitized;
}

/**
 * Calculate diff between two objects
 * 
 * Returns only the fields that changed.
 */
export function calculateDiff(
  before: Record<string, unknown>,
  after: Record<string, unknown>
): Record<string, { old: unknown; new: unknown }> {
  const diff: Record<string, { old: unknown; new: unknown }> = {};
  
  // Check all keys in after
  for (const key of Object.keys(after)) {
    const beforeValue = before[key];
    const afterValue = after[key];
    
    // Skip if values are equal
    if (JSON.stringify(beforeValue) === JSON.stringify(afterValue)) {
      continue;
    }
    
    diff[key] = {
      old: beforeValue,
      new: afterValue,
    };
  }
  
  // Check for deleted keys
  for (const key of Object.keys(before)) {
    if (!(key in after)) {
      diff[key] = {
        old: before[key],
        new: undefined,
      };
    }
  }
  
  return diff;
}

/**
 * Audit wrapper for entity mutations
 * 
 * Automatically logs CREATE, UPDATE, DELETE operations.
 * 
 * @example
 * const result = await withAudit(
 *   'Product',
 *   productId,
 *   'UPDATE',
 *   async () => prisma.Product.update({ where: { id: productId }, data }),
 *   { before: existingProduct }
 * );
 */
export async function withAudit<T extends Record<string, unknown>>(
  entityType: AuditEntityType,
  entityId: string,
  action: AuditAction,
  operation: () => Promise<T>,
  options?: {
    before?: Record<string, unknown>;
    metadata?: Record<string, unknown>;
    context?: Partial<AuditContext>;
  }
): Promise<T> {
  const result = await operation();
  
  // Build changes based on action type
  const changes: AuditEntry['changes'] = {};
  
  if (options?.before) {
    const sanitized = sanitizeForAudit(options.before);
    if (sanitized) changes.before = sanitized;
  }
  
  if (action !== 'DELETE' && result) {
    const sanitized = sanitizeForAudit(result);
    if (sanitized) changes.after = sanitized;
  }
  
  // Log in background
  logAudit({
    entityType,
    entityId: entityId || (result as Record<string, string>).id || 'unknown',
    action,
    changes: Object.keys(changes).length > 0 ? changes : undefined,
    metadata: options?.metadata,
  }, options?.context).catch(console.error);
  
  return result;
}

/**
 * Bulk audit logger for batch operations
 */
export async function logBulkAudit(
  entityType: AuditEntityType,
  entityIds: string[],
  action: 'BULK_UPDATE' | 'BULK_DELETE',
  metadata?: Record<string, unknown>
): Promise<void> {
  await logAudit({
    entityType,
    entityId: entityIds.join(','),
    action,
    metadata: {
      ...metadata,
      affectedCount: entityIds.length,
      entityIds,
    },
  });
}

/**
 * Get correlation ID for the current request
 * 
 * Creates a new one if none exists.
 */
export async function getCorrelationId(): Promise<string> {
  const headersList = await headers();
  return headersList.get('x-correlation-id') ?? randomUUID();
}

