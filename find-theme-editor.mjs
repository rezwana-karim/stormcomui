import { chromium } from '@playwright/test';
import fs from 'fs';

const authState = JSON.parse(fs.readFileSync('.auth/user.json', 'utf8'));

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ 
    storageState: authState,
    viewport: { width: 1920, height: 1080 }
  });
  const page = await context.newPage();
  
  console.log('🏪 Finding stores and theme editor...\n');
  
  // Go to dashboard
  await page.goto('http://localhost:3000/dashboard', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  
  // Click on Stores in sidebar
  console.log('1️⃣  Clicking Stores in sidebar...');
  const storesLink = page.locator('a:has-text("Stores"), button:has-text("Stores")').first();
  await storesLink.click().catch(() => console.log('   Could not click'));
  await page.waitForTimeout(1000);
  await page.screenshot({ path: 'theme-editor/after-stores-click.png' });
  console.log('   URL:', page.url());
  
  // Look for store cards or rows
  const storeElements = await page.locator('[class*="store"], [data-testid*="store"], tr, [role="row"]').all();
  console.log('   Found', storeElements.length, 'potential store elements');
  
  // Try to find store name or link
  const demoStore = page.locator('text=/demo store/i, a[href*="/stores/"]').first();
  const hasDemo = await demoStore.isVisible().catch(() => false);
  console.log('   Demo Store visible:', hasDemo);
  
  if (hasDemo) {
    console.log('\n2️⃣  Clicking on store...');
    await demoStore.click();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);
    console.log('   URL:', page.url());
    await page.screenshot({ path: 'theme-editor/store-page.png' });
    
    // Extract store ID from URL
    const urlMatch = page.url().match(/\/stores\/([^\/]+)/);
    const storeId = urlMatch ? urlMatch[1] : null;
    console.log('   Store ID:', storeId);
    
    if (storeId) {
      // Try appearance routes
      const routes = [
        `/dashboard/stores/${storeId}/appearance`,
        `/dashboard/stores/${storeId}/appearance/editor`,
      ];
      
      console.log('\n3️⃣  Trying appearance routes...');
      for (const route of routes) {
        await page.goto(`http://localhost:3000${route}`, { waitUntil: 'networkidle' });
        await page.waitForTimeout(2000);
        const is404 = await page.locator('text=/404|not found/i').isVisible().catch(() => false);
        console.log(`   ${route}: ${is404 ? '❌ 404' : '✅ Found'}`);
        
        if (!is404) {
          console.log('      URL:', page.url());
          const hasIframe = await page.locator('iframe').isVisible().catch(() => false);
          const hasToolbar = await page.locator('button:has-text("Undo"), button:has-text("Save")').first().isVisible().catch(() => false);
          console.log('      Has iframe:', hasIframe);
          console.log('      Has toolbar:', hasToolbar);
          await page.screenshot({ path: `theme-editor/appearance-${routes.indexOf(route)}.png`, fullPage: false });
        }
      }
    }
  } else {
    // Try direct navigation with common store slugs/IDs
    console.log('\n2️⃣  Trying common store identifiers...');
    const storeIds = ['demo-store', 'test-store', '1', 'acme-inc'];
    
    for (const id of storeIds) {
      const route = `/dashboard/stores/${id}/appearance`;
      await page.goto(`http://localhost:3000${route}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1000);
      const is404 = await page.locator('text=/404|not found/i').isVisible().catch(() => false);
      
      if (!is404) {
        console.log(`   ✅ Found store: ${id}`);
        console.log('      URL:', page.url());
        await page.screenshot({ path: `theme-editor/found-store-${id}.png`, fullPage: false });
        
        const hasIframe = await page.locator('iframe').isVisible().catch(() => false);
        const hasToolbar = await page.locator('button:has-text("Undo"), button:has-text("Save")').first().isVisible().catch(() => false);
        console.log('      Has iframe:', hasIframe);
        console.log('      Has toolbar:', hasToolbar);
        break;
      }
    }
  }
  
  await browser.close();
  console.log('\n✅ Search complete!');
})();
