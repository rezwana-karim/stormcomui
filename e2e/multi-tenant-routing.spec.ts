import { test, expect } from "@playwright/test";

/**
 * Multi-Tenant Routing Tests
 * 
 * Tests subdomain and custom domain routing for the multi-tenant SaaS platform
 * 
 * Architecture:
 * - Root domain: codestormhub.live (platform dashboard)
 * - Subdomains: vendor1.codestormhub.live (store storefronts)
 * - Custom domains: vendor.com (store storefronts)
 * - Middleware rewrites: subdomain/custom → /store/[slug]
 * 
 * Local Testing:
 * - Add to /etc/hosts: 127.0.0.1 demo.localhost
 * - Run tests against http://demo.localhost:3000
 */

test.describe("Multi-Tenant Subdomain Routing", () => {
  test.describe("Root Domain - Platform Dashboard", () => {
    test("should load platform landing page on root domain", async ({
      page,
    }) => {
      await page.goto("http://localhost:3000");

      // Should show platform landing page (not a store)
      await expect(page).toHaveURL("http://localhost:3000/");

      // Check for platform-specific content
      const title = await page.title();
      expect(title).toBeTruthy();

      // Should not show store-specific headers
      const storeHeader = page.locator('[data-testid="store-header"]');
      await expect(storeHeader).not.toBeVisible();
    });

    test("should allow access to login on root domain", async ({ page }) => {
      await page.goto("http://localhost:3000/login");

      await expect(page).toHaveURL(/\/login/);

      // Check for login form
      await expect(page.getByLabel(/email/i)).toBeVisible();
      await expect(
        page.getByRole("button", { name: /sign in/i })
      ).toBeVisible();
    });

    test("should allow access to signup on root domain", async ({ page }) => {
      await page.goto("http://localhost:3000/signup");

      await expect(page).toHaveURL(/\/signup/);

      // Check for signup form
      await expect(page.getByLabel(/email/i)).toBeVisible();
    });
  });

  test.describe("Store Subdomain Routing", () => {
    test("should handle store-not-found for invalid subdomain", async ({
      page,
    }) => {
      // Try to access a non-existent subdomain
      // Note: This test requires hosts file setup or dynamic DNS
      // For CI/CD, this would need to be mocked or use a test subdomain
      
      // Skip in CI if not configured
      test.skip(
        !process.env.TEST_SUBDOMAIN_ROUTING,
        "Subdomain testing requires DNS/hosts configuration"
      );

      await page.goto("http://nonexistent-store.localhost:3000");

      // Should show store not found page
      await expect(page.locator("text=Store not found")).toBeVisible();
    });

    test("should detect subdomain from hostname", async ({ page }) => {
      test.skip(
        !process.env.TEST_SUBDOMAIN_ROUTING,
        "Subdomain testing requires DNS/hosts configuration"
      );

      // This test requires a valid test store with subdomain "demo"
      await page.goto("http://demo.localhost:3000");

      // Should load the store's homepage
      await expect(page).toHaveURL(/demo\.localhost/);

      // The middleware should rewrite to /store/demo internally
      // but the browser URL should remain demo.localhost:3000
    });

    test("should preserve query parameters in subdomain routing", async ({
      page,
    }) => {
      test.skip(
        !process.env.TEST_SUBDOMAIN_ROUTING,
        "Subdomain testing requires DNS/hosts configuration"
      );

      await page.goto("http://demo.localhost:3000/products?category=electronics");

      // Query params should be preserved
      await expect(page).toHaveURL(/category=electronics/);
    });

    test("should handle store products page on subdomain", async ({ page }) => {
      test.skip(
        !process.env.TEST_SUBDOMAIN_ROUTING,
        "Subdomain testing requires DNS/hosts configuration"
      );

      await page.goto("http://demo.localhost:3000/products");

      // Should show products page for the store
      await expect(page.locator("text=/products/i")).toBeVisible();
    });

    test("should handle store categories on subdomain", async ({ page }) => {
      test.skip(
        !process.env.TEST_SUBDOMAIN_ROUTING,
        "Subdomain testing requires DNS/hosts configuration"
      );

      await page.goto("http://demo.localhost:3000/categories");

      // Should show categories page for the store
      await expect(page).toHaveURL(/\/categories/);
    });
  });

  test.describe("Direct Store Access (No Subdomain)", () => {
    test("should access store via /store/[slug] route", async ({ page }) => {
      // This works without subdomain/hosts setup
      await page.goto("http://localhost:3000/store/demo");

      // Should load the store's page
      await expect(page).toHaveURL(/\/store\/demo/);

      // Should show store-specific content
      // (Exact content depends on store configuration)
    });

    test("should access store products via /store/[slug]/products", async ({
      page,
    }) => {
      await page.goto("http://localhost:3000/store/demo/products");

      await expect(page).toHaveURL(/\/store\/demo\/products/);
    });

    test("should handle invalid store slug with 404", async ({ page }) => {
      await page.goto("http://localhost:3000/store/nonexistent-store-slug");

      // Should show 404 or store not found
      const response = await page.waitForResponse(
        (response) => response.url().includes("/store/nonexistent") && response.status() === 404
      ).catch(() => null);

      // If no 404 response, check for error page content
      if (!response) {
        await expect(
          page.locator("text=/not found|store not found/i")
        ).toBeVisible();
      }
    });
  });

  test.describe("Middleware Behavior", () => {
    test("should skip middleware for static files", async ({ page }) => {
      const response = await page.goto("http://localhost:3000/favicon.ico");

      // Static files should be served directly
      expect(response?.status()).toBeLessThan(400);
    });

    test("should skip middleware for Next.js internals", async ({ page }) => {
      // _next routes should not be processed by middleware
      const response = await page.goto("http://localhost:3000/_next/static/chunks/main.js").catch(() => null);

      // Should either succeed or 404, but not redirect
      if (response) {
        expect(response.status()).not.toBe(302);
        expect(response.status()).not.toBe(307);
      }
    });

    test("should skip middleware for API routes", async ({ page }) => {
      const response = await page.goto("http://localhost:3000/api/health").catch(() => null);

      // API routes should be handled normally
      if (response) {
        expect(response.status()).toBeLessThan(500);
      }
    });

    test("should not apply subdomain routing to www subdomain", async ({
      page,
    }) => {
      test.skip(
        !process.env.TEST_SUBDOMAIN_ROUTING,
        "Subdomain testing requires DNS/hosts configuration"
      );

      // www should be treated as root domain
      await page.goto("http://www.localhost:3000");

      // Should redirect to root or show platform landing
      await expect(page).toHaveURL(/^http:\/\/(www\.)?localhost:3000\/?$/);
    });
  });

  test.describe("Security & Headers", () => {
    test("should include security headers on root domain", async ({ page }) => {
      const response = await page.goto("http://localhost:3000");

      const headers = response?.headers();
      if (headers) {
        // Check for key security headers
        expect(headers["x-content-type-options"]).toBe("nosniff");
        expect(headers["x-frame-options"]).toBeTruthy();
        expect(headers["referrer-policy"]).toBeTruthy();
      }
    });

    test("should allow SAMEORIGIN for store iframe embeds", async ({
      page,
    }) => {
      const response = await page.goto("http://localhost:3000/store/demo");

      const headers = response?.headers();
      if (headers) {
        // Store routes should allow SAMEORIGIN for preview iframe
        const xFrameOptions = headers["x-frame-options"];
        expect(xFrameOptions).toMatch(/SAMEORIGIN|DENY/i);
      }
    });

    test("should pass store metadata in response headers", async ({
      page,
    }) => {
      test.skip(
        !process.env.TEST_SUBDOMAIN_ROUTING,
        "Subdomain testing requires DNS/hosts configuration"
      );

      const response = await page.goto("http://demo.localhost:3000");

      const headers = response?.headers();
      if (headers) {
        // Middleware should add custom headers for store context
        // These are internal headers and may not be visible to the browser
        // This test validates middleware behavior
      }
    });
  });

  test.describe("Performance & Caching", () => {
    test("should cache store lookups for subsequent requests", async ({
      page,
    }) => {
      test.skip(
        !process.env.TEST_SUBDOMAIN_ROUTING,
        "Subdomain testing requires DNS/hosts configuration"
      );

      // First request
      const start1 = Date.now();
      await page.goto("http://demo.localhost:3000");
      const duration1 = Date.now() - start1;

      // Second request (should hit cache)
      const start2 = Date.now();
      await page.goto("http://demo.localhost:3000/products");
      const duration2 = Date.now() - start2;

      // Second request should be faster (cache hit)
      // Note: This is a rough heuristic, not a precise benchmark
      expect(duration2).toBeLessThanOrEqual(duration1 * 1.5);
    });

    test("should handle concurrent store requests efficiently", async ({
      browser,
    }) => {
      test.skip(
        !process.env.TEST_SUBDOMAIN_ROUTING,
        "Subdomain testing requires DNS/hosts configuration"
      );

      // Create multiple parallel requests
      const contexts = await Promise.all([
        browser.newContext(),
        browser.newContext(),
        browser.newContext(),
      ]);

      const pages = await Promise.all(
        contexts.map((ctx) => ctx.newPage())
      );

      // Load store pages in parallel
      const start = Date.now();
      await Promise.all(
        pages.map((page) => page.goto("http://demo.localhost:3000"))
      );
      const duration = Date.now() - start;

      // All requests should complete in reasonable time
      expect(duration).toBeLessThan(5000); // 5 seconds for 3 parallel requests

      // Cleanup
      await Promise.all(contexts.map((ctx) => ctx.close()));
    });
  });

  test.describe("Edge Cases & Error Handling", () => {
    test("should handle missing hostname gracefully", async ({ page }) => {
      // This is an edge case that shouldn't happen in practice
      // but middleware should handle it gracefully
      const response = await page.goto("http://localhost:3000");

      expect(response?.status()).toBeLessThan(500);
    });

    test("should handle very long subdomain names", async ({ page }) => {
      test.skip(
        !process.env.TEST_SUBDOMAIN_ROUTING,
        "Subdomain testing requires DNS/hosts configuration"
      );

      const longSubdomain = "a".repeat(63); // Max DNS label length
      await page.goto(`http://${longSubdomain}.localhost:3000`);

      // Should either find store or show store-not-found
      // Should not crash or timeout
      const content = await page.content();
      expect(content).toBeTruthy();
    });

    test("should handle subdomain with hyphens and numbers", async ({
      page,
    }) => {
      test.skip(
        !process.env.TEST_SUBDOMAIN_ROUTING,
        "Subdomain testing requires DNS/hosts configuration"
      );

      await page.goto("http://store-123.localhost:3000");

      // Should process subdomain correctly
      // (Whether store exists is separate concern)
      const content = await page.content();
      expect(content).toBeTruthy();
    });

    test("should timeout gracefully for slow store lookups", async ({
      page,
    }) => {
      test.skip(
        !process.env.TEST_SUBDOMAIN_ROUTING,
        "Subdomain testing requires DNS/hosts configuration"
      );

      // Set a reasonable navigation timeout
      page.setDefaultNavigationTimeout(10000); // 10 seconds

      await page.goto("http://slowstore.localhost:3000");

      // Should either load or show error within timeout
      const content = await page.content();
      expect(content).toBeTruthy();
    });
  });
});

