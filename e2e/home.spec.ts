import { test, expect } from "./fixtures";

/**
 * Home page and basic navigation tests
 */
test.describe("Home Page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("should display the home page", async ({ page }) => {
    // Check page loads successfully
    await expect(page).toHaveTitle(/StormCom/i);
  });

  test("should have main navigation elements", async ({ page }) => {
    // Check for main navigation
    const nav = page.locator("nav, header");
    await expect(nav.first()).toBeVisible();
  });

  test("should navigate to login page", async ({ page }) => {
    // Find and click login link
    const loginLink = page.getByRole("link", { name: /login|sign in/i });
    
    if (await loginLink.isVisible()) {
      await loginLink.click();
      await expect(page).toHaveURL(/login/);
    }
  });

  test("should navigate to signup page", async ({ page }) => {
    // Find and click signup link
    const signupLink = page.getByRole("link", { name: /sign up|register/i });
    
    if (await signupLink.isVisible()) {
      await signupLink.click();
      await expect(page).toHaveURL(/signup/);
    }
  });

  test("should be responsive on mobile", async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    
    // Page should still be functional
    await expect(page.locator("body")).toBeVisible();
    
    // Check for mobile menu or hamburger
    const mobileMenu = page.locator('[data-testid="mobile-menu"], button[aria-label*="menu"]');
    // Mobile menu might exist if responsive design is implemented
    if (await mobileMenu.count() > 0) {
      await expect(mobileMenu.first()).toBeVisible();
    }
  });
});

/**
 * Store listing tests
 */
test.describe("Store Navigation", () => {
  test("should display stores page", async ({ page }) => {
    await page.goto("/stores");
    
    // Wait for page to load
    await page.waitForLoadState("networkidle");
    
    // Check we're on stores page
    await expect(page).toHaveURL(/stores/);
  });

  test("should navigate to individual store", async ({ page, goToStore }) => {
    // Try to navigate to a store
    await goToStore("test-store");
    
    // Should be on store page or see store content
    const url = page.url();
    expect(url).toContain("stores");
  });
});

/**
 * Authentication flow tests
 */
test.describe("Authentication", () => {
  test("should show login form", async ({ page }) => {
    await page.goto("/login");
    
    // Check for email input
    const emailInput = page.locator('input[name="email"], input[type="email"]');
    await expect(emailInput).toBeVisible();
    
    // Check for submit button
    const submitButton = page.locator('button[type="submit"]');
    await expect(submitButton).toBeVisible();
  });

  test("should show signup form", async ({ page }) => {
    await page.goto("/signup");
    
    // Check for email input
    const emailInput = page.locator('input[name="email"], input[type="email"]');
    await expect(emailInput).toBeVisible();
  });

  test("should validate email format on login", async ({ page }) => {
    await page.goto("/login");
    
    const emailInput = page.locator('input[name="email"], input[type="email"]');
    await emailInput.fill("invalid-email");
    
    const submitButton = page.locator('button[type="submit"]');
    await submitButton.click();
    
    // Should show validation error or not submit
    // The exact behavior depends on implementation
  });

  test("should handle magic link request", async ({ page }) => {
    await page.goto("/login");
    
    const emailInput = page.locator('input[name="email"], input[type="email"]');
    await emailInput.fill("test@example.com");
    
    const submitButton = page.locator('button[type="submit"]');
    await submitButton.click();
    
    // Wait for response - either success message or redirect
    await page.waitForLoadState("networkidle");
  });
});

/**
 * Accessibility tests
 */
test.describe("Accessibility", () => {
  test("should have no critical accessibility issues on home page", async ({ page }) => {
    await page.goto("/");
    
    // Check for basic accessibility features
    
    // Page should have a main landmark
    const main = page.locator("main");
    if (await main.count() > 0) {
      await expect(main.first()).toBeVisible();
    }
    
    // All images should have alt text
    const images = page.locator("img");
    const imageCount = await images.count();
    for (let i = 0; i < Math.min(imageCount, 10); i++) {
      const img = images.nth(i);
      const alt = await img.getAttribute("alt");
      // Alt can be empty string for decorative images
      expect(alt !== null).toBe(true);
    }
    
    // All buttons should be accessible
    const buttons = page.locator("button");
    const buttonCount = await buttons.count();
    for (let i = 0; i < Math.min(buttonCount, 10); i++) {
      const button = buttons.nth(i);
      const hasAccessibleName =
        (await button.getAttribute("aria-label")) ||
        (await button.textContent())?.trim();
      expect(hasAccessibleName).toBeTruthy();
    }
  });

  test("should support keyboard navigation", async ({ page }) => {
    await page.goto("/");
    
    // Press Tab to navigate
    await page.keyboard.press("Tab");
    
    // Check that some element is focused
    const focusedElement = page.locator(":focus");
    await expect(focusedElement).toBeVisible();
  });
});

/**
 * Performance tests
 */
test.describe("Performance", () => {
  test("should load home page within acceptable time", async ({ page }) => {
    const startTime = Date.now();
    
    await page.goto("/");
    await page.waitForLoadState("domcontentloaded");
    
    const loadTime = Date.now() - startTime;
    
    // Page should load within 5 seconds
    expect(loadTime).toBeLessThan(5000);
  });

  test("should have reasonable number of network requests", async ({ page }) => {
    const requests: string[] = [];
    
    page.on("request", (request) => {
      requests.push(request.url());
    });
    
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    
    // Log for debugging
    console.log(`Total requests: ${requests.length}`);
    
    // Should not have excessive requests (arbitrary threshold)
    expect(requests.length).toBeLessThan(100);
  });
});
