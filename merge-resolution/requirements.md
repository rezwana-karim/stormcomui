# Requirements: PR 211 Merge Conflict Resolution

## Overview
Resolve merge conflicts between `susmoycupon` branch (PR 211) and `main` branch to enable coupon functionality while preserving architectural improvements from main.

## Functional Requirements (EARS Format)

### R1: Middleware File Handling
**WHEN** the merge is executed, **THE SYSTEM SHALL** use the main branch's proxy.ts file structure with default export.

**Acceptance Criteria**:
- middleware.ts is deleted from susmoycupon branch after merge
- proxy.ts from main branch is preserved
- All routing functionality remains intact
- Edge Runtime logging guards are preserved

### R2: Guest Checkout Pathao Access
**WHEN** a guest user accesses the Pathao cities API with organizationId, **THE SYSTEM SHALL** allow the request without authentication.

**WHEN** an authenticated user accesses the Pathao cities API, **THE SYSTEM SHALL** verify membership or super admin status.

**Acceptance Criteria**:
- Guest users can fetch cities for coupon validation at checkout
- Authenticated users still require membership verification
- Security comment explains the guest access exception
- Rate limiting protects against abuse

### R3: Order Number Generation
**WHEN** creating a new order, **THE SYSTEM SHALL** generate a unique order number using format ORD-YYYYMMDD-XXXX.

**IF** a duplicate order number is generated, **THEN THE SYSTEM SHALL** return a 409 Conflict error.

**Acceptance Criteria**:
- Simple single-attempt generation (no retry loop)
- Database unique constraint handles duplicates
- 409 error response for conflicts
- Collision probability documented in comment

### R4: Checkout Page Coupon Integration
**WHEN** a user views the checkout page, **THE SYSTEM SHALL** display a coupon code input field.

**WHEN** a user applies a valid coupon, **THE SYSTEM SHALL** calculate and display the discount amount.

**WHEN** a user completes an order, **THE SYSTEM SHALL** prevent the empty cart redirect.

**Acceptance Criteria**:
- Coupon state management (code, applied coupon, validation status)
- Coupon UI section with apply/remove buttons
- storeData includes both organizationId and id fields
- isOrderCompleted state prevents redirect loop
- Error handling from main branch is preserved
- All TypeScript types are correct

## Non-Functional Requirements

### NFR1: Code Quality
- WHEN conflicts are resolved, THE SYSTEM SHALL pass TypeScript type checking with 0 errors.
- WHEN conflicts are resolved, THE SYSTEM SHALL pass ESLint validation with 0 errors.
- WHEN conflicts are resolved, THE SYSTEM SHALL build successfully.

### NFR2: Backwards Compatibility
- THE SYSTEM SHALL maintain all existing order creation functionality.
- THE SYSTEM SHALL maintain all existing checkout flow functionality.
- THE SYSTEM SHALL maintain all existing Pathao integration functionality.

### NFR3: Security
- THE SYSTEM SHALL not introduce new security vulnerabilities.
- THE SYSTEM SHALL maintain rate limiting on all public endpoints.
- THE SYSTEM SHALL validate all user inputs.
- THE SYSTEM SHALL document any security trade-offs.

## Out of Scope
- Database schema changes (no migrations needed)
- Test suite additions (repository has no tests)
- Performance optimizations beyond conflict resolution
- New feature additions beyond coupon functionality

## Dependencies
- Both susmoycupon and main branches must be fetched
- Git working tree must be clean before merge
- Node.js 20+ and npm must be installed
- All environment variables from .env.local must be configured

## Success Criteria
1. ✅ All 4 conflicts resolved without data loss
2. ✅ TypeScript compilation succeeds
3. ✅ ESLint validation succeeds
4. ✅ Production build succeeds
5. ✅ Dev server starts without errors
6. ✅ Manual checkout flow test passes (with and without coupon)
7. ✅ No new security vulnerabilities introduced
8. ✅ All coupon-related features from PR 211 are functional
9. ✅ All main branch improvements are preserved
