/**
 * Meta Product Feed Generator
 *
 * Generates CSV and XML product feeds for Meta Catalog import.
 * Used for daily full catalog sync as backup to Batch API.
 *
 * Feed Formats:
 * - CSV: Simple flat file format
 * - XML: RSS 2.0 with g: namespace (Google Merchant compatible)
 *
 * @module lib/integrations/facebook/feed-generator
 * @see https://developers.facebook.com/docs/commerce-platform/catalog/feeds
 */

import { prisma } from '@/lib/prisma';

/**
 * Ensures app URL has proper protocol (https:// in production, http:// in dev)
 */
function getAppUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (!envUrl) return 'http://localhost:3000';
  if (envUrl.startsWith('http://') || envUrl.startsWith('https://')) return envUrl;
  const protocol = envUrl.includes('localhost') ? 'http://' : 'https://';
  return `${protocol}${envUrl}`;
}

// =============================================================================
// TYPES
// =============================================================================

/**
 * Product availability values for Meta catalog
 */
export type FeedAvailability =
  | 'in stock'
  | 'out of stock'
  | 'preorder'
  | 'available for order'
  | 'discontinued';

/**
 * Product condition values
 */
export type FeedCondition = 'new' | 'refurbished' | 'used';

/**
 * Product data structure for feed generation
 */
export interface FeedProduct {
  id: string;
  title: string;
  description: string;
  availability: FeedAvailability;
  condition: FeedCondition;
  price: string; // "29.99 USD"
  salePrice?: string;
  salePriceEffectiveDate?: string; // "2025-01-01/2025-01-31"
  link: string;
  imageLink: string;
  additionalImageLinks?: string[];
  brand: string;
  googleProductCategory?: string;
  fbProductCategory?: string;
  quantityToSellOnFacebook?: number;
  itemGroupId?: string;
  color?: string;
  size?: string;
  gender?: 'male' | 'female' | 'unisex';
  ageGroup?: 'adult' | 'kids' | 'toddler' | 'infant' | 'newborn';
  material?: string;
  pattern?: string;
  productType?: string;
  shipping?: string;
  shippingWeight?: string;
  gtin?: string;
  mpn?: string;
  customLabel0?: string;
  customLabel1?: string;
  customLabel2?: string;
  customLabel3?: string;
  customLabel4?: string;
}

/**
 * Options for feed generation
 */
export interface FeedGeneratorOptions {
  storeId: string;
  baseUrl: string;
  currency?: string;
  includeOutOfStock?: boolean;
  includeVariants?: boolean;
}

// =============================================================================
// CSV FEED GENERATOR
// =============================================================================

/**
 * CSV column headers matching Meta catalog schema
 */
const CSV_HEADERS = [
  'id',
  'title',
  'description',
  'availability',
  'condition',
  'price',
  'sale_price',
  'sale_price_effective_date',
  'link',
  'image_link',
  'additional_image_link',
  'brand',
  'google_product_category',
  'fb_product_category',
  'quantity_to_sell_on_facebook',
  'item_group_id',
  'color',
  'size',
  'gender',
  'age_group',
  'material',
  'pattern',
  'product_type',
  'shipping',
  'shipping_weight',
  'gtin',
  'mpn',
  'custom_label_0',
  'custom_label_1',
  'custom_label_2',
  'custom_label_3',
  'custom_label_4',
];

/**
 * Escape CSV field value
 */
