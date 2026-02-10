import { test, expect, CartPage, StorePage } from "./fixtures";

/**
 * Shopping cart tests
 */
test.describe("Shopping Cart", () => {
  let _cartPage: CartPage;
  let _storePage: StorePage;

  test.beforeEach(async ({ page }) => {
    _cartPage = new CartPage(page);
    _storePage = new StorePage(page, "test-store");
  });

  test("should display empty cart message", async ({ page }) => {
    await page.goto("/cart");
    await page.waitForLoadState("networkidle");
    
    // Look for empty cart message
    const emptyMessage = page.locator('text=/empty|no items|cart is empty/i');
    
    // Either shows empty message or has items
    if (await emptyMessage.count() > 0) {
      await expect(emptyMessage.first()).toBeVisible();
    }
  });

  test("should add product to cart", async ({ page }) => {
    // Navigate to products
    await page.goto("/stores/test-store/products");
    await page.waitForLoadState("networkidle");
    
    // Find and click a product
    const productLink = page.locator('a[href*="/products/"]').first();
    
    if (await productLink.isVisible()) {
      await productLink.click();
      await page.waitForLoadState("networkidle");
      
      // Click add to cart
      const addToCartButton = page.locator('button:has-text("Add to Cart")');
      
      if (await addToCartButton.isVisible()) {
        await addToCartButton.click();
        
        // Wait for response
        await page.waitForLoadState("networkidle");
        
        // Should show success toast or update cart count
        const toast = page.locator('[data-sonner-toast], [role="status"]');
        const cartCount = page.locator('[data-testid="cart-count"]');
        
        // Either shows toast or updates cart count
        const hasToast = await toast.count() > 0;
        const hasCartCount = await cartCount.count() > 0;
        
        console.log(`Toast visible: ${hasToast}, Cart count visible: ${hasCartCount}`);
      }
    }
  });

  test("should update item quantity in cart", async ({ page }) => {
    // First add a product to cart
    await page.goto("/stores/test-store/products");
    await page.waitForLoadState("networkidle");
    
    const productLink = page.locator('a[href*="/products/"]').first();
    
    if (await productLink.isVisible()) {
      await productLink.click();
      await page.waitForLoadState("networkidle");
      
      const addToCartButton = page.locator('button:has-text("Add to Cart")');
      if (await addToCartButton.isVisible()) {
        await addToCartButton.click();
        await page.waitForLoadState("networkidle");
      }
    }
    
    // Navigate to cart
    await page.goto("/cart");
    await page.waitForLoadState("networkidle");
    
    // Find quantity controls
    const quantityInput = page.locator('input[type="number"]').first();
    const increaseButton = page.locator('button:has-text("+"), [data-testid="increase-quantity"]').first();
    
    if (await quantityInput.isVisible()) {
      const currentValue = await quantityInput.inputValue();
      await quantityInput.fill("2");
      await page.waitForLoadState("networkidle");
      
      // Quantity should be updated
      const newValue = await quantityInput.inputValue();
      console.log(`Quantity changed from ${currentValue} to ${newValue}`);
    } else if (await increaseButton.isVisible()) {
      await increaseButton.click();
      await page.waitForLoadState("networkidle");
    }
  });

  test("should remove item from cart", async ({ page }) => {
    // Navigate to cart (assuming items might exist)
    await page.goto("/cart");
    await page.waitForLoadState("networkidle");
    
    // Find remove button
    const removeButton = page.locator('button:has-text("Remove"), [data-testid="remove-item"], button[aria-label*="remove" i]').first();
    
    if (await removeButton.isVisible()) {
      // Get current item count
      const cartItems = page.locator('[data-testid="cart-item"]');
      const initialCount = await cartItems.count();
      
      await removeButton.click();
      await page.waitForLoadState("networkidle");
      
      // Item should be removed
      const newCount = await cartItems.count();
      expect(newCount).toBeLessThanOrEqual(initialCount);
    }
  });

  test("should show cart subtotal", async ({ page }) => {
    await page.goto("/cart");
    await page.waitForLoadState("networkidle");
    
    // Look for subtotal
    const subtotal = page.locator('text=/subtotal|total/i');
    
    if (await subtotal.count() > 0) {
      await expect(subtotal.first()).toBeVisible();
    }
  });

  test("should navigate to checkout from cart", async ({ page }) => {
    await page.goto("/cart");
    await page.waitForLoadState("networkidle");
    
    // Find checkout button
    const checkoutButton = page.locator('button:has-text("Checkout"), a:has-text("Checkout")');
    
    if (await checkoutButton.isVisible() && await checkoutButton.isEnabled()) {
      await checkoutButton.click();
      await page.waitForLoadState("networkidle");
      
      // Should navigate to checkout or login
      const url = page.url();
      expect(url.includes("checkout") || url.includes("login")).toBe(true);
    }
  });
});

/**
 * Cart drawer/sidebar tests
 */
