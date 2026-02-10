import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';

// Use an existing order ID from previous tests
const EXISTING_ORDER_ID = 'tkb5gl72pkc326lr2dovrcuv';
const STORE_SLUG = 'demo-store';

// Create test-results directory
if (!fs.existsSync('test-results')) {
  fs.mkdirSync('test-results');
}

async function testInvoiceButton() {
  console.log('🚀 Testing Invoice Download Button\n');
  console.log(`📦 Order ID: ${EXISTING_ORDER_ID}`);
  console.log(`🏪 Store: ${STORE_SLUG}\n`);

  const browser = await chromium.launch({
    headless: false,
    slowMo: 300,
  });

  const context = await browser.newContext({
    acceptDownloads: true,
    viewport: { width: 1400, height: 900 },
  });

  const page = await context.newPage();

  // Log browser console
  page.on('console', (msg) => {
    const text = msg.text();
    if (text.includes('🎯') || text.includes('SUCCESS') || text.includes('Order') || text.includes('Store')) {
      console.log(`   [Browser] ${text}`);
    }
  });

  try {
    console.log('📍 Step 1: Navigating to success page...');
    await page.goto(
      `http://localhost:3000/store/${STORE_SLUG}/checkout/success?orderId=${EXISTING_ORDER_ID}`,
      { waitUntil: 'networkidle', timeout: 15000 }
    );
    console.log('✅ Page loaded\n');

    // Wait for React hydration
    await page.waitForTimeout(2000);

    console.log('📍 Step 2: Taking screenshot...');
    await page.screenshot({
      path: 'test-results/invoice-button-test.png',
      fullPage: true,
    });
    console.log('✅ Screenshot saved: test-results/invoice-button-test.png\n');

    console.log('📍 Step 3: Searching for invoice button...');
    
    // Check page content
    const content = await page.content();
    const hasDownloadInvoice = content.includes('DOWNLOAD INVOICE') || content.includes('Download Invoice');
    const hasGreen600 = content.includes('bg-green-600');
    const hasDownloadIcon = content.includes('Download');
    
    console.log(`   Page check:`);
    console.log(`   - Contains "DOWNLOAD INVOICE": ${hasDownloadInvoice}`);
    console.log(`   - Contains "bg-green-600": ${hasGreen600}`);
    console.log(`   - Contains "Download": ${hasDownloadIcon}\n`);

    // Get all buttons
    const allButtons = await page.locator('button').all();
    console.log(`   Total buttons found: ${allButtons.length}`);
    
    for (let i = 0; i < allButtons.length; i++) {
      const text = (await allButtons[i].textContent()).trim().replace(/\s+/g, ' ');
      const classes = await allButtons[i].getAttribute('class');
      
      if (text.length > 0) {
        console.log(`   ${i + 1}. "${text}"`);
        
        // Check if it's the green button
        if (classes && classes.includes('green')) {
          console.log(`      👆 THIS IS THE GREEN BUTTON!`);
          console.log(`      Classes: ${classes}`);
        }
        
        // Check if it mentions invoice
        if (text.toLowerCase().includes('invoice') || text.toLowerCase().includes('download')) {
          console.log(`      👆 THIS MENTIONS INVOICE/DOWNLOAD!`);
        }
      }
    }
    
    console.log();

    // Try to find the invoice button
    console.log('📍 Step 4: Attempting to locate invoice button...');
    
    const invoiceButtonLocator = page.locator('button').filter({ 
      hasText: /download.*invoice|invoice.*download/i 
    });
    
    const count = await invoiceButtonLocator.count();
    console.log(`   Buttons matching "invoice + download": ${count}\n`);

    if (count > 0) {
      const button = invoiceButtonLocator.first();
      const isVisible = await button.isVisible();
      const text = await button.textContent();
      const classes = await button.getAttribute('class');

      console.log('✅ INVOICE BUTTON FOUND!');
      console.log(`   Text: "${text}"`);
      console.log(`   Visible: ${isVisible}`);
      console.log(`   Classes: ${classes}\n`);

      if (isVisible) {
        console.log('📍 Step 5: Clicking button and downloading invoice...');

        // Highlight the button
        await button.evaluate((el) => {
          el.style.border = '5px solid red';
          el.style.boxShadow = '0 0 20px red';
        });

        await page.waitForTimeout(1000);

        // Set up download listener
        const downloadPromise = page.waitForEvent('download', { timeout: 20000 });
        
        // Click button
        await button.click();
        console.log('   Clicked...');

        // Wait for download
        const download = await downloadPromise;
        const filename = await download.suggestedFilename();
        const downloadPath = path.join('test-results', filename);
        await download.saveAs(downloadPath);

        console.log('✅ INVOICE DOWNLOADED SUCCESSFULLY!');
        console.log(`   Filename: ${filename}`);
        console.log(`   Saved to: ${downloadPath}\n`);

        // Check file size
        const stats = fs.statSync(downloadPath);
        console.log(`   File size: ${(stats.size / 1024).toFixed(2)} KB\n`);

        console.log('🎉🎉🎉 TEST PASSED! Invoice download works perfectly! 🎉🎉🎉\n');

        // Keep browser open for a few seconds
        await page.waitForTimeout(3000);
        
        await browser.close();
        process.exit(0);
        
      } else {
        console.log('❌ Button found but NOT VISIBLE\n');
        console.log('   This could be a CSS/rendering issue\n');
      }
      
    } else {
      console.log('❌ NO INVOICE BUTTON FOUND\n');
      console.log('   The button code may not be rendering\n');
    }

    // Keep browser open longer for manual inspection
    console.log('⏸️  Keeping browser open for 60 seconds for inspection...\n');
    console.log('   Press Ctrl+C to exit early\n');
    await page.waitForTimeout(60000);

  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
    console.error(error.stack);
    await page.screenshot({ path: 'test-results/error.png', fullPage: true });
    console.log('📸 Error screenshot saved\n');
  } finally {
    await browser.close();
  }
}

console.log('='.repeat(60));
console.log('  INVOICE BUTTON TEST - Playwright Automated Test');
console.log('='.repeat(60));
console.log();

testInvoiceButton().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
