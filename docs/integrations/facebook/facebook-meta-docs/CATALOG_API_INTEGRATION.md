# Meta Catalog API Integration Guide

**Version**: v24.0 (Graph API)  
**Last Updated**: January 17, 2026  
**Target Platform**: StormCom (Next.js 16)

---

## Table of Contents

1. [Overview](#overview)
2. [Catalog Structure](#catalog-structure)
3. [Product Fields](#product-fields)
4. [Sync Methods](#sync-methods)
5. [Batch API Implementation](#batch-api-implementation)
6. [Feed Integration](#feed-integration)
7. [Product Sets](#product-sets)
8. [Best Practices](#best-practices)

---

## Overview

A Meta Catalog is a container for product information used across Meta's advertising and commerce surfaces:

| Surface | Use Case |
|---------|----------|
| Facebook/Instagram Shops | Display products for sale |
| Advantage+ Catalog Ads | Dynamic product ads |
| WhatsApp Business | Conversational commerce |
| Marketplace | Product listings |

### Catalog Hierarchy

```
Business Manager
    └── Catalog
            ├── Product Items
            ├── Product Sets (filtered groups)
            └── Feeds (data sources)
```

---

## Catalog Structure

### Creating a Catalog

```typescript
// Via Graph API
async function createCatalog(
  businessId: string,
  name: string,
  vertical: 'commerce' | 'hotels' | 'flights' | 'destinations' | 'home_listings'
): Promise<string> {
  const response = await fetch(
    `https://graph.facebook.com/v24.0/${businessId}/owned_product_catalogs`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        vertical,
        access_token: process.env.META_ACCESS_TOKEN,
      }),
    }
  );

  const data = await response.json();
  return data.id;
}
```

### Catalog Permissions

| Permission | Purpose |
|------------|---------|
| `catalog_management` | Full CRUD on catalogs |
| `business_management` | Access business catalogs |

---

## Product Fields

### Required Fields

| Field | Description | Example |
|-------|-------------|---------|
| `id` (retailer_id) | Unique product identifier | `SKU-12345` |
| `title` | Product name | `Blue T-Shirt` |
| `description` | Product description | `100% cotton...` |
| `availability` | Stock status | `in stock` |
| `condition` | Product condition | `new` |
| `price` | Price with currency | `29.99 USD` |
| `link` | Product page URL | `https://...` |
| `image_link` | Primary image URL (500x500 min) | `https://...` |
| `brand` | Product brand | `Nike` |

### Commerce-Specific Fields

| Field | Description | Example |
|-------|-------------|---------|
| `quantity_to_sell_on_facebook` | Available inventory | `100` |
| `sale_price` | Discounted price | `19.99 USD` |
| `sale_price_effective_date` | Sale period | `2025-01-01/2025-01-31` |
| `google_product_category` | For tax calculation | `Apparel > Shirts` |
| `fb_product_category` | Meta's category ID | `clothing` |
| `item_group_id` | Groups variants | `TSHIRT-BLUE` |
| `size` | Size variant | `M` |
| `color` | Color variant | `Blue` |

### Availability Values

| Value | Description |
|-------|-------------|
| `in stock` | Available for purchase |
| `out of stock` | Currently unavailable |
| `preorder` | Available for pre-order |
| `available for order` | Made to order |
| `discontinued` | No longer available |

---

## Sync Methods

### Method Comparison

| Method | Use Case | Frequency |
|--------|----------|-----------|
| **Data Feeds** | Full catalog upload | Daily |
| **Batch API** | Real-time updates | On-demand |
| **Single Item API** | Individual updates | On-demand |

### Recommended Sync Strategy

```
┌─────────────────────────────────────────────────────┐
│                  Sync Strategy                       │
├─────────────────────────────────────────────────────┤
│  Daily (24h)     │ Full catalog feed upload         │
├──────────────────┼──────────────────────────────────┤
│  Hourly (1h)     │ Price changes via Batch API      │
├──────────────────┼──────────────────────────────────┤
│  Real-time (15m) │ Inventory updates via Batch API  │
├──────────────────┼──────────────────────────────────┤
│  Immediate       │ New/deleted items via Batch API  │
└─────────────────────────────────────────────────────┘
```

---

## Batch API Implementation

### Full Implementation

```typescript
// src/lib/meta/catalog.ts
import crypto from 'crypto';

interface CatalogProduct {
  retailerId: string;
  title: string;
  description: string;
  availability: 'in stock' | 'out of stock' | 'preorder';
  condition: 'new' | 'refurbished' | 'used';
  price: number;
  currency: string;
  link: string;
  imageLink: string;
  brand: string;
  quantity?: number;
  salePrice?: number;
  googleProductCategory?: string;
  itemGroupId?: string;
  size?: string;
  color?: string;
  additionalImageLinks?: string[];
}

interface BatchRequest {
  method: 'CREATE' | 'UPDATE' | 'DELETE';
  retailer_id: string;
  data?: Record<string, any>;
}

interface BatchResponse {
  handles: string[];
  validation_status?: Array<{
    retailer_id: string;
    errors: Array<{ message: string }>;
    warnings: Array<{ message: string }>;
  }>;
}

export class MetaCatalogManager {
  private accessToken: string;
  private catalogId: string;
  private apiVersion = 'v24.0';

  constructor(accessToken: string, catalogId: string) {
    this.accessToken = accessToken;
    this.catalogId = catalogId;
  }

  /**
   * Send batch of product updates
   */
  async batchUpdate(products: CatalogProduct[]): Promise<BatchResponse> {
    const requests: BatchRequest[] = products.map(product => ({
      method: 'UPDATE',
      retailer_id: product.retailerId,
      data: this.formatProductData(product),
    }));

    return this.sendBatch(requests);
  }

  /**
   * Create new products
   */
  async batchCreate(products: CatalogProduct[]): Promise<BatchResponse> {
    const requests: BatchRequest[] = products.map(product => ({
      method: 'CREATE',
      retailer_id: product.retailerId,
      data: this.formatProductData(product),
    }));

    return this.sendBatch(requests);
  }

  /**
   * Delete products
   */
  async batchDelete(retailerIds: string[]): Promise<BatchResponse> {
    const requests: BatchRequest[] = retailerIds.map(id => ({
      method: 'DELETE',
      retailer_id: id,
    }));

    return this.sendBatch(requests);
  }

  /**
   * Update inventory only (optimized for frequent updates)
   */
  async updateInventory(
    updates: Array<{ retailerId: string; quantity: number; availability?: string }>
  ): Promise<BatchResponse> {
    const requests: BatchRequest[] = updates.map(update => ({
      method: 'UPDATE',
      retailer_id: update.retailerId,
      data: {
        quantity_to_sell_on_facebook: update.quantity,
        availability: update.availability || (update.quantity > 0 ? 'in stock' : 'out of stock'),
      },
    }));

    return this.sendBatch(requests);
  }

  /**
   * Update prices only
   */
  async updatePrices(
    updates: Array<{ retailerId: string; price: number; salePrice?: number; currency: string }>
  ): Promise<BatchResponse> {
    const requests: BatchRequest[] = updates.map(update => ({
      method: 'UPDATE',
      retailer_id: update.retailerId,
      data: {
        price: `${update.price} ${update.currency}`,
        ...(update.salePrice && { sale_price: `${update.salePrice} ${update.currency}` }),
      },
    }));

    return this.sendBatch(requests);
  }

  /**
   * Check batch processing status
   */
  async checkBatchStatus(handle: string): Promise<{
    status: 'in_progress' | 'finished' | 'error';
    numProcessed: number;
    numTotal: number;
    errors?: Array<{ message: string; retailer_id: string }>;
  }> {
    const response = await fetch(
      `https://graph.facebook.com/${this.apiVersion}/${this.catalogId}/check_batch_request_status?` +
      `handle=${handle}&access_token=${this.accessToken}`
    );

    const data = await response.json();
    return {
      status: data.data?.[0]?.status || 'error',
      numProcessed: data.data?.[0]?.num_processed || 0,
      numTotal: data.data?.[0]?.num_total || 0,
      errors: data.data?.[0]?.errors,
    };
  }

  /**
   * Get product from catalog
   */
  async getProduct(retailerId: string): Promise<any> {
    const response = await fetch(
      `https://graph.facebook.com/${this.apiVersion}/${this.catalogId}/products?` +
      `filter={"retailer_id":{"eq":"${retailerId}"}}&` +
      `fields=id,retailer_id,name,description,availability,price,url,image_url,brand&` +
      `access_token=${this.accessToken}`
    );

    const data = await response.json();
    return data.data?.[0];
  }

  /**
   * List products in catalog
   */
  async listProducts(limit: number = 100, after?: string): Promise<{
    products: any[];
    paging?: { cursors: { after: string } };
  }> {
    let url = `https://graph.facebook.com/${this.apiVersion}/${this.catalogId}/products?` +
      `fields=id,retailer_id,name,availability,price,inventory&` +
      `limit=${limit}&` +
      `access_token=${this.accessToken}`;

    if (after) {
      url += `&after=${after}`;
    }

    const response = await fetch(url);
    const data = await response.json();

    return {
      products: data.data || [],
      paging: data.paging,
    };
  }

  // Private methods

  private async sendBatch(requests: BatchRequest[]): Promise<BatchResponse> {
    // Split into chunks of 5000 (API limit)
    const chunks = this.chunkArray(requests, 5000);
    const allHandles: string[] = [];
    const allValidation: any[] = [];

    for (const chunk of chunks) {
      const response = await fetch(
        `https://graph.facebook.com/${this.apiVersion}/${this.catalogId}/batch`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            access_token: this.accessToken,
            requests: chunk,
          }),
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(`Batch API error: ${JSON.stringify(error)}`);
      }

      const data = await response.json();
      if (data.handles) {
        allHandles.push(...data.handles);
      }
      if (data.validation_status) {
        allValidation.push(...data.validation_status);
      }
    }

    return {
      handles: allHandles,
      validation_status: allValidation.length > 0 ? allValidation : undefined,
    };
  }

  private formatProductData(product: CatalogProduct): Record<string, any> {
    const data: Record<string, any> = {
      title: product.title,
      description: product.description,
      availability: product.availability,
      condition: product.condition,
      price: `${product.price} ${product.currency}`,
      link: product.link,
      image_link: product.imageLink,
      brand: product.brand,
    };

    // Optional fields
    if (product.quantity !== undefined) {
      data.quantity_to_sell_on_facebook = product.quantity;
    }
    if (product.salePrice) {
      data.sale_price = `${product.salePrice} ${product.currency}`;
    }
    if (product.googleProductCategory) {
      data.google_product_category = product.googleProductCategory;
    }
    if (product.itemGroupId) {
      data.item_group_id = product.itemGroupId;
    }
    if (product.size) {
      data.size = product.size;
    }
    if (product.color) {
      data.color = product.color;
    }
    if (product.additionalImageLinks?.length) {
      data.additional_image_link = product.additionalImageLinks.join(',');
    }

    return data;
  }

  private chunkArray<T>(array: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size));
    }
    return chunks;
  }
}
```

### Usage Examples

```typescript
// Initialize
const catalog = new MetaCatalogManager(
  process.env.META_ACCESS_TOKEN!,
  process.env.META_CATALOG_ID!
);

