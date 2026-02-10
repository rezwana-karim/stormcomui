import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

test.describe('Invoice Download from Success Page', () => {
  // Using an existing order ID from the database
  const testOrderId = 'tjiymf7krth5j8y5gqxal37p';
  const storeSlug = 'demo-store';

  test('should show invoice download button and download PDF', async ({ page }) => {
    console.log('═══════════════════════════════════════════════');
    console.log('🧪 TESTING INVOICE DOWNLOAD FUNCTIONALITY');
    console.log('═══════════════════════════════════════════════\n');

    // Step 1: Navigate directly to success page with order ID
    console.log('🎯 Step 1: Navigating to success page...');
    const successUrl = `http://localhost:3000/store/${storeSlug}/checkout/success?orderId=${testOrderId}`;
    console.log('🔗 URL:', successUrl);
    
    await page.goto(successUrl);
    await page.waitForLoadState('networkidle');
    console.log('✅ Success page loaded\n');

    // Step 2: Verify page title and success message
    console.log('🔍 Step 2: Verifying success page content...');
    await expect(page.locator('h1, h2').first()).toContainText(/Order Confirmed|Success|Thank|Congratulations/i, { timeout: 10000 });
    console.log('✅ Success message found\n');

    // Step 3: Look for invoice download button
    console.log('📥 Step 3: Looking for invoice download button...');
    
    // Multiple possible button selectors
    const invoiceButton = page.locator('button').filter({ hasText: /DOWNLOAD INVOICE|Download Invoice|Invoice/i }).first();
    
    // Wait for button to be visible
    await invoiceButton.waitFor({ state: 'visible', timeout: 15000 });
    console.log('✅ Invoice download button is VISIBLE!');
    
    //Get button text
    const buttonText = await invoiceButton.textContent();
    console.log('📝 Button text:', buttonText);
    
    // Verify button is enabled
    await expect(invoiceButton).toBeEnabled();
    console.log('✅ Invoice button is ENABLED\n');

    // Step 4: Download invoice
    console.log('📥 Step 4: Downloading invoice PDF...');
    
    // Set up download listener BEFORE clicking
    const downloadPromise = page.waitForEvent('download', { timeout: 30000 });
    
    // Click the button
    await invoiceButton.click();
    console.log('🖱️  Clicked download button');
    console.log('⏳ Waiting for download to start...');

    // Wait for download to complete
    const download = await downloadPromise;
    console.log('📄 Download event received!');

    // Get filename
    const filename = download.suggestedFilename();
    console.log('📝 Filename:', filename);
    expect(filename).toMatch(/^invoice-.*\.pdf$/);
    console.log('✅ Filename format is correct\n');

    // Step 5: Save and verify PDF file
    console.log('💾 Step 5: Saving and verifying PDF...');
    
    const downloadDir = path.join(__dirname, '../test-results/downloads');
    if (!fs.existsSync(downloadDir)) {
      fs.mkdirSync(downloadDir, { recursive: true });
    }
    
    const downloadPath = path.join(downloadDir, filename);
    await download.saveAs(downloadPath);
    console.log('📁 Saved to:', downloadPath);

    // Verify file exists
    expect(fs.existsSync(downloadPath)).toBeTruthy();
    console.log('✅ File exists');

    // Verify file size
    const stats =fs.statSync(downloadPath);
    console.log('📊 File size:', stats.size, 'bytes');
    expect(stats.size).toBeGreaterThan(1000); // PDF should be at least 1KB
    console.log('✅ File size is valid');

    // Verify PDF header (basic check)
    const fileBuffer = fs.readFileSync(downloadPath);
    const pdfHeader = fileBuffer.toString('utf8', 0, 4);
    expect(pdfHeader).toBe('%PDF');
    console.log('✅ File is a valid PDF\n');

    console.log('═══════════════════════════════════════════════');
    console.log('🎉 ALL TESTS PASSED!');
    console.log('═══════════════════════════════════════════════');
    console.log('✅ Success page loaded successfully');
    console.log('✅ Invoice button is visible and enabled');
    console.log('✅ PDF invoice downloaded successfully');
    console.log('✅ PDF file is valid and has content');
    console.log(`📦 Order ID: ${testOrderId}`);
    console.log(`📄 PDF File: ${filename}`);
    console.log(`📊 File Size: ${stats.size} bytes`);
    console.log('═══════════════════════════════════════════════\n');
  });

  test('should display order details on success page', async ({ page }) => {
    console.log('📋 Testing order details display...\n');

    const successUrl = `http://localhost:3000/store/${storeSlug}/checkout/success?orderId=${testOrderId}`;
    await page.goto(successUrl);
    await page.waitForLoadState('networkidle');

    // Check for order number display
    const orderNumberRegex = /ORD-\d{8}-\d{4}/;
    const hasOrderNumber = await page.locator('body').textContent();
    expect(hasOrderNumber).toMatch(orderNumberRegex);
    console.log('✅ Order number is displayed');

    // Check for "Continue Shopping" or similar links
    const continueButton = page.locator('button, a').filter({ hasText: /Continue Shopping|Back to Store|Shop More/i }).first();
    if (await continueButton.count() > 0) {
      await expect(continueButton).toBeVisible();
      console.log('✅ Navigation buttons are present');
    }

    console.log('✅ Order details test passed\n');
  });
});
