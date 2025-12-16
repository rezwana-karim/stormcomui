# Storefront API Quick Reference

Quick cheat sheet for the Storefront Draft/Publish API.

## Endpoints at a Glance

| Method | Endpoint | Purpose | Auth | Rate Limit |
|--------|----------|---------|------|------------|
| GET | `/api/stores/{id}/storefront` | Get published config | Required | None |
| GET | `/api/stores/{id}/storefront/draft` | Get draft config | Required | None |
| POST | `/api/stores/{id}/storefront/draft` | Save draft | Required | 50/min |
| DELETE | `/api/stores/{id}/storefront/draft` | Discard draft | Required | None |
| POST | `/api/stores/{id}/storefront/publish` | Publish draft | Required | 10/min |
| GET | `/api/stores/{id}/storefront/preview` | Preview (draft or published) | Required | None |

## Quick Examples

### Save Draft (TypeScript)
```typescript
await fetch(`/api/stores/${storeId}/storefront/draft`, {
  method: 'POST',
  credentials: 'include',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    configJson: JSON.stringify(config),
    description: 'Updated colors'
  })
});
```

### Publish Draft
```typescript
await fetch(`/api/stores/${storeId}/storefront/publish`, {
  method: 'POST',
  credentials: 'include',
  headers: { 'Content-Type': 'application/json' }
});
```

### Preview Config
```typescript
const response = await fetch(`/api/stores/${storeId}/storefront/preview`, {
  credentials: 'include'
});
const { config, preview } = await response.json();
console.log('Is draft?', preview.isDraft);
```

### Discard Draft
```typescript
await fetch(`/api/stores/${storeId}/storefront/draft`, {
  method: 'DELETE',
  credentials: 'include'
});
```

## Permissions

| Role | Draft | Publish | Discard |
|------|-------|---------|---------|
| OWNER | ✅ | ✅ | ✅ |
| STORE_ADMIN | ✅ | ✅ | ✅ |
| CONTENT_MANAGER | ✅ | ❌ | ✅ |

## Error Codes

| Code | Meaning | Action |
|------|---------|--------|
| 401 | Not logged in | Redirect to login |
| 403 | No permission | Check user role |
| 404 | Not found | Create draft first |
| 429 | Rate limited | Wait 60 seconds |
| 500 | Server error | Retry or contact support |

## Caching

- **Redis TTL**: 5 minutes
- **Cache Keys**: `storefront:id:{id}`, `storefront:slug:{slug}`, `storefront:subdomain:{subdomain}`
- **Invalidation**: Automatic on publish
- **Fallback**: PostgreSQL if Redis unavailable

## Auto-Save Pattern

```typescript
useEffect(() => {
  if (!hasChanges) return;
  
  const timeout = setTimeout(async () => {
    await saveDraft(storeId, config, 'Auto-saved');
    setHasChanges(false);
    setLastSaved(new Date());
  }, 3000); // 3-second debounce
  
  return () => clearTimeout(timeout);
}, [config, hasChanges]);
```

## Common Workflows

### 1. First-Time Draft Creation
```
GET /draft → 404 (no draft)
POST /draft → 201 (created)
GET /preview → 200 (shows draft)
POST /publish → 200 (live)
```

### 2. Update Existing Draft
```
GET /draft → 200 (version 3)
POST /draft → 200 (version 4)
POST /publish → 200 (published)
```

### 3. Discard and Start Over
```
DELETE /draft → 200
GET /preview → 200 (shows published)
POST /draft → 201 (new draft)
```

## Monitoring

```typescript
// Console logs show cache activity
[Cache HIT] Storefront by ID: clh123...
[Cache MISS] Storefront by ID: clh123...
[Cache WARM] Storefront: clh123...
[Cache INVALIDATE] Storefront: clh123..., keys: 3
```

---

For detailed documentation, see [STOREFRONT_DRAFT_PUBLISH_API.md](./STOREFRONT_DRAFT_PUBLISH_API.md).
