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
  
  console.log('🚀 Navigating to Theme Editor...');
  await page.goto('http://localhost:3000/dashboard/stores/test-store/appearance/editor', { waitUntil: 'networkidle' });
  
  console.log('⏳ Waiting for editor components to load...');
  await page.waitForTimeout(2000);
  
  console.log('\n📸 Taking screenshots...');
  await page.screenshot({ path: 'theme-editor/01-initial-state.png', fullPage: false });
  
  console.log('✅ Editor loaded at:', page.url());
  console.log('📄 Page title:', await page.title());
  
  // Check what's visible on the page
  console.log('\n🔍 Analyzing page structure...');
  
  const toolbar = await page.locator('div').filter({ hasText: /Exit.*Unsaved|Saved/i }).first().isVisible().catch(() => false);
  console.log('   ✓ Toolbar:', toolbar ? 'VISIBLE' : 'NOT FOUND');
  
  const previewIframe = await page.locator('iframe[title="Store Preview"]').isVisible().catch(() => false);
  console.log('   ✓ Preview iframe:', previewIframe ? 'VISIBLE' : 'NOT FOUND');
  
  const sidebar = await page.locator('[class*="border-r"]').first().isVisible().catch(() => false);
  console.log('   ✓ Sidebar:', sidebar ? 'VISIBLE' : 'NOT FOUND');
  
  // Check toolbar buttons
  const undoBtn = await page.getByRole('button', { name: /undo/i }).isVisible().catch(() => false);
  const redoBtn = await page.getByRole('button', { name: /redo/i }).isVisible().catch(() => false);
  const saveBtn = await page.getByRole('button', { name: /save/i }).isVisible().catch(() => false);
  const inspectorBtn = await page.getByRole('button', { name: /inspector/i }).isVisible().catch(() => false);
  
  console.log('\n🎛️  Toolbar buttons:');
  console.log('   ✓ Undo:', undoBtn ? 'VISIBLE' : 'NOT FOUND');
  console.log('   ✓ Redo:', redoBtn ? 'VISIBLE' : 'NOT FOUND');
  console.log('   ✓ Save:', saveBtn ? 'VISIBLE' : 'NOT FOUND');
  console.log('   ✓ Inspector:', inspectorBtn ? 'VISIBLE' : 'NOT FOUND');
  
  // Get page HTML for analysis
  const html = await page.content();
  fs.writeFileSync('theme-editor/page-structure.html', html);
  console.log('\n💾 Saved page HTML to theme-editor/page-structure.html');
  
  await browser.close();
  console.log('\n✅ Exploration complete!');
})();
