// Quick Invoice Download Test - Direct API and Button Check
import { test, expect } from '@playwright/test';

test.use({ storageState: '.auth/user.json' });

test.describe('Quick Invoice Download Test', () => {
  const storeSlug = 'demo-store';
  const testOrderId = 'tjiymf7krth5j8y5gqxal37p'; // Existing order in database

  test('should download invoice PDF directly', async ({ page }) => {
    console.log('\n🎯 QUICK INVOICE DOWNLOAD TEST');
    console.log('=' .repeat(50));

    // Navigate to success page
    const successUrl = `http://localhost:3000/store/${storeSlug}/checkout/success?orderId=${testOrderId}`;
    console.log(`📍 Navigating to: ${successUrl}`);
    
    await page.goto(successUrl, { waitUntil: 'networkidle', timeout: 30000 });
    console.log('✅ Page loaded\n');

    // Wait a bit for everything to render
    await page.waitForTimeout(2000);

    // Take screenshot
    await page.screenshot({ path: 'test-results/success-page.png', fullPage: true });
    console.log('📸 Screenshot saved\n');

    // Find invoice button - try multiple selectors
    console.log('🔍 Looking for invoice download button...');
    
    let invoiceButton;
    try {
      // Try finding by text content
      invoiceButton = page.locator('button:has-text("DOWNLOAD INVOICE")').first();
      await invoiceButton.waitFor({ state: 'visible', timeout: 10000 });
      console.log('✅ Found button by text');
    } catch{
      console.log('ℹ️  Button not found by text, trying other selectors...');
      // Try finding by emoji
      invoiceButton = page.locator('button').filter({ hasText: '📄' }).first();
      await invoiceButton.waitFor({ state: 'visible', timeout: 5000 });
      console.log('✅ Found button by emoji');
    }

    const buttonText = await invoiceButton.textContent();
    console.log(`📝 Button text: "${buttonText}"`);

    // Check if button is enabled
    const isDisabled = await invoiceButton.isDisabled();
    console.log(`🔘 Button enabled: ${!isDisabled}`);

    expect(isDisabled).toBeFalsy();
    console.log('✅ Button is clickable\n');

    // Click button and wait for download
    console.log('🖱️  Clicking download button...');
    
    const downloadPromise = page.waitForEvent('download', { timeout: 30000 });
    await invoiceButton.click();
    console.log('✅ Button clicked');

    console.log('⏳ Waiting for download...');
    const download = await downloadPromise;
    console.log('✅ Download started');

    const filename = download.suggestedFilename();
    console.log(`📥 Filename: ${filename}`);

    // Save file
    const filePath = `test-results/downloads/${filename}`;
    await download.saveAs(filePath);
    console.log(`💾 Saved to: ${filePath}\n`);

    // Verify file
    const fs = require('fs');
    const stats = fs.statSync(filePath);
    console.log(`📊 File size: ${stats.size} bytes`);
    
    expect(stats.size).toBeGreaterThan(1000);
    console.log('✅ File size is valid');

    // Check PDF header
    const buffer = fs.readFileSync(filePath);
    const pdfHeader = buffer.toString('utf-8', 0, 4);
    console.log(`📄 File header: ${pdfHeader}`);
    
    expect(pdfHeader).toBe('%PDF');
    console.log('✅ Valid PDF file\n');

    console.log('🎉 TEST PASSED - Invoice download works!');
    console.log('=' .repeat(50));
  });
});