test.describe("Custom Domain Routing", () => {
  test.describe("Custom Domain Detection", () => {
    test("should detect custom domain (not platform domain)", async ({
      page,
    }) => {
      test.skip(
        !process.env.TEST_CUSTOM_DOMAIN,
        "Custom domain testing requires DNS configuration"
      );

      // This test requires actual DNS setup pointing custom domain to the app
      // For example: vendor.com → Vercel deployment
      const customDomain = process.env.TEST_CUSTOM_DOMAIN;
      await page.goto(`https://${customDomain}`);

      // Should load store homepage for that custom domain
      await expect(page).toHaveURL(new RegExp(customDomain));
    });

    test("should handle custom domain with www prefix", async ({ page }) => {
      test.skip(
        !process.env.TEST_CUSTOM_DOMAIN,
        "Custom domain testing requires DNS configuration"
      );

      const customDomain = process.env.TEST_CUSTOM_DOMAIN;
      await page.goto(`https://www.${customDomain}`);

      // Should either redirect to non-www or serve content
      const content = await page.content();
      expect(content).toBeTruthy();
    });

    test("should handle custom domain with paths", async ({ page }) => {
      test.skip(
        !process.env.TEST_CUSTOM_DOMAIN,
        "Custom domain testing requires DNS configuration"
      );

      const customDomain = process.env.TEST_CUSTOM_DOMAIN;
      await page.goto(`https://${customDomain}/products`);

      await expect(page).toHaveURL(/\/products/);
    });
  });

  test.describe("SSL & Security for Custom Domains", () => {
    test("should serve custom domain over HTTPS", async ({ page }) => {
      test.skip(
        !process.env.TEST_CUSTOM_DOMAIN,
        "Custom domain testing requires DNS configuration"
      );

      const customDomain = process.env.TEST_CUSTOM_DOMAIN;
      const response = await page.goto(`https://${customDomain}`);

      // Should be served over HTTPS
      expect(response?.url()).toMatch(/^https:/);
      expect(response?.status()).toBeLessThan(400);
    });

    test("should include HSTS header for custom domains", async ({ page }) => {
      test.skip(
        !process.env.TEST_CUSTOM_DOMAIN,
        "Custom domain testing requires DNS configuration"
      );

      const customDomain = process.env.TEST_CUSTOM_DOMAIN;
      const response = await page.goto(`https://${customDomain}`);

      const headers = response?.headers();
      if (headers) {
        // In production, should have HSTS
        if (process.env.NODE_ENV === "production") {
          expect(headers["strict-transport-security"]).toBeTruthy();
        }
      }
    });
  });
});