function escapeCsvField(value: string | number | undefined): string {
  if (value === undefined || value === null) return '';
  const str = String(value);
  // Escape double quotes and wrap in quotes if contains comma, newline, or quote
  if (str.includes(',') || str.includes('\n') || str.includes('"')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Generate CSV feed from products
 *
 * @param products - Array of products to include
 * @returns CSV string
 */
export function generateCsvFeed(products: FeedProduct[]): string {
  const lines: string[] = [];

  // Header row
  lines.push(CSV_HEADERS.join(','));

  // Product rows
  for (const product of products) {
    const row = [
      escapeCsvField(product.id),
      escapeCsvField(product.title),
      escapeCsvField(product.description),
      escapeCsvField(product.availability),
      escapeCsvField(product.condition),
      escapeCsvField(product.price),
      escapeCsvField(product.salePrice),
      escapeCsvField(product.salePriceEffectiveDate),
      escapeCsvField(product.link),
      escapeCsvField(product.imageLink),
      escapeCsvField(product.additionalImageLinks?.join(',')),
      escapeCsvField(product.brand),
      escapeCsvField(product.googleProductCategory),
      escapeCsvField(product.fbProductCategory),
      escapeCsvField(product.quantityToSellOnFacebook),
      escapeCsvField(product.itemGroupId),
      escapeCsvField(product.color),
      escapeCsvField(product.size),
      escapeCsvField(product.gender),
      escapeCsvField(product.ageGroup),
      escapeCsvField(product.material),
      escapeCsvField(product.pattern),
      escapeCsvField(product.productType),
      escapeCsvField(product.shipping),
      escapeCsvField(product.shippingWeight),
      escapeCsvField(product.gtin),
      escapeCsvField(product.mpn),
      escapeCsvField(product.customLabel0),
      escapeCsvField(product.customLabel1),
      escapeCsvField(product.customLabel2),
      escapeCsvField(product.customLabel3),
      escapeCsvField(product.customLabel4),
    ];
    lines.push(row.join(','));
  }

  return lines.join('\n');
}

// =============================================================================
// XML FEED GENERATOR
// =============================================================================

/**
 * Escape XML special characters
 */
function escapeXml(value: string | number | undefined): string {
  if (value === undefined || value === null) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Generate XML element
 */
function xmlElement(name: string, value: string | number | undefined, namespace = 'g'): string {
  if (value === undefined || value === null || value === '') return '';
  return `<${namespace}:${name}>${escapeXml(value)}</${namespace}:${name}>`;
}

/**
 * Generate XML RSS 2.0 feed (Google Merchant compatible)
 *
 * @param products - Array of products to include
 * @param channelTitle - Feed title
 * @param channelLink - Store URL
 * @returns XML string
 */
export function generateXmlFeed(
  products: FeedProduct[],
  channelTitle: string,
  channelLink: string
): string {
  const items = products.map((product) => {
    const elements: string[] = [
      xmlElement('id', product.id),
      xmlElement('title', product.title),
      xmlElement('description', product.description),
      xmlElement('availability', product.availability),
      xmlElement('condition', product.condition),
      xmlElement('price', product.price),
      xmlElement('link', product.link),
      xmlElement('image_link', product.imageLink),
      xmlElement('brand', product.brand),
    ];

    // Optional elements
    if (product.salePrice) elements.push(xmlElement('sale_price', product.salePrice));
    if (product.salePriceEffectiveDate) {
      elements.push(xmlElement('sale_price_effective_date', product.salePriceEffectiveDate));
    }
    if (product.additionalImageLinks?.length) {
      product.additionalImageLinks.forEach((link) => {
        elements.push(xmlElement('additional_image_link', link));
      });
    }
    if (product.googleProductCategory) {
      elements.push(xmlElement('google_product_category', product.googleProductCategory));
    }
    if (product.fbProductCategory) {
      elements.push(xmlElement('fb_product_category', product.fbProductCategory));
    }
    if (product.quantityToSellOnFacebook !== undefined) {
      elements.push(xmlElement('quantity_to_sell_on_facebook', product.quantityToSellOnFacebook));
    }
    if (product.itemGroupId) elements.push(xmlElement('item_group_id', product.itemGroupId));
    if (product.color) elements.push(xmlElement('color', product.color));
    if (product.size) elements.push(xmlElement('size', product.size));
    if (product.gender) elements.push(xmlElement('gender', product.gender));
    if (product.ageGroup) elements.push(xmlElement('age_group', product.ageGroup));
    if (product.material) elements.push(xmlElement('material', product.material));
    if (product.pattern) elements.push(xmlElement('pattern', product.pattern));
    if (product.productType) elements.push(xmlElement('product_type', product.productType));
    if (product.shipping) elements.push(xmlElement('shipping', product.shipping));
    if (product.shippingWeight) elements.push(xmlElement('shipping_weight', product.shippingWeight));
    if (product.gtin) elements.push(xmlElement('gtin', product.gtin));
    if (product.mpn) elements.push(xmlElement('mpn', product.mpn));
    if (product.customLabel0) elements.push(xmlElement('custom_label_0', product.customLabel0));
    if (product.customLabel1) elements.push(xmlElement('custom_label_1', product.customLabel1));
    if (product.customLabel2) elements.push(xmlElement('custom_label_2', product.customLabel2));
    if (product.customLabel3) elements.push(xmlElement('custom_label_3', product.customLabel3));
    if (product.customLabel4) elements.push(xmlElement('custom_label_4', product.customLabel4));

    return `    <item>\n      ${elements.filter(Boolean).join('\n      ')}\n    </item>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>${escapeXml(channelTitle)}</title>
    <link>${escapeXml(channelLink)}</link>
    <description>Product catalog for ${escapeXml(channelTitle)}</description>
${items.join('\n')}
  </channel>
</rss>`;
}

// =============================================================================
// DATABASE TO FEED TRANSFORMER
// =============================================================================

/**
 * Transform database product to feed product
 */
export function transformProductToFeed(
  product: {
    id: string;
    name: string;
    description: string | null;
    price: number;
    salePrice?: number | null;
    slug: string;
    status: string;
    sku?: string | null;
    barcode?: string | null;
    brand?: { name: string } | null;
    category?: { name: string; googleCategory?: string | null } | null;
    images: { url: string; position: number }[];
    variants?: Array<{
      id: string;
      sku: string | null;
      price: number;
      salePrice?: number | null;
      stock: number;
      options: Array<{ name: string; value: string }>;
    }>;
    inventory?: { available: number } | null;
  },
  baseUrl: string,
  currency: string = 'USD'
): FeedProduct[] {
  const products: FeedProduct[] = [];

  // Sort images by position
  const sortedImages = [...product.images].sort((a, b) => a.position - b.position);
  const primaryImage = sortedImages[0]?.url || '';
  const additionalImages = sortedImages.slice(1, 10).map((img) => img.url);

  // Base product data
  const baseData = {
    title: product.name,
    description: product.description || product.name,
    condition: 'new' as FeedCondition,
    link: `${baseUrl}/products/${product.slug}`,
    imageLink: primaryImage,
    additionalImageLinks: additionalImages.length > 0 ? additionalImages : undefined,
    brand: product.brand?.name || 'Unknown',
    googleProductCategory: product.category?.googleCategory || undefined,
    fbProductCategory: product.category?.name || undefined,
    productType: product.category?.name || undefined,
    gtin: product.barcode || undefined,
    mpn: product.sku || undefined,
  };

  // If product has variants, create entries for each
  if (product.variants && product.variants.length > 0) {
    for (const variant of product.variants) {
      const options = variant.options || [];
      const colorOption = options.find((o) => o.name.toLowerCase() === 'color');
      const sizeOption = options.find((o) => o.name.toLowerCase() === 'size');

      const availability = getAvailability(variant.stock, product.status);
      const variantSku = variant.sku || `${product.id}-${variant.id}`;

      products.push({
        ...baseData,
        id: variantSku,
        availability,
        price: `${variant.price.toFixed(2)} ${currency}`,
        salePrice: variant.salePrice ? `${variant.salePrice.toFixed(2)} ${currency}` : undefined,
        quantityToSellOnFacebook: Math.max(0, variant.stock),
        itemGroupId: product.id, // Group variants together
        color: colorOption?.value,
        size: sizeOption?.value,
      });
    }
  } else {
    // Single product without variants
    const stock = product.inventory?.available ?? 0;
    const availability = getAvailability(stock, product.status);

    products.push({
      ...baseData,
      id: product.sku || product.id,
      availability,
      price: `${product.price.toFixed(2)} ${currency}`,
      salePrice: product.salePrice ? `${product.salePrice.toFixed(2)} ${currency}` : undefined,
      quantityToSellOnFacebook: Math.max(0, stock),
    });
  }

  return products;
}

/**
 * Determine availability based on stock and status
 */
function getAvailability(stock: number, status: string): FeedAvailability {
  if (status === 'DISCONTINUED') return 'discontinued';
  if (status === 'DRAFT' || status === 'ARCHIVED') return 'out of stock';
  if (stock <= 0) return 'out of stock';
  return 'in stock';
}

// =============================================================================
// FULL FEED GENERATION
// =============================================================================

/**
 * Generate complete product feed for a store
 *
 * @param options - Feed generation options
 * @returns Object with CSV and XML feeds
 */
export async function generateStoreFeed(
  options: FeedGeneratorOptions
): Promise<{ csv: string; xml: string; productCount: number }> {
  const { storeId, baseUrl, currency = 'USD', includeOutOfStock = true } = options;

  // Get store details
  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: { name: true, slug: true },
  });

  if (!store) {
    throw new Error(`Store not found: ${storeId}`);
  }

  // Build where clause based on includeOutOfStock option
  const whereClause = {
    storeId,
    status: 'ACTIVE' as const,
    ...(includeOutOfStock ? {} : {
      OR: [
        { inventoryQty: { gt: 0 } },
        { variants: { some: { inventoryQty: { gt: 0 } } } },
      ],
    }),
  };

  // Fetch products with all necessary relations
  const dbProducts = await prisma.product.findMany({
    where: whereClause,
    include: {
      brand: { select: { name: true } },
      category: { select: { name: true } },
      variants: {
        select: {
          id: true,
          name: true,
          sku: true,
          price: true,
          compareAtPrice: true,
          inventoryQty: true,
          options: true,
          image: true,
        },
      },
    },
    orderBy: { name: 'asc' },
  });

  // Transform to feed products
  const feedProducts: FeedProduct[] = [];
  for (const product of dbProducts) {
    // Parse images JSON
    let imageUrls: string[] = [];
    try {
      if (product.images) {
        const parsed = JSON.parse(product.images);
        imageUrls = Array.isArray(parsed) ? parsed : [];
      }
    } catch {
      if (product.thumbnailUrl) {
        imageUrls = [product.thumbnailUrl];
      }
    }

    // Transform to expected format
    const transformedProduct = {
      id: product.id,
      name: product.name,
      description: product.description,
      price: product.price,
      salePrice: product.compareAtPrice && product.compareAtPrice > product.price ? product.price : null,
      slug: product.slug,
      status: product.status,
      sku: product.sku,
      barcode: product.barcode,
      brand: product.brand,
      category: product.category ? { name: product.category.name, googleCategory: null } : null,
      images: imageUrls.map((url, idx) => ({ url, position: idx })),
      variants: product.variants.map((v: { id: string; name: string | null; sku: string | null; price: number | null; compareAtPrice: number | null; inventoryQty: number; options: string | null; image: string | null }) => {
        let options: Array<{ name: string; value: string }> = [];
        try {
          if (v.options) {
            const parsed = JSON.parse(v.options);
            if (typeof parsed === 'object' && parsed !== null) {
              options = Object.entries(parsed).map(([name, value]) => ({ name, value: String(value) }));
            }
          }
        } catch {
          options = [];
        }
        return {
          id: v.id,
          sku: v.sku,
          price: v.price ?? product.price,
          salePrice: v.compareAtPrice && v.compareAtPrice > (v.price ?? product.price) ? (v.price ?? product.price) : null,
          stock: v.inventoryQty,
          options,
        };
      }),
      inventory: { available: product.inventoryQty },
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const transformed = transformProductToFeed(transformedProduct as any, baseUrl, currency);
    feedProducts.push(...transformed);
  }

  // Generate feeds
  const csv = generateCsvFeed(feedProducts);
  const xml = generateXmlFeed(feedProducts, store.name, baseUrl);

  return {
    csv,
    xml,
    productCount: feedProducts.length,
  };
}

/**
 * Generate feed URL for scheduled fetching
 *
 * @param storeId - Store ID
 * @param format - Feed format (csv or xml)
 * @returns Feed URL
 */
export function getFeedUrl(storeId: string, format: 'csv' | 'xml' = 'csv'): string {
  // Sanitize URL to remove trailing whitespace, CRLF characters, or slashes
  const rawBaseUrl = getAppUrl();
  const baseUrl = rawBaseUrl.trim().replace(/[\r\n]+/g, '').replace(/\/+$/, '');
  return `${baseUrl}/api/integrations/facebook/feed?storeId=${storeId}&format=${format}`;
}

