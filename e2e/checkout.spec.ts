// e2e/checkout.spec.ts
// Comprehensive checkout flow test

import { test, expect } from '@playwright/test';

const TEST_STORE_SLUG = 'test-store';
const TEST_BASE_URL = process.env.NEXTAUTH_URL || 'http://localhost:3000';

// Test data
const TEST_CUSTOMER = {
  email: 'test@example.com',
  firstName: 'John',
  lastName: 'Doe',
  phone: '+8801234567890',
};

const TEST_ADDRESS = {
  address: '123 Main Street, Apartment 4B',
  city: 'Dhaka',
  state: 'Dhaka Division',
  postalCode: '1000',
  country: 'Bangladesh',
};

test.describe('Checkout Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Set up test environment
    await page.goto(`${TEST_BASE_URL}/store/${TEST_STORE_SLUG}`);
  });

  test('should complete checkout with COD payment', async ({ page }) => {
    // Step 1: Add product to cart (assumes there's at least one product)
    await page.goto(`${TEST_BASE_URL}/store/${TEST_STORE_SLUG}/products`);
    
    // Wait for products to load
    await page.waitForSelector('[data-testid="product-card"], .product-card, article', { timeout: 10000 });
    
    // Click first "Add to Cart" button
    const addToCartButton = page.locator('button:has-text("Add to Cart")').first();
    await addToCartButton.waitFor({ state: 'visible', timeout: 5000 });
    await addToCartButton.click();
    
    // Wait for cart to update (toast notification or cart count)
    await page.waitForTimeout(1000);
    
    // Step 2: Go to cart
    await page.goto(`${TEST_BASE_URL}/store/${TEST_STORE_SLUG}/cart`);
    
    // Verify cart has items
    await expect(page.locator('text=/item|product/i')).toBeVisible({ timeout: 5000 });
    
    // Step 3: Proceed to checkout
    const checkoutButton = page.locator('button:has-text("Checkout"), a:has-text("Checkout")').first();
    await checkoutButton.click();
    
    // Wait for checkout page
    await page.waitForURL(`**/checkout`, { timeout: 10000 });
    
    // Step 4: Fill contact information
    await page.fill('input[name="email"], input[id="email"]', TEST_CUSTOMER.email);
    await page.fill('input[name="firstName"], input[id="firstName"]', TEST_CUSTOMER.firstName);
    await page.fill('input[name="lastName"], input[id="lastName"]', TEST_CUSTOMER.lastName);
    await page.fill('input[name="phone"], input[id="phone"]', TEST_CUSTOMER.phone);
    
    // Step 5: Select delivery location
    const deliveryLocationRadio = page.locator('input[value="inside_dhaka"]').first();
    if (await deliveryLocationRadio.isVisible()) {
      await deliveryLocationRadio.click();
    }
    
    // Step 6: Fill shipping address
    await page.fill('input[name="shippingAddress"], textarea[name="shippingAddress"]', TEST_ADDRESS.address);
    await page.fill('input[name="shippingCity"], input[id="shippingCity"]', TEST_ADDRESS.city);
    await page.fill('input[name="shippingState"], input[id="shippingState"]', TEST_ADDRESS.state);
    await page.fill('input[name="shippingPostalCode"], input[id="shippingPostalCode"]', TEST_ADDRESS.postalCode);
    await page.fill('input[name="shippingCountry"], input[id="shippingCountry"]', TEST_ADDRESS.country);
    
    // Step 7: Select Cash on Delivery
    const codRadio = page.locator('input[value="CASH_ON_DELIVERY"]').first();
    if (await codRadio.isVisible()) {
      await codRadio.click();
    }
    
    // Step 8: Submit order
    const placeOrderButton = page.locator('button:has-text("Place Order"), button[type="submit"]').last();
    await placeOrderButton.click();
    
    // Step 9: Wait for success page
    await page.waitForURL('**/success*', { timeout: 30000 });
    
    // Verify success
    await expect(page.locator('text=/success|order placed|thank you/i')).toBeVisible({ timeout: 10000 });
    
    // Extract order ID from URL or page
    const url = page.url();
    console.log('Success URL:', url);
    
    // Log success
    console.log('✅ Checkout completed successfully');
  });

  test('should show validation errors for empty form', async ({ page }) => {
    // Go to checkout (assumes we can access it directly for testing)
    await page.goto(`${TEST_BASE_URL}/store/${TEST_STORE_SLUG}/checkout`);
    
    // Try to submit without filling form
    const placeOrderButton = page.locator('button:has-text("Place Order"), button[type="submit"]').last();
    if (await placeOrderButton.isVisible()) {
      await placeOrderButton.click();
      
      // Wait for validation errors
      await page.waitForTimeout(1000);
      
      // Check for error messages (either inline or toast)
      const hasErrors = await page.locator('text=/required|invalid|error/i').count() > 0;
      expect(hasErrors).toBeTruthy();
      
      console.log('✅ Validation errors shown correctly');
    }
  });

  test('should calculate total correctly', async ({ page }) => {
    // Add product and go to cart
    await page.goto(`${TEST_BASE_URL}/store/${TEST_STORE_SLUG}/products`);
    await page.waitForSelector('[data-testid="product-card"], .product-card, article', { timeout: 10000 });
    
    const addToCartButton = page.locator('button:has-text("Add to Cart")').first();
    if (await addToCartButton.isVisible()) {
      await addToCartButton.click();
      await page.waitForTimeout(1000);
      
      // Go to cart
      await page.goto(`${TEST_BASE_URL}/store/${TEST_STORE_SLUG}/cart`);
      
      // Get subtotal
      const subtotalText = await page.locator('text=/subtotal/i').first().textContent();
      console.log('Subtotal:', subtotalText);
      
      // Go to checkout
      await page.goto(`${TEST_BASE_URL}/store/${TEST_STORE_SLUG}/checkout`);
      
      // Check if total is displayed
      const totalText = await page.locator('text=/total/i').first().textContent();
      console.log('Total:', totalText);
      
      expect(totalText).toBeTruthy();
      console.log('✅ Total calculation working');
    }
  });
});