// Update products
const result = await catalog.batchUpdate([
  {
    retailerId: 'SKU-001',
    title: 'Blue T-Shirt',
    description: 'Comfortable cotton t-shirt',
    availability: 'in stock',
    condition: 'new',
    price: 29.99,
    currency: 'USD',
    link: 'https://store.example.com/products/blue-tshirt',
    imageLink: 'https://store.example.com/images/blue-tshirt.jpg',
    brand: 'Example Brand',
    quantity: 50,
  },
]);

// Check status
const status = await catalog.checkBatchStatus(result.handles[0]);
console.log(`Processed ${status.numProcessed}/${status.numTotal}`);

// Quick inventory update
await catalog.updateInventory([
  { retailerId: 'SKU-001', quantity: 45 },
  { retailerId: 'SKU-002', quantity: 0 },
]);
```

---

## Feed Integration

### Feed Formats

| Format | Extension | Recommended For |
|--------|-----------|-----------------|
| CSV | `.csv` | Simple catalogs |
| TSV | `.tsv` | Simple catalogs |
| XML (RSS/ATOM) | `.xml` | Complex catalogs |
| Google Merchant | `.xml` | Existing GMC feeds |

### CSV Example

```csv
id,title,description,availability,condition,price,link,image_link,brand,quantity_to_sell_on_facebook
SKU-001,Blue T-Shirt,Comfortable cotton t-shirt,in stock,new,29.99 USD,https://example.com/blue-tshirt,https://example.com/images/blue-tshirt.jpg,Example Brand,50
SKU-002,Red T-Shirt,Comfortable cotton t-shirt,in stock,new,29.99 USD,https://example.com/red-tshirt,https://example.com/images/red-tshirt.jpg,Example Brand,30
```

### Creating a Feed

```typescript
async function createFeed(
  catalogId: string,
  name: string,
  feedUrl: string,
  schedule: 'DAILY' | 'HOURLY' | 'WEEKLY'
): Promise<string> {
  const response = await fetch(
    `https://graph.facebook.com/v24.0/${catalogId}/product_feeds`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        schedule: {
          interval: schedule,
          url: feedUrl,
        },
        access_token: process.env.META_ACCESS_TOKEN,
      }),
    }
  );

  const data = await response.json();
  return data.id;
}
```

### Feed Upload API

For direct file uploads:

```typescript
async function uploadFeed(catalogId: string, feedId: string, csvContent: string): Promise<any> {
  const formData = new FormData();
  formData.append('file', new Blob([csvContent], { type: 'text/csv' }), 'products.csv');
  formData.append('access_token', process.env.META_ACCESS_TOKEN!);

  const response = await fetch(
    `https://graph.facebook.com/v24.0/${feedId}/uploads`,
    {
      method: 'POST',
      body: formData,
    }
  );

  return response.json();
}
```

---

## Product Sets

Product Sets are filtered subgroups of your catalog, useful for:
- Targeting specific products in ads
- Creating themed collections
- Filtering by category/price/availability

### Creating Product Sets

```typescript
async function createProductSet(
  catalogId: string,
  name: string,
  filter: Record<string, any>
): Promise<string> {
  const response = await fetch(
    `https://graph.facebook.com/v24.0/${catalogId}/product_sets`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        filter: JSON.stringify(filter),
        access_token: process.env.META_ACCESS_TOKEN,
      }),
    }
  );

  const data = await response.json();
  return data.id;
}

