import { chromium } from '@playwright/test';
import fs from 'fs';

const authState = JSON.parse(fs.readFileSync('.auth/user.json', 'utf8'));

(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({ 
    storageState: authState,
    viewport: { width: 1920, height: 1080 }
  });
  const page = await context.newPage();
  
  console.log('Navigating to Theme Editor...');
  await page.goto('http://localhost:3000/dashboard/stores/test-store/appearance/editor');
  await page.waitForLoadState('networkidle');
  
  console.log('Taking screenshot of initial state...');
  await page.screenshot({ path: 'theme-editor/exploration-initial.png', fullPage: true });
  
  console.log('Waiting for editor to load...');
  await page.waitForTimeout(3000);
  
  console.log('Theme Editor loaded successfully');
  console.log('URL:', page.url());
  console.log('Title:', await page.title());
  
  // Keep browser open for manual exploration
  console.log('\nBrowser will stay open for 2 minutes for exploration...');
  await page.waitForTimeout(120000);
  
  await browser.close();
})();
