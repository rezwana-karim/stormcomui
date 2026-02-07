import { chromium } from 'playwright';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function testInvoiceDownload() {
  console.log('🚀 Starting Invoice Download Test...\n');
  
  const browser = await chromium.launch({
    headless: false, // Show browser so we can see what's happening
    slowMo: 500 // Slow down actions for visibility
  });
  
  const context = await browser.newContext({
    acceptDownloads: true,
    viewport: { width: 1280, height: 720 }
  });
  
  const page = await context.newPage();
  
  try {
    // Step 1: Navigate to store
    console.log('📍 Step 1: Navigating to store...');
    await page.goto('http://localhost:3000/store/demo-store');
    await page.waitForLoadState('networkidle');
    console.log('✅ Store page loaded\n');
    
    // Step 2: Find and click on a product
    console.log('📍 Step 2: Finding a product...');
    await page.waitForSelector('a[href*="/products/"]', { timeout: 10000 });
    const productLinks = await page.locator('a[href*="/products/"]').all();
    
    if (productLinks.length === 0) {
      throw new Error('No products found on store page');
    }
    
    console.log(`   Found ${productLinks.length} products`);
    await productLinks[0].click();
    await page.waitForLoadState('networkidle');
    console.log('✅ Product page loaded\n');
    
    // Step 3: Add to cart
    console.log('📍 Step 3: Adding product to cart...');
    const addToCartButton = page.locator('button:has-text("Add to Cart"), button:has-text("Add to Bag")').first();
    await addToCartButton.waitFor({ timeout: 10000 });
    await addToCartButton.click();
    await page.waitForTimeout(1000); // Wait for cart update
    console.log('✅ Product added to cart\n');
    
    // Step 4: Go to cart/checkout
    console.log('📍 Step 4: Going to checkout...');
    // Look for cart icon or checkout button
    const checkoutLink = page.locator('a[href*="/checkout"], button:has-text("Checkout")').first();
    await checkoutLink.waitFor({ timeout: 10000 });
    await checkoutLink.click();
    await page.waitForLoadState('networkidle');
    console.log('✅ Checkout page loaded\n');
    
    // Step 5: Fill checkout form
    console.log('📍 Step 5: Filling checkout form...');
    
    // Wait for form fields
    await page.waitForSelector('input[name="name"], input[placeholder*="name" i]', { timeout: 10000 });
    
    // Fill customer information
    const nameInput = page.locator('input[name="name"], input[placeholder*="name" i]').first();
    await nameInput.fill('Test Customer');
    
    const emailInput = page.locator('input[name="email"], input[type="email"]').first();
    await emailInput.fill('test@example.com');
    
    const phoneInput = page.locator('input[name="phone"], input[placeholder*="phone" i]').first();
    await phoneInput.fill('01712345678');
    
    const addressInput = page.locator('textarea[name="address"], textarea[placeholder*="address" i]').first();
    await addressInput.fill('123 Test Street, Dhaka');
    
    console.log('✅ Form filled\n');
    
    // Step 6: Submit order
    console.log('📍 Step 6: Submitting order...');
    const placeOrderButton = page.locator('button:has-text("Place Order"), button:has-text("Complete Order"), button[type="submit"]').last();
    await placeOrderButton.click();
    
    // Wait for success page
    await page.waitForURL('**/checkout/success**', { timeout: 15000 });
    await page.waitForLoadState('networkidle');
    console.log('✅ Order placed successfully!\n');
    
    // Step 7: Check for invoice button
    console.log('📍 Step 7: Looking for invoice download button...');
    
    // Wait a bit for page to fully render
    await page.waitForTimeout(2000);
    
    // Take screenshot of success page
    await page.screenshot({ path: 'test-results/success-page-before-download.png', fullPage: true });
    console.log('📸 Screenshot saved: success-page-before-download.png\n');
    
    // Look for the green invoice button
    const invoiceButton = page.locator('button:has-text("DOWNLOAD INVOICE"), button:has-text("Download Invoice")').first();
    
    try {
      await invoiceButton.waitFor({ timeout: 5000 });
      console.log('✅ INVOICE BUTTON FOUND!\n');
      
      // Get button details
      const buttonText = await invoiceButton.textContent();
      const buttonClasses = await invoiceButton.getAttribute('class');
      console.log(`   Button text: "${buttonText}"`);
      console.log(`   Button classes: ${buttonClasses}\n`);
      
      // Step 8: Click download button
      console.log('📍 Step 8: Clicking download button...');
      
      // Set up download listener
      const downloadPromise = page.waitForEvent('download', { timeout: 10000 });
      
      await invoiceButton.click();
      console.log('   Button clicked...');
      
      // Wait for download
      const download = await downloadPromise;
      const downloadPath = path.join(__dirname, 'test-results', await download.suggestedFilename());
      await download.saveAs(downloadPath);
      
      console.log(`✅ INVOICE DOWNLOADED SUCCESSFULLY!`);
      console.log(`   File: ${downloadPath}\n`);
      
      // Take final screenshot
      await page.screenshot({ path: 'test-results/success-page-after-download.png', fullPage: true });
      console.log('📸 Final screenshot saved\n');
      
      console.log('🎉 TEST PASSED - Invoice download is working!\n');
      
    } catch (error) {
      console.log('❌ INVOICE BUTTON NOT FOUND!\n');
      console.log('   Error:', error.message);
      
      // Debug: Get all buttons on page
      const allButtons = await page.locator('button').all();
      console.log(`\n   Found ${allButtons.length} buttons on page:`);
      for (let i = 0; i < Math.min(allButtons.length, 10); i++) {
        const text = await allButtons[i].textContent();
        console.log(`   - Button ${i + 1}: "${text}"`);
      }
      
      // Get console logs
      console.log('\n📋 Browser Console Logs:');
      page.on('console', msg => console.log('   ', msg.text()));
      
      throw error;
    }
    
  } catch (error) {
    console.error('\n❌ TEST FAILED:', error.message);
    await page.screenshot({ path: 'test-results/error-screenshot.png', fullPage: true });
    console.log('📸 Error screenshot saved: error-screenshot.png');
    throw error;
  } finally {
    await browser.close();
  }
}

// Run the test
testInvoiceDownload()
  .then(() => {
    console.log('✅ Test completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Test failed:', error);
    process.exit(1);
  });