// Example: Products under $50
await createProductSet(catalogId, 'Budget Friendly', {
  price: { lt: 50.00 }
});

// Example: In-stock electronics
await createProductSet(catalogId, 'Available Electronics', {
  and: [
    { availability: { eq: 'in stock' } },
    { google_product_category: { contains: 'Electronics' } }
  ]
});
```

### Filter Operators

| Operator | Description | Example |
|----------|-------------|---------|
| `eq` | Equals | `{ brand: { eq: 'Nike' } }` |
| `neq` | Not equals | `{ availability: { neq: 'out of stock' } }` |
| `lt` | Less than | `{ price: { lt: 100 } }` |
| `lte` | Less than or equal | `{ price: { lte: 100 } }` |
| `gt` | Greater than | `{ quantity: { gt: 0 } }` |
| `gte` | Greater than or equal | `{ quantity: { gte: 10 } }` |
| `contains` | Contains string | `{ title: { contains: 'shirt' } }` |
| `i_contains` | Case-insensitive contains | `{ title: { i_contains: 'SHIRT' } }` |

---

## Best Practices

### 1. Image Requirements

| Requirement | Specification |
|-------------|---------------|
| Minimum size | 500 x 500 pixels |
| Recommended | 1024 x 1024 pixels |
| Format | JPEG, PNG, GIF (no animation) |
| File size | Max 8MB |
| Aspect ratio | 1:1 (square) preferred |

### 2. Data Quality

- **Unique IDs**: Use consistent, permanent product IDs
- **Rich descriptions**: Include keywords for search
- **Accurate availability**: Update inventory frequently
- **Category mapping**: Use Google Product Categories

### 3. Sync Frequency

| Data Type | Minimum | Recommended |
|-----------|---------|-------------|
| Full catalog | 24 hours | Daily at low-traffic time |
| Inventory | 4 hours | 15 minutes |
| Prices | 4 hours | 1 hour |
| New products | Immediate | Real-time via Batch API |

### 4. Error Handling

```typescript
async function syncWithRetry(products: CatalogProduct[], maxRetries = 3) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const result = await catalog.batchUpdate(products);
      
      // Check for validation errors
      if (result.validation_status?.some(v => v.errors.length > 0)) {
        const errors = result.validation_status.filter(v => v.errors.length > 0);
        console.error('Validation errors:', errors);
        // Handle specific products that failed
      }
      
      return result;
    } catch (error) {
      if (attempt === maxRetries) throw error;
      
      // Exponential backoff
      await new Promise(r => setTimeout(r, Math.pow(2, attempt) * 1000));
    }
  }
}
```

### 5. Monitoring

Track these metrics:
- Items synced vs. errors
- Sync latency
- Inventory accuracy
- Price accuracy
- Image validation failures

---

## StormCom Integration

### Database Schema

```prisma
model Product {
  id                  String   @id @default(cuid())
  storeId             String
  store               Store    @relation(fields: [storeId], references: [id])
  
  // StormCom fields
  name                String
  description         String?
  price               Decimal
  compareAtPrice      Decimal?
  sku                 String?
  barcode             String?
  
  // Meta Catalog fields
  metaRetailerId      String?  @unique
  metaCatalogId       String?
  metaProductId       String?
  metaLastSyncedAt    DateTime?
  metaSyncStatus      String?  // 'synced', 'pending', 'error'
  metaSyncError       String?
  
  // Inventory
  inventory           Inventory?
  
  // Images
  images              ProductImage[]
  
  createdAt           DateTime @default(now())
  updatedAt           DateTime @updatedAt
  
  @@index([storeId])
  @@index([metaRetailerId])
}
```

### Sync Service

```typescript
// src/lib/meta/product-sync.ts
import { prisma } from '@/lib/prisma';
import { MetaCatalogManager } from './catalog';