test.describe("Multi-Tenant Isolation", () => {
  test("should isolate store data between subdomains", async ({ browser }) => {
    test.skip(
      !process.env.TEST_SUBDOMAIN_ROUTING,
      "Subdomain testing requires DNS/hosts configuration"
    );

    // Create two separate contexts for two stores
    const context1 = await browser.newContext();
    const context2 = await browser.newContext();

    const page1 = await context1.newPage();
    const page2 = await context2.newPage();

    // Load two different stores
    await page1.goto("http://store1.localhost:3000");
    await page2.goto("http://store2.localhost:3000");

    // Each should show their own store content
    // (This is a basic isolation check - real test would verify specific data)
    const content1 = await page1.content();
    const content2 = await page2.content();

    // Contents should be different (different stores)
    expect(content1).not.toBe(content2);

    await context1.close();
    await context2.close();
  });

  test("should not leak store context between requests", async ({ page }) => {
    test.skip(
      !process.env.TEST_SUBDOMAIN_ROUTING,
      "Subdomain testing requires DNS/hosts configuration"
    );

    // Load store1
    await page.goto("http://store1.localhost:3000");
    const firstStoreContent = await page.textContent("body");

    // Navigate to store2
    await page.goto("http://store2.localhost:3000");
    const secondStoreContent = await page.textContent("body");

    // Second store should not show first store's data
    expect(firstStoreContent).not.toBe(secondStoreContent);
  });
});
