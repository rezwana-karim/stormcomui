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
  
  console.log('🔍 Checking available routes...\n');
  
  // Try dashboard first
  console.log('1️⃣  Checking /dashboard...');
  await page.goto('http://localhost:3000/dashboard', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  console.log('   URL:', page.url());
  console.log('   Title:', await page.title());
  await page.screenshot({ path: 'theme-editor/dashboard.png' });
  
  // Check for stores link
  const storesLink = await page.locator('a[href*="stores"]').first().isVisible().catch(() => false);
  console.log('   Stores link visible:', storesLink);
  
  if (storesLink) {
    console.log('\n2️⃣  Navigating to stores...');
    await page.click('a[href*="stores"]').catch(() => console.log('   Could not click stores link'));
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);
    console.log('   URL:', page.url());
    await page.screenshot({ path: 'theme-editor/stores-list.png' });
    
    // Look for any store card or link
    const storeLinks = await page.locator('a[href*="/stores/"]').all();
    console.log('   Found', storeLinks.length, 'store links');
    
    if (storeLinks.length > 0) {
      const firstStoreHref = await storeLinks[0].getAttribute('href');
      console.log('   First store link:', firstStoreHref);
      
      console.log('\n3️⃣  Navigating to first store...');
      await storeLinks[0].click();
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1000);
      console.log('   URL:', page.url());
      await page.screenshot({ path: 'theme-editor/store-dashboard.png' });
      
      // Look for appearance/editor link
      const appearanceLink = await page.locator('a[href*="appearance"], a:has-text("Appearance"), a:has-text("Theme"), a:has-text("Editor")').first().isVisible().catch(() => false);
      console.log('   Appearance link visible:', appearanceLink);
      
      if (appearanceLink) {
        console.log('\n4️⃣  Navigating to appearance/editor...');
        await page.locator('a[href*="appearance"], a:has-text("Appearance"), a:has-text("Theme")').first().click();
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(2000);
        console.log('   URL:', page.url());
        await page.screenshot({ path: 'theme-editor/theme-editor-page.png' });
        
        // Check if this is the editor
        const hasIframe = await page.locator('iframe').isVisible().catch(() => false);
        console.log('   Has iframe:', hasIframe);
      }
    }
  }
  
  // Try direct routes
  console.log('\n5️⃣  Trying common editor routes...');
  const routes = [
    '/dashboard/appearance',
    '/dashboard/appearance/editor',
    '/dashboard/theme-editor',
    '/appearance/editor',
  ];
  
  for (const route of routes) {
    await page.goto(`http://localhost:3000${route}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    const is404 = await page.locator('text=/404|not found/i').isVisible().catch(() => false);
    console.log(`   ${route}: ${is404 ? '❌ 404' : '✅ Found'}`);
    if (!is404) {
      console.log('      URL:', page.url());
      await page.screenshot({ path: `theme-editor/route-${route.replace(/\//g, '-')}.png` });
    }
  }
  
  await browser.close();
  console.log('\n✅ Route exploration complete!');
})();