export async function syncStoreCatalog(storeId: string) {
  const store = await prisma.store.findUnique({
    where: { id: storeId },
    include: { metaIntegration: true },
  });

  if (!store?.metaIntegration?.catalogId) {
    throw new Error('Store not connected to Meta catalog');
  }

  const catalog = new MetaCatalogManager(
    store.metaIntegration.accessToken,
    store.metaIntegration.catalogId
  );

  // Get products to sync
  const products = await prisma.product.findMany({
    where: {
      storeId,
      isActive: true,
      OR: [
        { metaSyncStatus: null },
        { metaSyncStatus: 'pending' },
        { updatedAt: { gt: prisma.product.fields.metaLastSyncedAt } },
      ],
    },
    include: {
      inventory: true,
      images: { orderBy: { position: 'asc' } },
    },
  });

  if (products.length === 0) return { synced: 0 };

  // Format for Meta
  const catalogProducts = products.map(product => ({
    retailerId: product.metaRetailerId || product.id,
    title: product.name,
    description: product.description || '',
    availability: (product.inventory?.quantity || 0) > 0 ? 'in stock' : 'out of stock',
    condition: 'new' as const,
    price: Number(product.price),
    currency: store.currency || 'USD',
    link: `${store.domain}/products/${product.slug || product.id}`,
    imageLink: product.images[0]?.url || '',
    brand: store.name,
    quantity: product.inventory?.quantity || 0,
    salePrice: product.compareAtPrice ? Number(product.price) : undefined,
    additionalImageLinks: product.images.slice(1, 10).map(i => i.url),
  }));

  // Send to Meta
  const result = await catalog.batchUpdate(catalogProducts);

  // Update sync status
  await prisma.product.updateMany({
    where: { id: { in: products.map(p => p.id) } },
    data: {
      metaSyncStatus: 'synced',
      metaLastSyncedAt: new Date(),
    },
  });

  return { synced: products.length, handles: result.handles };
}
```

---

*For latest documentation, visit [developers.facebook.com/docs/marketing-api/catalog](https://developers.facebook.com/docs/marketing-api/catalog)*
