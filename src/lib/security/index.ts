/**
 * Security Module
 * 
 * Centralized exports for security utilities including
 * CSRF protection, rate limiting, and audit logging.
 * 
 * @module security
 */

// CSRF Protection
export {
  generateCSRFToken,
  getOrCreateCSRFToken,
  validateCSRFToken,
  extractCSRFToken,
  requireCSRFToken,
  regenerateCSRFToken,
  getCSRFTokenForClient,
  withCSRFProtection,
  withCSRFAction,
  CSRFValidationError,
} from './csrf';

// Rate Limiting
export {
  checkRateLimit,
  requireRateLimit,
  getClientIdentifier,
  getRateLimitHeaders,
  withRateLimit,
  withRateLimitAction,
  checkMultipleRateLimits,
  RateLimitError,
  RATE_LIMITS,
} from './rate-limit';

// Audit Logging
export {
  logAudit,
  logAuthEvent,
  logPermissionCheck,
  logBulkAudit,
  createAuditContext,
  getCorrelationId,
  sanitizeForAudit,
  calculateDiff,
  withAudit,
  type AuditAction,
  type AuditEntityType,
  type AuditContext,
  type AuditEntry,
} from './audit';

