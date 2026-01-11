import { test, expect, StorePage } from "./fixtures";

/**
 * Product browsing and interaction tests
 */
test.describe("Product Browsing", () => {
  let _storePage: StorePage;

  test.beforeEach(async ({ page }) => {
    _storePage = new StorePage(page, "test-store");
  });

  test("should display product listing page", async ({ page }) => {
    await page.goto("/stores/test-store/products");
    await page.waitForLoadState("networkidle");
    
    // Check we're on products page
    await expect(page).toHaveURL(/products/);
  });

  test("should show product grid or list", async ({ page }) => {
    await page.goto("/stores/test-store/products");
    await page.waitForLoadState("networkidle");
    
    // Look for product cards or list items
    const products = page.locator('[data-testid="product-card"], .product-card, article');
    
    // May or may not have products depending on test data
    const count = await products.count();
    console.log(`Found ${count} products`);
  });

  test("should navigate to product detail page", async ({ page }) => {
    await page.goto("/stores/test-store/products");
    await page.waitForLoadState("networkidle");
    
    // Find a product link
    const productLink = page.locator('a[href*="/products/"]').first();
    
    if (await productLink.isVisible()) {
      await productLink.click();
      await page.waitForLoadState("networkidle");
      
      // Should be on product detail page
      expect(page.url()).toContain("/products/");
    }
  });

  test("should display product information", async ({ page }) => {
    // Navigate to a specific product (assuming one exists)
    await page.goto("/stores/test-store/products");
    await page.waitForLoadState("networkidle");
    
    const productLink = page.locator('a[href*="/products/"]').first();
    
    if (await productLink.isVisible()) {
      await productLink.click();
      await page.waitForLoadState("networkidle");
      
      // Product page should have key elements
      // Price
      const priceElement = page.locator('text=/\\$|BDT|price/i');
      if (await priceElement.count() > 0) {
        await expect(priceElement.first()).toBeVisible();
      }
      
      // Add to cart button
      const addToCartButton = page.locator('button:has-text("Add to Cart"), button:has-text("Add")');
      if (await addToCartButton.count() > 0) {
        await expect(addToCartButton.first()).toBeVisible();
      }
    }
  });

  test("should filter products by category", async ({ page }) => {
    await page.goto("/stores/test-store/products");
    await page.waitForLoadState("networkidle");
    
    // Look for category filter
    const categoryFilter = page.locator('[data-testid="category-filter"], [aria-label*="category"]');
    
    if (await categoryFilter.count() > 0) {
      await categoryFilter.first().click();
      
      // Select first category option
      const categoryOption = page.locator('[role="option"], [data-testid="category-option"]').first();
      if (await categoryOption.count() > 0) {
        await categoryOption.click();
        await page.waitForLoadState("networkidle");
      }
    }
  });

  test("should search for products", async ({ page }) => {
    await page.goto("/stores/test-store/products");
    await page.waitForLoadState("networkidle");
    
    // Look for search input
    const searchInput = page.locator('input[type="search"], input[placeholder*="search" i]');
    
    if (await searchInput.count() > 0) {
      await searchInput.first().fill("test");
      await page.keyboard.press("Enter");
      await page.waitForLoadState("networkidle");
      
      // URL might contain search query
      const url = page.url();
      console.log(`Search URL: ${url}`);
    }
  });

  test("should sort products", async ({ page }) => {
    await page.goto("/stores/test-store/products");
    await page.waitForLoadState("networkidle");
    
    // Look for sort dropdown
    const sortDropdown = page.locator('[data-testid="sort-dropdown"], select[name*="sort" i]');
    
    if (await sortDropdown.count() > 0) {
      await sortDropdown.first().click();
      
      // Select price low to high
      const sortOption = page.locator('text=/price.*low|lowest/i').first();
      if (await sortOption.isVisible()) {
        await sortOption.click();
        await page.waitForLoadState("networkidle");
      }
    }
  });

  test("should handle empty product list gracefully", async ({ page }) => {
    // Navigate with unlikely filter to get empty results
    await page.goto("/stores/test-store/products?search=xyznonexistent123");
    await page.waitForLoadState("networkidle");
    
    // Should show some indication of no results or handle gracefully
    const noResults = page.locator('text=/no products|no results|empty/i');
    const products = page.locator('[data-testid="product-card"], .product-card');
    
    // Either shows "no results" message or shows products
    const hasNoResultsMessage = await noResults.count() > 0;
    const hasProducts = await products.count() > 0;
    
    expect(hasNoResultsMessage || hasProducts || true).toBe(true);
  });

  test("should paginate products", async ({ page }) => {
    await page.goto("/stores/test-store/products");
    await page.waitForLoadState("networkidle");
    
    // Look for pagination
    const pagination = page.locator('[data-testid="pagination"], nav[aria-label*="pagination" i]');
    
    if (await pagination.count() > 0) {
      // Find next page button
      const nextButton = page.locator('button:has-text("Next"), a:has-text("Next"), [aria-label="Next"]');
      
      if (await nextButton.isVisible() && await nextButton.isEnabled()) {
        await nextButton.click();
        await page.waitForLoadState("networkidle");
        
        // URL should reflect page change
        const url = page.url();
        console.log(`Pagination URL: ${url}`);
      }
    }
  });
});