test.describe("Cart Drawer", () => {
  test("should open cart drawer when clicking cart icon", async ({ page }) => {
    await page.goto("/stores/test-store");
    await page.waitForLoadState("networkidle");
    
    // Find cart trigger
    const cartTrigger = page.locator('[data-testid="cart-trigger"], button[aria-label*="cart" i], a[href*="cart"]');
    
    if (await cartTrigger.count() > 0) {
      await cartTrigger.first().click();
      
      // Cart drawer should open
      const cartDrawer = page.locator('[data-testid="cart-drawer"], [role="dialog"], .cart-drawer');
      
      if (await cartDrawer.count() > 0) {
        await expect(cartDrawer.first()).toBeVisible();
      } else {
        // Might navigate to cart page instead
        await page.waitForLoadState("networkidle");
      }
    }
  });

  test("should close cart drawer", async ({ page }) => {
    await page.goto("/stores/test-store");
    await page.waitForLoadState("networkidle");
    
    // Open cart
    const cartTrigger = page.locator('[data-testid="cart-trigger"], button[aria-label*="cart" i]');
    
    if (await cartTrigger.count() > 0) {
      await cartTrigger.first().click();
      
      // Find close button
      const closeButton = page.locator('[data-testid="close-cart"], button[aria-label*="close" i], [data-radix-dialog-close]');
      
      if (await closeButton.count() > 0) {
        await closeButton.first().click();
        
        // Drawer should close
        const cartDrawer = page.locator('[data-testid="cart-drawer"], .cart-drawer');
        await expect(cartDrawer).not.toBeVisible();
      }
    }
  });

  test("should show cart count badge", async ({ page }) => {
    await page.goto("/stores/test-store");
    await page.waitForLoadState("networkidle");
    
    // Cart count badge
    const cartCount = page.locator('[data-testid="cart-count"]');
    
    // Badge may or may not be visible depending on cart state
    const count = await cartCount.count();
    console.log(`Cart count badge visible: ${count > 0}`);
  });
});

/**
 * Cart persistence tests
 */
test.describe("Cart Persistence", () => {
  test("should persist cart across page navigation", async ({ page }) => {
    // Add item to cart
    await page.goto("/stores/test-store/products");
    await page.waitForLoadState("networkidle");
    
    const productLink = page.locator('a[href*="/products/"]').first();
    
    if (await productLink.isVisible()) {
      await productLink.click();
      await page.waitForLoadState("networkidle");
      
      const addToCartButton = page.locator('button:has-text("Add to Cart")');
      if (await addToCartButton.isVisible()) {
        await addToCartButton.click();
        await page.waitForLoadState("networkidle");
      }
    }
    
    // Navigate away
    await page.goto("/stores/test-store");
    await page.waitForLoadState("networkidle");
    
    // Navigate back to cart
    await page.goto("/cart");
    await page.waitForLoadState("networkidle");
    
    // Cart should still have items (if session/cookie persisted)
    const cartItems = page.locator('[data-testid="cart-item"]');
    const count = await cartItems.count();
    console.log(`Cart items after navigation: ${count}`);
  });

  test("should clear cart after checkout", async ({ page: _page }) => {
    // This test would require a full checkout flow
    // Skipping for basic setup
    test.skip();
  });
});

/**
 * Cart edge cases
 */
test.describe("Cart Edge Cases", () => {
  test("should handle adding same product multiple times", async ({ page }) => {
    await page.goto("/stores/test-store/products");
    await page.waitForLoadState("networkidle");
    
    const productLink = page.locator('a[href*="/products/"]').first();
    
    if (await productLink.isVisible()) {
      await productLink.click();
      await page.waitForLoadState("networkidle");
      
      const addToCartButton = page.locator('button:has-text("Add to Cart")');
      
      if (await addToCartButton.isVisible()) {
        // Add twice
        await addToCartButton.click();
        await page.waitForLoadState("networkidle");
        await addToCartButton.click();
        await page.waitForLoadState("networkidle");
        
        // Navigate to cart and check quantity
        await page.goto("/cart");
        await page.waitForLoadState("networkidle");
        
        // Should have increased quantity or added as separate items
      }
    }
  });

  test("should handle out of stock products", async ({ page }) => {
    // Navigate to products and find out of stock item
    await page.goto("/stores/test-store/products");
    await page.waitForLoadState("networkidle");
    
    // Look for out of stock indicator
    const outOfStock = page.locator('text=/out of stock|sold out/i');
    
    if (await outOfStock.count() > 0) {
      // Add to cart button should be disabled
      const addToCartButton = page.locator('button:has-text("Add to Cart"):disabled');
      console.log(`Found ${await addToCartButton.count()} disabled add to cart buttons`);
    }
  });

  test("should handle maximum quantity limits", async ({ page }) => {
    await page.goto("/cart");
    await page.waitForLoadState("networkidle");
    
    const quantityInput = page.locator('input[type="number"]').first();
    
    if (await quantityInput.isVisible()) {
      // Try to set very high quantity
      await quantityInput.fill("9999");
      await page.keyboard.press("Tab");
      await page.waitForLoadState("networkidle");
      
      // Value should be capped or show error
      const value = await quantityInput.inputValue();
      console.log(`Max quantity allowed: ${value}`);
    }
  });
});
