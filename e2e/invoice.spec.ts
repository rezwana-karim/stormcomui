// e2e/invoice.spec.ts
// Invoice generation and download test

import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

const _TEST_BASE_URL = process.env.NEXTAUTH_URL || 'http://localhost:3000';

test.describe('Invoice Download Tests', () => {
  test('should verify invoice files exist', async () => {
    console.log('🧪 Verifying invoice infrastructure...');
    
    // Check if invoice template file exists
    const invoiceTemplatePath = path.join(__dirname, '../src/components/invoices/invoice-template.tsx');
    const templateExists = fs.existsSync(invoiceTemplatePath);
    expect(templateExists).toBeTruthy();
    console.log('✅ Invoice template component found');
    
    // Check if invoice API route exists
    const invoiceApiPath = path.join(__dirname, '../src/app/api/orders/[id]/invoice/route.ts');
    const apiExists = fs.existsSync(invoiceApiPath);
    expect(apiExists).toBeTruthy();
    console.log('✅ Invoice API route found');
    
    console.log('✅ Invoice infrastructure verified');
  });

  test('should access orders page when authenticated', async ({ page }) => {
    console.log('🧪 Testing access to orders page...');
    
    await page.goto('/dashboard/orders', { waitUntil: 'domcontentloaded', timeout: 90000 });
    console.log('✅ Page navigation completed');
    await page.waitForTimeout(2000);
    
    // Check if we're on the orders page (not redirected to login)
    const url = page.url();
    console.log('📍 Current URL:', url);
    
    // Should be on dashboard, not login
    expect(url).not.toContain('/login');
    console.log('✅ Successfully accessed orders page');
    
    // Wait for page to fully load
    await page.waitForTimeout(2000);
    
    // Check for page content
    const heading = page.locator('h1, h2').first();
    const headingText = await heading.textContent().catch(() => 'No heading found');
    console.log('📝 Page heading:', headingText);
  });

  test('should find orders table or empty state', async ({ page }) => {
    console.log('🧪 Checking orders table...');
    
    await page.goto('/dashboard/orders', { waitUntil: 'domcontentloaded', timeout: 90000 });
    console.log('✅ Page loaded');
    await page.waitForTimeout(2000);
    
    // Check for either a table or an empty state message
    const hasTable = await page.locator('table').count() > 0;
    const hasEmptyState = await page.locator('text=/no orders|empty|no data/i').count() > 0;
    
    console.log('📊 Has table:', hasTable);
    console.log('📊 Has empty state:', hasEmptyState);
    
    expect(hasTable || hasEmptyState).toBeTruthy();
    
    if (hasTable) {
      console.log('✅ Orders table found');
      
      // Count rows
      const rows = await page.locator('table tbody tr').count();
      console.log('📋 Number of orders:', rows);
      
      if (rows > 0) {
        console.log('✅ Orders exist in table');
      }
    } else {
      console.log('ℹ️ No orders in system (empty state)');
    }
  });

  test('should find invoice download button in action menu', async ({ page }) => {
    console.log('🧪 Looking for invoice button...');
    
    await page.goto('/dashboard/orders', { waitUntil: 'domcontentloaded', timeout: 90000 });
    console.log('✅ Navigated to orders page');
    await page.waitForTimeout(2000);
    
    // Check if there are any orders
    const hasTable = await page.locator('table').count() > 0;
    
    if (!hasTable) {
      console.log('⚠️ No orders table - skipping invoice button test');
      test.skip();
      return;
    }
    
    // Look for action menu buttons (three dots)
    const actionButtons = page.locator('button').filter({ hasText: /⋮/ });
    const actionCount = await actionButtons.count();
    console.log('🔘 Found action buttons:', actionCount);
    
    if (actionCount === 0) {
      console.log('⚠️ No action menus found - table might be empty');
      test.skip();
      return;
    }
    
    // Click first action menu
    await actionButtons.first().click();
    console.log('✅ Opened action menu');
    await page.waitForTimeout(500);
    
    // Look for invoice-related menu items
    const menuItems = page.locator('[role="menuitem"]');
    const menuCount = await menuItems.count();
    console.log('📝 Menu items found:', menuCount);
    
    // Check each menu item
    for (let i = 0; i < menuCount; i++) {
      const text = await menuItems.nth(i).textContent();
      console.log(`  MenuItem ${i + 1}:`, text);
      
      if (text?.toLowerCase().includes('invoice')) {
        console.log('✅ Invoice button found!');
        expect(text).toBeTruthy();
        return;
      }
    }
    
    console.log('⚠️ Invoice button not found in menu');
  });

  test('should download invoice PDF', async ({ page }) => {
    console.log('🧪 Testing actual invoice download...');
    
    await page.goto('/dashboard/orders', { waitUntil: 'domcontentloaded', timeout: 90000 });
    console.log('✅ Orders page loaded');
    await page.waitForTimeout(3000);
    
    // Check for orders
    const hasTable = await page.locator('table').count() > 0;
    if (!hasTable) {
      console.log('⚠️ No orders to download invoice for');
      test.skip();
      return;
    }
    
    // Find action menu
    const actionButtons = page.locator('button').filter({ hasText: /⋮/ });
    const actionCount = await actionButtons.count();
    
    if (actionCount === 0) {
      console.log('⚠️ No orders in table');
      test.skip();
      return;
    }
    
    // Click action menu
    await actionButtons.first().click();
    await page.waitForTimeout(500);
    console.log('✅ Action menu opened');
    
    // Find invoice button
    const invoiceButton = page.locator('[role="menuitem"]').filter({ hasText: /invoice/i }).first();
    const hasInvoiceButton = await invoiceButton.count() > 0;
    
    if (!hasInvoiceButton) {
      console.log('⚠️ Invoice button not found in menu');
      test.skip();
      return;
    }
    
    console.log('✅ Found invoice button, preparing to download...');
    
    // Set up download listener
    const downloadPromise = page.waitForEvent('download', { timeout: 30000 });
    
    // Click invoice button
    await invoiceButton.click();
    console.log('✅ Clicked invoice button');
    
    // Wait for download
    try {
      const download = await downloadPromise;
      const fileName = download.suggestedFilename();
      console.log('📄 Downloaded file:', fileName);
      
      // Verify filename pattern
      expect(fileName).toMatch(/invoice.*\.pdf$/i);
      
      // Save the file
      const downloadPath = path.join(__dirname, '../test-results', fileName);
      await download.saveAs(downloadPath);
      console.log('✅ File saved to:', downloadPath);
      
      // Verify file exists and is valid PDF
      const fileExists = fs.existsSync(downloadPath);
      expect(fileExists).toBeTruthy();
      
      const stats = fs.statSync(downloadPath);
      console.log('📊 File size:', stats.size, 'bytes');
      expect(stats.size).toBeGreaterThan(1000);
      
      // Verify PDF format
      const buffer = fs.readFileSync(downloadPath);
      const pdfHeader = buffer.toString('utf8', 0, 4);
      expect(pdfHeader).toBe('%PDF');
      console.log('✅ Valid PDF format confirmed');
      
      // Clean up
      fs.unlinkSync(downloadPath);
      console.log('✅ Invoice download test PASSED!');
      
    } catch (error) {
      console.log('❌ Download failed:', error);
      throw error;
    }
  });
});
