import { chromium } from 'playwright';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Create test-results directory if it doesn't exist
if (!fs.existsSync('test-results')) {
  fs.mkdirSync('test-results');
}

async function createOrderAndTestInvoice() {
  console.log('🚀 Starting Invoice Button Test\n');
  
  // First, create an order via API
  console.log('Step 1: Creating order via API...');
  const orderResponse = await fetch('http://localhost:3000/api/store/demo-store/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      customer: {
        email: 'playwright@test.com',
        firstName: 'Playwright',
        lastName: 'Test',
        phone: '+8801712345678',
      },
      shippingAddress: {
        address: '123 Test Street',
        city: 'Dhaka',
        state: 'Dhaka Division',
        postalCode: '1000',
        country: 'Bangladesh',
      },
      billingAddress: {
        address: '123 Test Street',
        city: 'Dhaka',
        state: 'Dhaka Division',
        postalCode: '1000',
        country: 'Bangladesh',
      },
      items: [
        {
          productId: 'cmlaff0cl000bka005qk5jtkd',
          quantity: 1, 
          price: 25,
        },
      ],
      subtotal: 25,
      taxAmount: 0,
      shippingAmount: 0,
      courierAmount: 50,
      discountAmount: 0,
      totalAmount: 75,
      paymentMethod: 'CASH_ON_DELIVERY',
    }),
  });

  if (!orderResponse.ok) {
    console.error(`❌ Failed to create order: ${orderResponse.status}`);
    const text = await orderResponse.text();
    console.error(text.substring(0, 500));
    process.exit(1);
  }

  const orderData = await orderResponse.json();
  const orderId = orderData.order?.id || orderData.id;
  console.log(`✅ Order created: ${orderId}\n`);

  // Now test the invoice button with Playwright
  console.log('Step 2: Opening browser...');
  const browser = await chromium.launch({
    headless: false,
    slowMo: 500,
  });

  const context = await browser.newContext({
    acceptDownloads: true,
  });

  const page = await context.newPage();

  // Log console messages
  page.on('console', (msg) => {
    if (msg.text().includes('SUCCESS') || msg.text().includes('Order') || msg.text().includes('download')) {
      console.log(`  🖥️  ${msg.text()}`);
    }
  });

  try {
    console.log('Step 3: Navigating to success page...');
    await page.goto(`http://localhost:3000/store/demo-store/checkout/success?orderId=${orderId}`, {
      waitUntil: 'networkidle',
    });
    console.log('✅ Success page loaded\n');

    // Wait for page to fully render
    await page.waitForTimeout(2000);

    // Take screenshot
    await page.screenshot({
      path: 'test-results/success-page.png',
      fullPage: true,
    });
    console.log('📸 Screenshot: test-results/success-page.png\n');

    console.log('Step 4: Looking for invoice button...');

    // Check if page has the button text
    const pageContent = await page.content();
    console.log(`  Page contains "DOWNLOAD INVOICE": ${pageContent.includes('DOWNLOAD INVOICE')}`);
    console.log(`  Page contains "green-600": ${pageContent.includes('green-600')}\n`);

    // Try to find the button
    const invoiceButton = page.locator('button').filter({ hasText: /download.*invoice/i }).first();
    
    const buttonCount = await invoiceButton.count();
    console.log(`  Found ${buttonCount} button(s) matching invoice download\n`);

    if (buttonCount > 0) {
      const isVisible = await invoiceButton.isVisible();
      const buttonText = await invoiceButton.textContent();
      const buttonClasses = await invoiceButton.getAttribute('class');

      console.log('✅ INVOICE BUTTON FOUND!');
      console.log(`  Text: "${buttonText}"`);
      console.log(`  Visible: ${isVisible}`);
      console.log(`  Classes: ${buttonClasses}\n`);

      if (isVisible) {
        console.log('Step 5: Clicking download button...');

        // Wait for download
        const downloadPromise = page.waitForEvent('download');
        await invoiceButton.click();
        
        const download = await downloadPromise;
        const filename = await download.suggestedFilename();
        const downloadPath = path.join('test-results', filename);
        await download.saveAs(downloadPath);

        console.log('✅ INVOICE DOWNLOADED!');
        console.log(`  File: ${filename}`);
        console.log(`  Path: ${downloadPath}\n`);

        console.log('🎉 TEST PASSED - Invoice download works perfectly!\n');

        // Wait a bit so user can see
        await page.waitForTimeout(3000);

        await browser.close();
        process.exit(0);
      } else {
        console.log('❌ Button exists but is NOT VISIBLE\n');
      }
    } else {
      console.log('❌ NO INVOICE BUTTON FOUND\n');
      
      // Show all buttons for debugging
      const allButtons = await page.locator('button').all();
      console.log(`  All buttons on page (${allButtons.length} total):`);
      for (let i = 0; i < allButtons.length; i++) {
        const text = (await allButtons[i].textContent()).trim();
        console.log(`    ${i + 1}. "${text}"`);
      }
    }

    // Keep browser open for inspection
    console.log('\n⏸️  Browser will stay open for 30 seconds for inspection...');
    await page.waitForTimeout(30000);

  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
    await page.screenshot({ path: 'test-results/error.png', fullPage: true });
  } finally {
    await browser.close();
  }
}

createOrderAndTestInvoice().catch(console.error);