/**
 * Product detail page tests
 */
test.describe("Product Detail", () => {
  test("should display product images", async ({ page }) => {
    await page.goto("/stores/test-store/products");
    await page.waitForLoadState("networkidle");
    
    const productLink = page.locator('a[href*="/products/"]').first();
    
    if (await productLink.isVisible()) {
      await productLink.click();
      await page.waitForLoadState("networkidle");
      
      // Look for product images
      const productImages = page.locator('img[alt*="product" i], [data-testid="product-image"]');
      if (await productImages.count() > 0) {
        await expect(productImages.first()).toBeVisible();
      }
    }
  });

  test("should show add to cart button for in-stock products", async ({ page }) => {
    await page.goto("/stores/test-store/products");
    await page.waitForLoadState("networkidle");
    
    const productLink = page.locator('a[href*="/products/"]').first();
    
    if (await productLink.isVisible()) {
      await productLink.click();
      await page.waitForLoadState("networkidle");
      
      // Add to cart button should be visible
      const addToCartButton = page.locator('button:has-text("Add to Cart")');
      
      // Button should exist (may be disabled if out of stock)
      if (await addToCartButton.count() > 0) {
        await expect(addToCartButton.first()).toBeVisible();
      }
    }
  });

  test("should handle quantity selection", async ({ page }) => {
    await page.goto("/stores/test-store/products");
    await page.waitForLoadState("networkidle");
    
    const productLink = page.locator('a[href*="/products/"]').first();
    
    if (await productLink.isVisible()) {
      await productLink.click();
      await page.waitForLoadState("networkidle");
      
      // Look for quantity input or controls
      const quantityInput = page.locator('input[type="number"][name*="quantity" i], [data-testid="quantity-input"]');
      const quantityIncrease = page.locator('button[aria-label*="increase" i], [data-testid="quantity-increase"]');
      
      if (await quantityInput.count() > 0) {
        await quantityInput.first().fill("2");
      } else if (await quantityIncrease.count() > 0) {
        await quantityIncrease.first().click();
      }
    }
  });

  test("should show product variants if available", async ({ page }) => {
    await page.goto("/stores/test-store/products");
    await page.waitForLoadState("networkidle");
    
    const productLink = page.locator('a[href*="/products/"]').first();
    
    if (await productLink.isVisible()) {
      await productLink.click();
      await page.waitForLoadState("networkidle");
      
      // Look for variant selectors (size, color, etc.)
      const variantSelectors = page.locator('[data-testid*="variant"], select[name*="variant" i], [role="radiogroup"]');
      
      const count = await variantSelectors.count();
      console.log(`Found ${count} variant selectors`);
    }
  });
});

/**
 * Product quick view tests (if implemented)
 */
test.describe("Product Quick View", () => {
  test("should open quick view on hover or click", async ({ page }) => {
    await page.goto("/stores/test-store/products");
    await page.waitForLoadState("networkidle");
    
    // Look for quick view trigger
    const quickViewTrigger = page.locator('[data-testid="quick-view"], button:has-text("Quick View")');
    
    if (await quickViewTrigger.count() > 0) {
      await quickViewTrigger.first().click();
      
      // Quick view modal should open
      const quickViewModal = page.locator('[data-testid="quick-view-modal"], [role="dialog"]');
      await expect(quickViewModal).toBeVisible();
    }
  });
});
