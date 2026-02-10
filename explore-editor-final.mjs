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
  
  const storeId = 'cmldzhyd8000ffmy4qbb2xfa7'; // Demo Store
  const editorUrl = `http://localhost:3000/dashboard/stores/${storeId}/appearance/editor`;
  
  console.log('🎨 Navigating to Theme Editor...');
  console.log('   URL:', editorUrl);
  
  await page.goto(editorUrl, { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000); // Wait for editor to initialize
  
  console.log('\n✅ Page loaded!');
  console.log('   Current URL:', page.url());
  console.log('   Title:', await page.title());
  
  // Take screenshot
  await page.screenshot({ path: 'theme-editor/editor-loaded.png', fullPage: false });
  
  // Check for editor components
  console.log('\n🔍 Checking editor components...');
  
  const iframe = await page.locator('iframe[title*="Preview"], iframe').first().isVisible().catch(() => false);
  console.log('   ✓ Preview iframe:', iframe ? '✅ VISIBLE' : '❌ NOT FOUND');
  
  const toolbar = await page.locator('button:has-text("Undo")').isVisible().catch(() => false);
  console.log('   ✓ Undo button:', toolbar ? '✅ VISIBLE' : '❌ NOT FOUND');
  
  const saveBtn = await page.locator('button:has-text("Save")').isVisible().catch(() => false);
  console.log('   ✓ Save button:', saveBtn ? '✅ VISIBLE' : '❌ NOT FOUND');
  
  const inspector = await page.locator('button:has-text("Inspector")').isVisible().catch(() => false);
  console.log('   ✓ Inspector button:', inspector ? '✅ VISIBLE' : '❌ NOT FOUND');
  
  const sections = await page.locator('text=/sections/i').isVisible().catch(() => false);
  console.log('   ✓ Sections tab:', sections ? '✅ VISIBLE' : '❌ NOT FOUND');
  
  //Get all buttons
  const buttons = await page.locator('button').all();
  console.log(`\n📊 Found ${buttons.length} buttons on the page`);
  
  // Get all visible text
  const bodyText = await page.locator('body').textContent();
  const words = bodyText?.split(/\s+/).filter(w => w.length > 3).slice(0, 50);
  console.log('\n📝 Sample text from page:', words?.join(' ').substring(0, 200) + '...');
  
  await browser.close();
  console.log('\n✅ Exploration complete!');
})();
