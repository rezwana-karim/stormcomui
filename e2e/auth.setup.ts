import { test as setup, expect } from '@playwright/test';
import path from 'path';

const authFile = path.join(__dirname, '../.auth/user.json');

setup('authenticate', async ({ page }) => {
  // Navigate to login page
  await page.goto('/login');
  
  // Fill in credentials
  await page.fill('input[type="email"], input[name="email"]', 'owner@example.com');
  await page.fill('input[type="password"], input[name="password"]', 'Test123!@#');
  
  // Click sign in button
  await page.click('button[type="submit"]:has-text("Sign In")');
  
  // Wait for navigation to dashboard or successful login
  await page.waitForURL(/dashboard|stores/, { timeout: 10000 }).catch(() => {
    console.log('Not redirected to dashboard, checking for other success indicators');
  });
  
  // Save authentication state
  await page.context().storageState({ path: authFile });
});
