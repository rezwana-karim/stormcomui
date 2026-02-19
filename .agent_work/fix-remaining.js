// Phase 3: Fix remaining TypeScript errors
const fs = require('fs');
const path = require('path');

function fixFile(filePath, replacements) {
  if (!fs.existsSync(filePath)) {
    console.log('SKIP (not found): ' + filePath);
    return;
  }
  let content = fs.readFileSync(filePath, 'utf8');
  const original = content;
  
  for (const [search, replace] of replacements) {
    if (typeof search === 'string') {
      while (content.includes(search)) {
        content = content.replace(search, replace);
      }
    } else {
      content = content.replace(search, replace);
    }
  }
  
  if (content !== original) {
    fs.writeFileSync(filePath, content);
    console.log('Fixed: ' + filePath);
  } else {
    console.log('No changes: ' + filePath);
  }
}

// ============================================================================
// 1. order.service.ts - Product/ProductVariant in OrderItem includes + result access
// ============================================================================
fixFile('src/lib/services/order.service.ts', [
  // In OrderItem include context: Product: → product:, ProductVariant: → variant:
  [/(\s+)Product: \{/g, '$1product: {'],
  [/(\s+)ProductVariant: \{/g, '$1variant: {'],
  // Result access on items: item.Product → item.product, item.ProductVariant → item.variant  
  ['item.Product', 'item.product'],
  ['item.ProductVariant', 'item.variant'],
  // order.Customer → order.customer (in getInvoiceData)
  ['order.Customer', 'order.customer'],
]);

// ============================================================================
// 2. order-processing.service.ts - Product in ProductVariantInclude + result access
// ============================================================================
fixFile('src/lib/services/order-processing.service.ts', [
  // In ProductVariant include context: Product: → product:
  [/(\s+)Product: \{/g, '$1product: {'],
  // Result access: variant.Product → variant.product
  ['.Product', '.product'],
]);

// ============================================================================  
// 3. store.service.ts - Product in StoreCountOutputTypeSelect → products
// ============================================================================
fixFile('src/lib/services/store.service.ts', [
  // In _count select: Product: → products:
  ['Product: true', 'products: true'],
]);

// ============================================================================
// 4. src/app/api/orders/route.ts - .Customer → .customer (result access with include)
// ============================================================================
fixFile('src/app/api/orders/route.ts', [
  ['.Customer', '.customer'],
]);

// ============================================================================
// 5. src/app/api/orders/stream/route.ts - .Customer → .customer
// ============================================================================
fixFile('src/app/api/orders/stream/route.ts', [
  ['.Customer', '.customer'],
]);

// ============================================================================
// 6. src/app/api/store/[slug]/orders/route.ts - Product in ProductVariantWhereInput → product
// ============================================================================
fixFile('src/app/api/store/[slug]/orders/route.ts', [
  [/(\s+)Product: \{/g, '$1product: {'],
]);

// ============================================================================
// 7. src/app/api/store/[slug]/orders/track/route.ts - Product in OrderItemInclude → product
//    Also .Customer → .customer
// ============================================================================
fixFile('src/app/api/store/[slug]/orders/track/route.ts', [
  [/(\s+)Product: \{/g, '$1product: {'],
  ['.Customer', '.customer'],
]);

// ============================================================================
// 8. src/app/api/stores/[id]/custom-roles/route.ts - storeStaff → staff
// ============================================================================
fixFile('src/app/api/stores/[id]/custom-roles/route.ts', [
  ['storeStaff:', 'staff:'],
]);

// ============================================================================
// 9. src/app/store/[slug]/layout.tsx - category → categories in StoreInclude
//    Also .Category → need to check context
// ============================================================================
// Need to read this file to understand the specific fix needed
const layoutPath = 'src/app/store/[slug]/layout.tsx';
if (fs.existsSync(layoutPath)) {
  let content = fs.readFileSync(layoutPath, 'utf8');
  // Fix include key: category: → categories:
  content = content.replace(/category: \{/g, 'categories: {');
  content = content.replace(/category: true/g, 'categories: true');
  // Fix result access: .Category → .categories (it's an array relation on Store)
  content = content.replace(/\.Category\b/g, '.categories');
  fs.writeFileSync(layoutPath, content);
  console.log('Fixed: ' + layoutPath);
}

// ============================================================================
// 10. src/app/store/[slug]/components/product-card.tsx - .Category → .category
//     (Product has singular category relation)
// ============================================================================
fixFile('src/app/store/[slug]/components/product-card.tsx', [
  ['.Category', '.category'],
]);

// ============================================================================
// 11. src/app/store/[slug]/products/[productSlug]/page.tsx
//     - ProductVariant → variants in ProductInclude
//     - .Category → .category (Product singular relation)  
//     - .Brand → .brand (Product singular relation)
//     - .ProductVariant → .variants (Product plural relation)
// ============================================================================
fixFile('src/app/store/[slug]/products/[productSlug]/page.tsx', [
  // In Product include: ProductVariant: → variants:
  ['ProductVariant:', 'variants:'],
  // Result access (Product model):
  ['.Category', '.category'],
  ['.Brand', '.brand'],
  ['.ProductVariant', '.variants'],
]);

// ============================================================================
// 12. src/app/store/[slug]/categories/page.tsx - Product in CategoryCountOutputTypeSelect → products
//     Also _count issue - need include for _count
// ============================================================================
fixFile('src/app/store/[slug]/categories/page.tsx', [
  ['Product: true', 'products: true'],
]);

// ============================================================================
// 13. src/app/store/[slug]/page.tsx - Product in CategoryCountOutputTypeSelect → products
// ============================================================================
fixFile('src/app/store/[slug]/page.tsx', [
  ['Product: true', 'products: true'],
]);

// ============================================================================
// 14. playwright.config.ts - duplicate property (TS1117)
// ============================================================================
// Need to check what the duplicate property is
const playwrightPath = 'playwright.config.ts';
if (fs.existsSync(playwrightPath)) {
  let content = fs.readFileSync(playwrightPath, 'utf8');
  const lines = content.split('\n');
  // Line 60 has duplicate property - check what it is
  console.log('playwright.config.ts line 58-62:');
  for (let i = 57; i < Math.min(63, lines.length); i++) {
    console.log(`  ${i+1}: ${lines[i]}`);
  }
}

console.log('\n=== Phase 3 fixes complete ===');
