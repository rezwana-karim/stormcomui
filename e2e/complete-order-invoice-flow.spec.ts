import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

test.describe('Complete Order and Invoice Download Flow', () => {
  const testEmail = `test-${Date.now()}@example.com`;
  let orderId: string | null = null;

  test('should complete full checkout flow and download invoice', async ({ page }) => {
    // Step 1: Navigate to storefront
    console.log('🏪 Step 1: Navigating to demo store...');
    await page.goto('http://localhost:3000/store/demo-store');
    await expect(page).toHaveTitle(/Demo Store/);
    console.log('✅ Store loaded');

    // Step 2: Navigate to products
    console.log('🛍️  Step 2: Browsing products...');
    await page.goto('http://localhost:3000/store/demo-store/products');
    await page.waitForSelector('[data-testid="product-card"], .product-card, article', { timeout: 10000 });
    console.log('✅ Products page loaded');

    // Step 3: Click first product
    console.log('🔍 Step 3: Clicking first product...');
    const firstProduct = page.locator('[data-testid="product-card"], .product-card, article').first();
    await firstProduct.waitFor({ state: 'visible' });
    await firstProduct.click();
    await page.waitForURL(/\/products\/.+/);
    console.log('✅ Product details page loaded');

    // Step 4: Add to cart
    console.log('🛒 Step 4: Adding product to cart...');
    const addToCartButton = page.locator('button:has-text("Add to Cart"), button:has-text("Add to cart")').first();
    await addToCartButton.waitFor({ state: 'visible', timeout: 10000 });
    await addToCartButton.click();
    
    // Wait for toast notification or cart update
    await page.waitForTimeout(2000);
    console.log('✅ Product added to cart');

    // Step 5: Go to cart
    console.log('🛒 Step 5: Going to cart...');
    await page.goto('http://localhost:3000/store/demo-store/cart');
    await page.waitForSelector('h1, h2', { timeout: 10000 });
    console.log('✅ Cart page loaded');

    // Step 6: Proceed to checkout
    console.log('💳 Step 6: Proceeding to checkout...');
    const checkoutButton = page.locator('button:has-text("Checkout"), button:has-text("Proceed to Checkout"), a:has-text("Checkout")').first();
    await checkoutButton.waitFor({ state: 'visible', timeout: 10000 });
    await checkoutButton.click();
    await page.waitForURL(/\/checkout/);
    console.log('✅ Checkout page loaded');

    // Step 7: Fill checkout form
    console.log('📝 Step 7: Filling checkout form...');
    
    // Customer Information
    await page.fill('input[name="email"], input[id="email"]', testEmail);
    await page.fill('input[name="firstName"], input[id="firstName"]', 'Test');
    await page.fill('input[name="lastName"], input[id="lastName"]', 'User');
    await page.fill('input[name="phone"], input[id="phone"]', '+1234567890');
    
    // Shipping Address
    await page.fill('input[name="shippingAddress"], input[name="address"], textarea[name="shippingAddress"]', '123 Test Street');
    await page.fill('input[name="shippingCity"], input[name="city"]', 'Dhaka');
    await page.fill('input[name="shippingState"], input[name="state"]', 'Dhaka');
    await page.fill('input[name="shippingPostalCode"], input[name="postalCode"]', '1000');
    
    // Select country if dropdown exists
    const countrySelect = page.locator('select[name="shippingCountry"], select[name="country"]');
    if (await countrySelect.count() > 0) {
      await countrySelect.selectOption({ label: 'Bangladesh' });
    }

    // Select delivery location if exists
    const deliveryLocation = page.locator('select[name="deliveryLocation"]');
    if (await deliveryLocation.count() > 0) {
      await deliveryLocation.selectOption({ index: 1 });
    }

    console.log('✅ Form filled');

    // Step 8: Place order
    console.log('🎯 Step 8: Placing order...');
    const placeOrderButton = page.locator('button:has-text("Place Order"), button:has-text("Complete Order")').first();
    await placeOrderButton.waitFor({ state: 'visible', timeout: 10000 });
    await placeOrderButton.click();

    // Step 9: Wait for success page
    console.log('⏳ Step 9: Waiting for success page...');
    await page.waitForURL(/\/checkout\/success/, { timeout: 30000 });
    console.log('✅ Success page loaded!');

    // Extract order ID from URL
    const url = page.url();
    const urlParams = new URLSearchParams(url.split('?')[1]);
    orderId = urlParams.get('orderId');
    console.log('📦 Order ID:', orderId);
    
    expect(orderId).toBeTruthy();
    expect(orderId).toMatch(/^[a-z0-9]{20,30}$/); // CUID format

    // Step 10: Verify success page content
    console.log('🔍 Step 10: Verifying success page...');
    await expect(page.locator('h1, h2')).toContainText(/Order Confirmed|Success|Thank you/i);
    console.log('✅ Success message found');

    // Step 11: Find and verify invoice download button
    console.log('🔍 Step 11: Looking for invoice download button...');
    
    // Wait for the button to be visible
    const invoiceButton = page.locator('button:has-text("DOWNLOAD INVOICE"), button:has-text("Download Invoice")').first();
    await invoiceButton.waitFor({ state: 'visible', timeout: 10000 });
    console.log('✅ Invoice download button is visible!');

    // Verify button is enabled
    await expect(invoiceButton).toBeEnabled();
    console.log('✅ Invoice button is enabled');

    // Step 12: Download invoice
    console.log('📥 Step 12: Downloading invoice...');
    
    // Set up download listener
    const downloadPromise = page.waitForEvent('download', { timeout: 30000 });
    
    // Click download button
    await invoiceButton.click();
    console.log('🖱️  Clicked invoice button');

    // Wait for download
    const download = await downloadPromise;
    console.log('📄 Download started');

    // Check download filename
    const filename = download.suggestedFilename();
    console.log('📝 Downloaded filename:', filename);
    expect(filename).toMatch(/^invoice-.*\.pdf$/);

    // Save download to verify it's a valid PDF
    const downloadPath = path.join(__dirname, '../test-results', filename);
    await download.saveAs(downloadPath);
    console.log('💾 Saved to:', downloadPath);

    // Verify file exists and has content
    const stats = fs.statSync(downloadPath);
    console.log('📊 File size:', stats.size, 'bytes');
    expect(stats.size).toBeGreaterThan(1000); // PDF should be at least 1KB
    console.log('✅ PDF file downloaded successfully!');

    // Step 13: Verify we can navigate to order tracking
    console.log('🔍 Step 13: Testing order tracking link...');
    const trackingLink = page.locator('a:has-text("Track"), a:has-text("Track Your Order")').first();
    if (await trackingLink.count() > 0) {
      await trackingLink.click();
      await page.waitForURL(/\/orders\/track/);
      console.log('✅ Order tracking page accessible');
    } else {
      console.log('ℹ️  No tracking link found (optional)');
    }

    console.log('\n═══════════════════════════════════════════════');
    console.log('🎉 ALL TESTS PASSED!');
    console.log('═══════════════════════════════════════════════');
    console.log('✅ Order placed successfully');
    console.log('✅ Success page loaded with order ID');
    console.log('✅ Invoice download button visible and working');
    console.log('✅ PDF invoice downloaded successfully');
    console.log(`📦 Order ID: ${orderId}`);
    console.log(`📧 Customer Email: ${testEmail}`);
    console.log('═══════════════════════════════════════════════\n');
  });
});
