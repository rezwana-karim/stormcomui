import { chromium } from 'playwright';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function testInvoiceDownloadSimple() {
  console.log('🚀 Starting Simple Invoice Download Test...\n');
  
  const browser = await chromium.launch({
    headless: false,
    slowMo: 300
  });
  
  const context = await browser.newContext({
    acceptDownloads: true,
    viewport: { width: 1280, height: 800 }
  });
  
  const page = await context.newPage();
  
  // Listen to console messages
  page.on('console', msg => {
    const text = msg.text();
    if (text.includes('SUCCESS PAGE') || text.includes('Order ID') || text.includes('Store Slug')) {
      console.log('🖥️  Browser Console:', text);
    }
  });
  
  try {
    // Step 1: Create order via API
    console.log('📍 Step 1: Creating test order via API...');
    
    const orderResponse = await page.request.post('http://localhost:3000/api/store/demo-store/orders', {
      data: {
        customerName: 'Playwright Test Customer',
        customerEmail: 'playwright@test.com',
        customerPhone: '01712345678',
        shippingAddress: '123 Playwright Test Street, Dhaka',
        items: [
          {
            productId: 'test-product-id', // This will need to be a real product ID
            quantity: 1,
            price: 100
          }
        ]
      },
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    if (orderResponse.status() === 201) {
      const orderData = await orderResponse.json();
      const orderId = orderData.order?.id || orderData.id;
      console.log(`✅ Order created: ${orderId}\n`);
      
      // Step 2: Navigate to success page
      console.log('📍 Step 2: Navigating to success page...');
      await page.goto(`http://localhost:3000/store/demo-store/checkout/success?orderId=${orderId}`);
      await page.waitForLoadState('networkidle');
      console.log('✅ Success page loaded\n');
      
      // Wait for page to render
      await page.waitForTimeout(2000);
      
      // Step 3: Take screenshot
      console.log('📍 Step 3: Taking screenshot...');
      await page.screenshot({ 
        path: 'test-results/success-page-full.png', 
        fullPage: true 
      });
      console.log('📸 Screenshot saved: success-page-full.png\n');
      
      // Step 4: Look for invoice button
      console.log('📍 Step 4: Searching for invoice button...');
      
      // Get page HTML for debugging
      const bodyHTML = await page.locator('body').innerHTML();
      const hasInvoiceText = bodyHTML.includes('DOWNLOAD INVOICE') || bodyHTML.includes('Download Invoice');
      console.log(`   Page contains "DOWNLOAD INVOICE": ${hasInvoiceText}`);
      
      // Try multiple selectors
      const selectors = [
        'button:has-text("DOWNLOAD INVOICE")',
        'button:has-text("Download Invoice")',
        'button:has-text("download")',
        '.bg-green-600',
        'button[class*="green"]',
      ];
      
      let invoiceButton = null;
      let _usedSelector = null;
      
      for (const selector of selectors) {
        try {
          const button = page.locator(selector).first();
          const count = await button.count();
          if (count > 0) {
            invoiceButton = button;
            _usedSelector = selector;
            console.log(`✅ Found button with selector: "${selector}"`);
            break;
          }
        } catch (_e) {
          // Try next selector
        }
      }
      
      if (invoiceButton) {
        // Get button details
        const buttonText = await invoiceButton.textContent();
        const isVisible = await invoiceButton.isVisible();
        console.log(`   Button text: "${buttonText}"`);
        console.log(`   Is visible: ${isVisible}\n`);
        
        if (isVisible) {
          // Step 5: Click and download
          console.log('📍 Step 5: Clicking download button...');
          
          const downloadPromise = page.waitForEvent('download', { timeout: 15000 });
          await invoiceButton.click();
          
          const download = await downloadPromise;
          const filename = await download.suggestedFilename();
          const downloadPath = path.join(__dirname, 'test-results', filename);
          await download.saveAs(downloadPath);
          
          console.log('✅ INVOICE DOWNLOADED SUCCESSFULLY!');
          console.log(`   File: ${filename}`);
          console.log(`   Path: ${downloadPath}\n`);
          
          console.log('🎉 TEST PASSED - Invoice download is working perfectly!\n');
          return true;
        } else {
          console.log('❌ Button found but not visible!\n');
        }
      } else {
        console.log('❌ Invoice button NOT FOUND!\n');
        
        // Debug: Show all buttons
        const allButtons = await page.locator('button').all();
        console.log(`   Total buttons on page: ${allButtons.length}`);
        for (let i = 0; i < Math.min(allButtons.length, 15); i++) {
          const text = (await allButtons[i].textContent()).trim();
          const classes = await allButtons[i].getAttribute('class');
          if (text) {
            console.log(`   Button ${i + 1}: "${text}"`);
            if (classes && classes.includes('green')) {
              console.log(`     Classes: ${classes}`);
            }
          }
        }
      }
    } else {
      console.log(`❌ Failed to create order: ${orderResponse.status()}`);
      const responseText = await orderResponse.text();
      console.log(`   Response: ${responseText.substring(0, 500)}`);
    }
    
  } catch (error) {
    console.error('\n❌ TEST FAILED:', error.message);
    await page.screenshot({ path: 'test-results/error-screenshot.png', fullPage: true });
    console.log('📸 Error screenshot saved');
    return false;
  } finally {
    await page.waitForTimeout(2000);
    await browser.close();
  }
  
  return false;
}

// Run the test
testInvoiceDownloadSimple()
  .then((success) => {
    if (success) {
      console.log('✅ Test completed successfully');
      process.exit(0);
    } else {
      console.log('❌ Test failed');
      process.exit(1);
    }
  })
  .catch((error) => {
    console.error('❌ Test crashed:', error);
    process.exit(1);
  });
