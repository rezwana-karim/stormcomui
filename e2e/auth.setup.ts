// e2e/auth.setup.ts
// Authentication setup for Playwright tests

import { test as setup, expect } from '@playwright/test';
import path from 'path';

const authFile = path.join(__dirname, '../.auth/user.json');

setup('authenticate', async ({ page }) => {
  console.log('🔐 Setting up authentication...');
  
  // Navigate to login page
  await page.goto('/login');
  await page.waitForLoadState('networkidle');
  
  // Check if already logged in
  if (page.url().includes('/dashboard')) {
    console.log('✅ Already authenticated');
    await page.context().storageState({ path: authFile });
    return;
  }
  
  // Click password tab
  const passwordTab = page.locator('[role="tab"]').filter({ hasText: 'Password' });
  if (await passwordTab.isVisible()) {
    await passwordTab.click();
    await page.waitForTimeout(500);
  }
  
  // Fill in credentials
  await page.locator('#email').fill('owner@example.com');
  await page.locator('#password').fill('Test123!@#');
  
  // Submit form
  await page.locator('button[type="submit"]').filter({ hasText: /Sign In/i }).click();
  
  // Wait for redirect to dashboard
  await page.waitForURL(/dashboard/, { timeout: 30000 });
  console.log('✅ Authentication successful');
  
  // Save authenticated state
  await page.context().storageState({ path: authFile });
  console.log('✅ Auth state saved to', authFile);
});
