# Storefront Draft/Publish API Documentation

## Table of Contents
- [Overview](#overview)
- [Authentication & Permissions](#authentication--permissions)
- [Rate Limiting](#rate-limiting)
- [Endpoints](#endpoints)
  - [Draft Management](#draft-management)
  - [Publish Workflow](#publish-workflow)
  - [Preview API](#preview-api)
- [Error Handling](#error-handling)
- [Examples](#examples)

---

## Overview

The Storefront Draft/Publish API provides a safe workflow for previewing and publishing storefront configuration changes. It follows a draft → preview → publish pattern to prevent accidental live changes.

**Key Features**:
- ✅ Safe preview of changes before publishing
- ✅ Auto-save with version tracking
- ✅ Atomic publish with rollback safety
- ✅ Multi-tenant isolation (by store and organization)
- ✅ Redis caching for performance (5-minute TTL)
- ✅ Audit logging for all mutations
- ✅ Rate limiting (50 drafts/min, 10 publishes/min)

**Base URL**: `https://your-domain.com/api/stores/{storeId}/storefront`

---

## Authentication & Permissions

All endpoints require authentication via NextAuth session cookie.

### Required Headers
```
Cookie: next-auth.session-token=<session-token>
Content-Type: application/json
```

### Permission Matrix

| Endpoint | OWNER | STORE_ADMIN | CONTENT_MANAGER |
|----------|-------|-------------|-----------------|
| GET /draft | ✅ | ✅ | ✅ |
| POST /draft | ✅ | ✅ | ✅ |
| DELETE /draft | ✅ | ✅ | ✅ |
| POST /publish | ✅ | ✅ | ❌ |
| GET /preview | ✅ | ✅ | ✅ |

**Notes**:
- `CONTENT_MANAGER` can create and preview drafts but cannot publish
- `OWNER` and `STORE_ADMIN` have full access to all endpoints
- Multi-tenant isolation: Users can only access stores in their organization

---

## Rate Limiting

Rate limits are enforced per user per store using a sliding window counter.

| Endpoint | Limit | Window | Status Code |
|----------|-------|--------|-------------|
| POST /draft | 50 requests | 60 seconds | 429 |
| POST /publish | 10 requests | 60 seconds | 429 |
| Other endpoints | None | - | - |

**Rate Limit Response**:
```json
{
  "error": "Rate limit exceeded. Maximum 50 draft saves per minute."
}
```

---

## Endpoints

### Draft Management

#### GET /api/stores/{storeId}/storefront/draft

Retrieve the latest draft configuration for a store.

**Path Parameters**:
- `storeId` (string, required): Store ID (CUID format)

**Response** (200 OK):
```json
{
  "draft": {
    "id": "clh1234567890abcdef",
    "storeId": "clh0987654321fedcba",
    "configJson": "{...storefront config...}",
    "status": "DRAFT",
    "version": 3,
    "createdBy": "user123",
    "createdAt": "2025-12-16T10:30:00.000Z",
    "updatedAt": "2025-12-16T10:35:00.000Z",
    "description": "Updated hero section"
  }
}
```

**Response** (404 Not Found):
```json
{
  "message": "No draft found for this store"
}
```

**Errors**:
- `401 Unauthorized`: Not logged in
- `403 Forbidden`: No permission for store
- `404 Not Found`: Store or draft not found

---

#### POST /api/stores/{storeId}/storefront/draft

Create or update a draft configuration.

**Path Parameters**:
- `storeId` (string, required): Store ID

**Request Body**:
```json
{
  "configJson": "{...storefront config...}",
  "description": "Updated hero section and colors"
}
```

**Fields**:
- `configJson` (string, required): JSON-stringified StorefrontConfig object
- `description` (string, optional): Human-readable change description (max 500 chars)

**Response** (200 OK):
```json
{
  "success": true,
  "message": "Draft saved successfully",
  "draft": {
    "id": "clh1234567890abcdef",
    "version": 4,
    "updatedAt": "2025-12-16T10:40:00.000Z"
  }
}
```

**Response** (201 Created) - First draft:
```json
{
  "success": true,
  "message": "Draft created successfully",
  "draft": {
    "id": "clh1234567890abcdef",
    "version": 1,
    "createdAt": "2025-12-16T10:30:00.000Z"
  }
}
```

**Errors**:
- `401 Unauthorized`: Not logged in
- `403 Forbidden`: No permission for store
- `404 Not Found`: Store not found
- `429 Too Many Requests`: Rate limit exceeded (50/min)
- `500 Internal Server Error`: Database or validation error

---

#### DELETE /api/stores/{storeId}/storefront/draft

Discard the current draft and revert to the published configuration.

**Path Parameters**:
- `storeId` (string, required): Store ID

**Response** (200 OK):
```json
{
  "success": true,
  "message": "Draft discarded successfully"
}
```

**Response** (404 Not Found):
```json
{
  "error": "No draft found to discard"
}
```

**Errors**:
- `401 Unauthorized`: Not logged in
- `403 Forbidden`: No permission for store
- `404 Not Found`: Store or draft not found

---

### Publish Workflow

#### POST /api/stores/{storeId}/storefront/publish

Atomically publish the latest draft to the live storefront.

**Path Parameters**:
- `storeId` (string, required): Store ID

**Request Body**: None (uses latest draft automatically)

**Response** (200 OK):
```json
{
  "success": true,
  "message": "Storefront published successfully",
  "publishedAt": "2025-12-16T10:45:00.000Z",
  "configVersion": 12
}
```

**Errors**:
- `401 Unauthorized`: Not logged in
- `403 Forbidden`: User is CONTENT_MANAGER (cannot publish) or no store access
- `404 Not Found`: Store or draft not found
- `429 Too Many Requests`: Rate limit exceeded (10/min)
- `500 Internal Server Error`: Transaction failure

**Side Effects**:
1. Updates `Store.storefrontConfig` with draft content
2. Marks draft as `PUBLISHED` (status + publishedAt + publishedBy)
3. Increments `Store.configVersion`
4. Creates audit log entry
5. Invalidates Redis cache (all keys)
6. Warms cache with new config
7. Revalidates Next.js paths (`/store/{slug}`, dashboard)

**Atomicity**: Uses Prisma transaction - either all changes succeed or none do.

---

### Preview API

#### GET /api/stores/{storeId}/storefront/preview

Preview the current draft or published configuration without publishing.

**Path Parameters**:
- `storeId` (string, required): Store ID

**Response** (200 OK) - Draft exists:
```json
{
  "store": {
    "id": "clh0987654321fedcba",
    "name": "My Store",
    "slug": "my-store",
    "subdomain": "mystore"
  },
  "config": {
    "version": 1,
    "theme": { ... },
    "hero": { ... },
    "featuredProducts": { ... }
  },
  "preview": {
    "isDraft": true,
    "draftId": "clh1234567890abcdef",
    "version": 4,
    "lastUpdated": "2025-12-16T10:40:00.000Z"
  }
}
```

**Response** (200 OK) - No draft (shows published):
```json
{
  "store": { ... },
  "config": { ... },
  "preview": {
    "isDraft": false,
    "message": "Showing published configuration"
  }
}
```

**Errors**:
- `401 Unauthorized`: Not logged in
- `403 Forbidden`: No permission for store
- `404 Not Found`: Store not found

**Notes**:
- No rate limiting (read-only operation)
- Does not mutate database
- Returns draft if exists, otherwise published config
- Use this for preview iframe/modal in UI

---

## Error Handling

### Standard Error Response Format
```json
{
  "error": "Error message describing what went wrong"
}
```

### HTTP Status Codes
- `200 OK`: Success
- `201 Created`: Resource created
- `400 Bad Request`: Invalid input
- `401 Unauthorized`: Authentication required
- `403 Forbidden`: Insufficient permissions
- `404 Not Found`: Resource not found
- `429 Too Many Requests`: Rate limit exceeded
- `500 Internal Server Error`: Server/database error

### Common Error Messages
```json
// Authentication
{ "error": "Unauthorized" }

// Permissions
{ "error": "Forbidden: You do not have permission to manage this store" }
{ "error": "Forbidden: Only OWNER and STORE_ADMIN can publish storefronts" }

// Rate Limiting
{ "error": "Rate limit exceeded. Maximum 50 draft saves per minute." }
{ "error": "Rate limit exceeded. Maximum 10 publishes per minute." }

// Not Found
{ "error": "Store not found" }
{ "error": "No draft found to discard" }
{ "message": "No draft found for this store" }

// Server Errors
{ "error": "Failed to save draft configuration" }
{ "error": "Failed to publish storefront configuration" }
```

---

## Examples

### Example 1: Complete Draft → Publish Workflow

```bash
# Step 1: Get current draft (or 404 if none)
curl -X GET \
  https://your-domain.com/api/stores/clh0987654321fedcba/storefront/draft \
  -H "Cookie: next-auth.session-token=YOUR_SESSION_TOKEN" \
  -H "Content-Type: application/json"

# Step 2: Save draft with updated config
curl -X POST \
  https://your-domain.com/api/stores/clh0987654321fedcba/storefront/draft \
  -H "Cookie: next-auth.session-token=YOUR_SESSION_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "configJson": "{\"version\":1,\"theme\":{\"templateId\":\"modern\",\"colors\":{\"primary\":\"#3b82f6\"}}}",
    "description": "Changed primary color to blue"
  }'

# Step 3: Preview draft (optional)
curl -X GET \
  https://your-domain.com/api/stores/clh0987654321fedcba/storefront/preview \
  -H "Cookie: next-auth.session-token=YOUR_SESSION_TOKEN"

# Step 4: Publish draft
curl -X POST \
  https://your-domain.com/api/stores/clh0987654321fedcba/storefront/publish \
  -H "Cookie: next-auth.session-token=YOUR_SESSION_TOKEN" \
  -H "Content-Type: application/json"

# Step 5: Verify published config
curl -X GET \
  https://your-domain.com/api/stores/clh0987654321fedcba/storefront \
  -H "Cookie: next-auth.session-token=YOUR_SESSION_TOKEN"
```

---

### Example 2: TypeScript/JavaScript Fetch

```typescript
// Get draft
async function getDraft(storeId: string) {
  const response = await fetch(`/api/stores/${storeId}/storefront/draft`, {
    credentials: 'include', // Include session cookie
  });
  
  if (response.ok) {
    return await response.json();
  }
  
  if (response.status === 404) {
    console.log('No draft exists yet');
    return null;
  }
  
  throw new Error(`Failed to get draft: ${response.statusText}`);
}

// Save draft
async function saveDraft(storeId: string, config: StorefrontConfig, description?: string) {
  const response = await fetch(`/api/stores/${storeId}/storefront/draft`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      configJson: JSON.stringify(config),
      description,
    }),
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to save draft');
  }
  
  return await response.json();
}

// Publish draft
async function publishDraft(storeId: string) {
  const response = await fetch(`/api/stores/${storeId}/storefront/publish`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
  });
  
  if (!response.ok) {
    const error = await response.json();
    
    if (response.status === 429) {
      throw new Error('Publishing too fast. Please wait a minute.');
    }
    
    if (response.status === 403) {
      throw new Error('You do not have permission to publish. Contact store admin.');
    }
    
    throw new Error(error.error || 'Failed to publish');
  }
  
  return await response.json();
}

// Discard draft
async function discardDraft(storeId: string) {
  const response = await fetch(`/api/stores/${storeId}/storefront/draft`, {
    method: 'DELETE',
    credentials: 'include',
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to discard draft');
  }
  
  return await response.json();
}

// Preview draft or published config
async function previewStorefront(storeId: string) {
  const response = await fetch(`/api/stores/${storeId}/storefront/preview`, {
    credentials: 'include',
  });
  
  if (!response.ok) {
    throw new Error(`Failed to load preview: ${response.statusText}`);
  }
  
  return await response.json();
}
```

---

### Example 3: Auto-Save Pattern (React)

```tsx
import { useEffect, useRef, useState } from 'react';

function StorefrontEditor({ storeId }: { storeId: string }) {
  const [config, setConfig] = useState<StorefrontConfig | null>(null);
  const [hasChanges, setHasChanges] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const saveTimeoutRef = useRef<NodeJS.Timeout>();

  // Auto-save when config changes (3-second debounce)
  useEffect(() => {
    if (!hasChanges || !config) return;

    // Clear existing timeout
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    // Set new timeout for auto-save
    saveTimeoutRef.current = setTimeout(async () => {
      try {
        await saveDraft(storeId, config, 'Auto-saved');
        setHasChanges(false);
        setLastSaved(new Date());
      } catch (error) {
        console.error('Auto-save failed:', error);
      }
    }, 3000);

    // Cleanup on unmount
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, [config, hasChanges, storeId]);

  const handleChange = (newConfig: StorefrontConfig) => {
    setConfig(newConfig);
    setHasChanges(true);
  };

  return (
    <div>
      {/* Editor UI */}
      {lastSaved && (
        <p className="text-sm text-muted-foreground">
          Last saved: {lastSaved.toLocaleTimeString()}
        </p>
      )}
    </div>
  );
}
```

---

### Example 4: Publish with Confirmation

```tsx
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { useState } from 'react';

function PublishButton({ storeId, onPublish }: { storeId: string; onPublish: () => void }) {
  const [showConfirm, setShowConfirm] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);

  const handlePublish = async () => {
    setIsPublishing(true);
    try {
      await publishDraft(storeId);
      setShowConfirm(false);
      onPublish();
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Failed to publish');
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <>
      <Button onClick={() => setShowConfirm(true)} variant="default">
        Publish Changes
      </Button>

      <AlertDialog open={showConfirm} onOpenChange={setShowConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Publish Storefront Changes?</AlertDialogTitle>
            <AlertDialogDescription>
              This will make your changes visible to all customers. This action cannot be undone,
              but you can always create a new draft to revert changes.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPublishing}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handlePublish} disabled={isPublishing}>
              {isPublishing ? 'Publishing...' : 'Publish'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
```

---

## Caching Behavior

### Redis Cache Strategy
- **TTL**: 5 minutes for storefront config
- **Keys**: `storefront:id:{storeId}`, `storefront:slug:{slug}`, `storefront:subdomain:{subdomain}`
- **Invalidation**: On publish (all 3 keys deleted)
- **Warming**: After publish (preload cache for first visitor)
- **Fallback**: If Redis unavailable, serves from PostgreSQL

### Next.js Revalidation
- **Paths**: `/store/{slug}`, `/dashboard/stores/{storeId}/appearance`
- **Trigger**: After successful publish
- **Method**: `revalidatePath()` (Next.js 16 compatible)

### Cache Hit Rates
- **Expected**: ~95% for storefront reads after warmup
- **Monitoring**: Console logs show `[Cache HIT]`, `[Cache MISS]`, `[Cache INVALIDATE]`

---

## Audit Logging

All draft and publish operations are logged to the `AuditLog` table.

**Logged Events**:
- `CREATE` - Draft created for first time
- `UPDATE` - Draft updated (auto-save or manual)
- `DELETE` - Draft discarded
- `UPDATE` (publish) - Draft published to live

**Audit Log Fields**:
```typescript
{
  userId: string,           // Who performed the action
  organizationId: string,   // Which organization
  action: 'CREATE' | 'UPDATE' | 'DELETE',
  entityId: string,         // Draft ID or Store ID
  details: string,          // JSON with action metadata
  createdAt: Date
}
```

**Example Details JSON**:
```json
{
  "action": "storefront_published",
  "draftVersion": 4,
  "newConfigVersion": 12
}
```

---

## Best Practices

### For UI Developers
1. **Always show draft status** (isDraft badge with version)
2. **Implement auto-save** with 3-second debounce
3. **Show last saved timestamp** for user confidence
4. **Confirm before publish** (use AlertDialog)
5. **Handle rate limit errors** gracefully (show countdown timer)
6. **Disable publish for CONTENT_MANAGER** role

### For API Consumers
1. **Use preview endpoint** for iframe/preview modal
2. **Check draft existence** before showing "Discard" button
3. **Poll draft GET** to detect concurrent edits (websockets planned)
4. **Retry on 429** with exponential backoff
5. **Cache session token** for credential reuse

### For System Administrators
1. **Monitor Redis health** using `checkRedisHealth()`
2. **Set up alerts** for cache miss rate >20%
3. **Review audit logs** for suspicious publish patterns
4. **Adjust rate limits** based on usage patterns
5. **Backup PostgreSQL** (drafts stored there, not Redis)

---

## Troubleshooting

### Draft Not Saving
**Symptom**: POST /draft returns 500  
**Causes**:
- Invalid JSON in `configJson` field
- Rate limit exceeded (429)
- Database connection issue
- Missing required fields in config

**Solution**:
```bash
# Check validation
curl -X POST .../draft -d '{"configJson": "INVALID_JSON"}'
# Response: { "error": "Invalid configuration data" }

# Check rate limit
curl -X POST .../draft  # If 429, wait 60 seconds
```

### Publish Fails Silently
**Symptom**: POST /publish returns 500  
**Causes**:
- No draft exists (404)
- User is CONTENT_MANAGER (403)
- Database transaction deadlock

**Solution**:
```bash
# Check draft exists
curl -X GET .../draft
# If 404: Create draft first

# Check user role
# Only OWNER and STORE_ADMIN can publish
```

### Cache Not Invalidating
**Symptom**: Storefront shows old config after publish  
**Causes**:
- Redis connection failed (check logs)
- Cache key mismatch
- Next.js revalidation failed

**Solution**:
```bash
# Check Redis health
curl -X GET .../health/redis  # (if endpoint exists)

# Manual cache clear (Redis CLI)
redis-cli DEL "storefront:id:{storeId}"

# Force Next.js revalidation
# Restart dev server or wait for TTL expiry
```

---

## Changelog

### v1.0.0 (2025-12-16)
- ✅ Initial release
- ✅ Draft management (GET/POST/DELETE)
- ✅ Publish workflow (POST)
- ✅ Preview API (GET)
- ✅ Rate limiting (50 drafts/min, 10 publishes/min)
- ✅ Redis caching (5-minute TTL)
- ✅ Audit logging
- ✅ Multi-tenant isolation
- ✅ Permission-based access control

---

## Support

For issues or questions:
- **Documentation**: [StormCom Docs](https://docs.stormcom.com)
- **GitHub**: [Report Issue](https://github.com/stormcom/stormcom/issues)
- **Email**: support@stormcom.com
