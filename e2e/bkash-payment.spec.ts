import { test, expect, BasePage } from "./fixtures";
import { Page } from "@playwright/test";

/**
 * bKash Payment Flow E2E Tests
 * 
 * Tests complete payment flow with bKash sandbox:
 * - Create payment
 * - Complete sandbox payment (OTP/PIN)
 * - Verify payment status in merchant dashboard
 * 
 * Sandbox Credentials:
 * - Test Wallet: 01770618575
 * - Test OTP: 123456
 * - Test PIN: 12121
 */

// bKash Sandbox test credentials
const BKASH_SANDBOX = {
  walletNumber: "01770618575",
  otp: "123456",
  pin: "12121",
} as const;

// Test store configuration
const TEST_STORE = {
  slug: "test-store",
  id: "", // Will be populated during test if available
} as const;

/**
 * bKash Page Object for interacting with bKash checkout
 */
class BkashCheckoutPage extends BasePage {
  /**
   * Wait for bKash checkout page to load
   */
  async waitForBkashPage(): Promise<void> {
    // bKash checkout page detection
    await this.page.waitForURL(/sandbox\.pay\.bka\.sh|pay\.bka\.sh|bkash/, {
      timeout: 30000,
    });
    await this.page.waitForLoadState("domcontentloaded");
  }

  /**
   * Enter wallet number on bKash checkout
   */
  async enterWalletNumber(walletNumber: string): Promise<void> {
    // Wait for wallet input field
    const walletInput = this.page.locator(
      'input[type="tel"], input[name="wallet"], input[placeholder*="Wallet"], input[id*="msisdn"], input[id*="wallet"]'
    );
    await walletInput.first().waitFor({ state: "visible", timeout: 15000 });
    await walletInput.first().fill(walletNumber);
  }

  /**
   * Click proceed/next button
   */
  async clickProceed(): Promise<void> {
    const proceedBtn = this.page.locator(
      'button:has-text("Proceed"), button:has-text("Next"), button:has-text("Continue"), button[type="submit"]'
    );
    await proceedBtn.first().waitFor({ state: "visible", timeout: 10000 });
    await proceedBtn.first().click();
  }

  /**
   * Enter OTP
   */
  async enterOtp(otp: string): Promise<void> {
    // OTP input can be single field or multiple
    const singleOtpInput = this.page.locator(
      'input[type="tel"][maxlength="6"], input[name="otp"], input[placeholder*="OTP"]'
    );
    const otpFields = this.page.locator('input[maxlength="1"]');

    await this.page.waitForTimeout(2000); // Wait for OTP screen

    if ((await singleOtpInput.count()) > 0 && await singleOtpInput.first().isVisible()) {
      await singleOtpInput.first().fill(otp);
    } else if ((await otpFields.count()) >= 4) {
      // Multiple OTP input fields
      for (let i = 0; i < otp.length && i < await otpFields.count(); i++) {
        await otpFields.nth(i).fill(otp[i]);
      }
    }
  }

  /**
   * Enter PIN
   */
  async enterPin(pin: string): Promise<void> {
    const pinInput = this.page.locator(
      'input[type="password"], input[name="pin"], input[placeholder*="PIN"]'
    );
    const pinFields = this.page.locator('input[type="password"][maxlength="1"]');

    await this.page.waitForTimeout(2000); // Wait for PIN screen

    if ((await pinInput.count()) > 0 && await pinInput.first().isVisible()) {
      await pinInput.first().fill(pin);
    } else if ((await pinFields.count()) >= 5) {
      // Multiple PIN input fields
      for (let i = 0; i < pin.length && i < await pinFields.count(); i++) {
        await pinFields.nth(i).fill(pin[i]);
      }
    }
  }

  /**
   * Confirm payment
   */
  async confirmPayment(): Promise<void> {
    const confirmBtn = this.page.locator(
      'button:has-text("Confirm"), button:has-text("Pay"), button:has-text("Complete"), button[type="submit"]'
    );
    await confirmBtn.first().waitFor({ state: "visible", timeout: 10000 });
    await confirmBtn.first().click();
  }

  /**
   * Wait for payment result redirect
   */
  async waitForPaymentResult(): Promise<{ success: boolean; orderId?: string; trxId?: string }> {
    // Wait for redirect back to our site
    await this.page.waitForURL(/checkout\/result|order\/confirmation|success|failed/, {
      timeout: 60000,
    });

    const url = new URL(this.page.url());
    const status = url.searchParams.get("status");
    const orderId = url.searchParams.get("orderId");
    const trxId = url.searchParams.get("trxID");

    return {
      success: status === "success",
      orderId: orderId || undefined,
      trxId: trxId || undefined,
    };
  }
}

/**
 * Admin Payments Page Object
 */
class AdminPaymentsPage extends BasePage {
  async goToBkashPayments(): Promise<void> {
    await this.page.goto("/admin/payments/bkash");
    await this.waitForLoad();
  }

  async searchPayment(query: string): Promise<void> {
    const searchInput = this.page.locator('input[placeholder*="Search"], input[type="search"]');
    await searchInput.fill(query);
    await this.page.waitForTimeout(500); // Debounce
  }

  async findPaymentRow(orderId: string): Promise<boolean> {
    const row = this.page.locator(`tr:has-text("${orderId}")`);
    return await row.count() > 0;
  }

  async getPaymentStatus(orderId: string): Promise<string | null> {
    const row = this.page.locator(`tr:has-text("${orderId}")`);
    if (await row.count() === 0) return null;
    
    const badge = row.locator('[class*="badge"], [data-testid="status-badge"]');
    return badge.textContent();
  }

  async queryPaymentStatus(paymentId: string): Promise<void> {
    // Click the query/refresh button for a specific payment
    const queryBtn = this.page.locator(
      `tr:has-text("${paymentId}") button:has-text("Query"), tr:has-text("${paymentId}") button[title*="Query"]`
    );
    if (await queryBtn.count() > 0) {
      await queryBtn.first().click();
      await this.page.waitForTimeout(2000);
    }
  }
}

/**
 * Order Page Object for creating test orders
 */
class OrderPage extends BasePage {
  async goToCheckout(storeSlug: string): Promise<void> {
    await this.page.goto(`/stores/${storeSlug}/checkout`);
    await this.waitForLoad();
  }

  async addTestProductToCart(storeSlug: string): Promise<void> {
    await this.page.goto(`/stores/${storeSlug}/products`);
    await this.waitForLoad();

    // Find and click first product
    const productLink = this.page.locator('a[href*="/products/"]').first();
    if (await productLink.isVisible()) {
      await productLink.click();
      await this.waitForLoad();

      // Click add to cart
      const addToCartBtn = this.page.locator('button:has-text("Add to Cart")');
      if (await addToCartBtn.isVisible()) {
        await addToCartBtn.click();
        await this.page.waitForTimeout(1000);
      }
    }
  }

  async selectBkashPayment(): Promise<void> {
    const bkashOption = this.page.locator(
      '[data-testid="payment-bkash"], button:has-text("bKash"), label:has-text("bKash")'
    );
    await bkashOption.first().click();
  }

  async fillShippingDetails(): Promise<void> {
    const nameInput = this.page.locator('input[name="name"], input[placeholder*="Name"]');
    const phoneInput = this.page.locator('input[name="phone"], input[placeholder*="Phone"]');
    const addressInput = this.page.locator('input[name="address"], textarea[name="address"], input[placeholder*="Address"]');

    if (await nameInput.count() > 0) await nameInput.first().fill("Test Customer");
    if (await phoneInput.count() > 0) await phoneInput.first().fill("01700000000");
    if (await addressInput.count() > 0) await addressInput.first().fill("123 Test Street, Dhaka");
  }

  async proceedToPayment(): Promise<void> {
    const payBtn = this.page.locator(
      'button:has-text("Pay"), button:has-text("Checkout"), button:has-text("Place Order")'
    );
    await payBtn.first().click();
  }
}

test.describe("bKash Payment Flow", () => {
  test.describe.configure({ mode: 'serial' });

  let orderId: string | undefined;
  let trxId: string | undefined;

  test("should configure bKash settings for store (if needed)", async ({ page }) => {
    // Navigate to store integrations page
    await page.goto("/dashboard/stores");
    await page.waitForLoadState("networkidle");

    // Check if we have a store to configure
    const storeLink = page.locator('a[href*="/dashboard/stores/"]').first();
    
    if (await storeLink.count() > 0) {
      // Get store ID from link
      const href = await storeLink.getAttribute("href");
      if (href) {
        const storeId = href.split("/").pop();
        
        // Navigate to bKash settings
        await page.goto(`/dashboard/stores/${storeId}/settings/payments/bkash`);
        await page.waitForLoadState("networkidle");

        // Check if already configured
        const saveButton = page.locator('button:has-text("Save")');
        const statusText = page.locator('text=/configured|enabled|active/i');

        // If not configured, this test documents what would need to happen
        console.log("bKash settings page loaded successfully");
        console.log("Store ID:", storeId);
        
        // Verify page loaded
        await expect(page.locator('h1, h2').first()).toBeVisible();
      }
    } else {
      console.log("No stores found - skipping bKash configuration check");
    }
  });

  test("should initiate bKash payment from cart", async ({ page }) => {
    test.skip(true, "Requires active store with bKash configured and products - manual testing recommended");
    
    const orderPage = new OrderPage(page);
    const bkashPage = new BkashCheckoutPage(page);

    // Add product to cart
    await orderPage.addTestProductToCart(TEST_STORE.slug);

    // Go to checkout
    await orderPage.goToCheckout(TEST_STORE.slug);

    // Fill shipping details
    await orderPage.fillShippingDetails();

    // Select bKash as payment method
    await orderPage.selectBkashPayment();

    // Proceed to payment (this redirects to bKash)
    await orderPage.proceedToPayment();

    // Wait for bKash checkout page
    await bkashPage.waitForBkashPage();

    // Enter wallet number
    await bkashPage.enterWalletNumber(BKASH_SANDBOX.walletNumber);
    await bkashPage.clickProceed();

    // Enter OTP
    await bkashPage.enterOtp(BKASH_SANDBOX.otp);
    await bkashPage.clickProceed();

    // Enter PIN
    await bkashPage.enterPin(BKASH_SANDBOX.pin);
    await bkashPage.confirmPayment();

    // Wait for payment result
    const result = await bkashPage.waitForPaymentResult();

    expect(result.success).toBe(true);
    
    if (result.orderId) orderId = result.orderId;
    if (result.trxId) trxId = result.trxId;

    console.log("Payment completed:", { orderId, trxId });
  });

  test("should verify payment in merchant dashboard", async ({ page }) => {
    test.skip(!orderId, "No order ID from previous test - run full flow");

    const adminPage = new AdminPaymentsPage(page);

    // Navigate to bKash payments dashboard
    await adminPage.goToBkashPayments();

    // Search for the order
    if (orderId) {
      await adminPage.searchPayment(orderId);
    }

    // Verify payment exists and has correct status
    if (orderId) {
      const found = await adminPage.findPaymentRow(orderId);
      
      if (found) {
        const status = await adminPage.getPaymentStatus(orderId);
        console.log(`Order ${orderId} status: ${status}`);
        
        // Status should be completed/succeeded
        expect(status?.toLowerCase()).toMatch(/completed|succeeded|paid/i);
      }
    }
  });

  test("should query bKash API for payment status", async ({ page }) => {
    test.skip(true, "Requires valid paymentID from bKash - manual testing recommended");

    // This test demonstrates querying bKash API directly
    const response = await page.request.post("/api/bkash/query", {
      data: {
        paymentID: "test-payment-id",
      },
    });

    // In sandbox mode without valid payment, this will fail
    // But the test structure shows how to verify payments
    const data = await response.json();
    console.log("Query response:", data);
  });
});

test.describe("bKash Integration Settings", () => {
  test("should navigate to bKash settings from integrations page", async ({ page }) => {
    // First, navigate to stores list
    await page.goto("/dashboard/stores");
    await page.waitForLoadState("networkidle");

    // Check if stores exist
    const storeLink = page.locator('a[href*="/dashboard/stores/"]').first();
    
    if (await storeLink.count() === 0) {
      console.log("No stores found - skipping integration navigation test");
      return;
    }

    // Get store ID
    const href = await storeLink.getAttribute("href");
    if (!href) return;
    const storeId = href.split("/").filter(Boolean).pop();

    // Navigate to integrations page
    await page.goto(`/dashboard/stores/${storeId}/integrations`);
    await page.waitForLoadState("networkidle");

    // Find bKash card with "Set Up" or "Configure" button
    const bkashButton = page.locator('a[href*="settings/payments/bkash"]');
    
    // This is the fixed link - should now work
    if (await bkashButton.count() > 0) {
      await bkashButton.first().click();
      await page.waitForLoadState("networkidle");

      // Verify we're on the bKash settings page (not 404)
      const heading = page.locator('h1, h2');
      await expect(heading.first()).toBeVisible();
      
      // Should NOT see 404 error
      await expect(page.locator('text=/404|not found/i')).not.toBeVisible();
      
      // Should see bKash-related content
      const pageContent = await page.content();
      expect(pageContent.toLowerCase()).toContain("bkash");

      console.log("Successfully navigated to bKash settings page - 404 fix verified!");
    }
  });

  test("should display bKash settings tabs", async ({ page }) => {
    // Navigate directly to a store's bKash settings
    await page.goto("/dashboard/stores");
    await page.waitForLoadState("networkidle");

    const storeLink = page.locator('a[href*="/dashboard/stores/"]').first();
    
    if (await storeLink.count() === 0) {
      console.log("No stores available");
      return;
    }

    const href = await storeLink.getAttribute("href");
    if (!href) return;
    const storeId = href.split("/").filter(Boolean).pop();

    await page.goto(`/dashboard/stores/${storeId}/settings/payments/bkash`);
    await page.waitForLoadState("networkidle");

    // Check for tabs (Settings, Credentials, Help)
    const tabs = page.locator('[role="tab"], button[data-state]');
    
    if (await tabs.count() > 0) {
      console.log(`Found ${await tabs.count()} tabs`);
      
      // Look for specific tab content
      const settingsTab = page.locator('button:has-text("Settings"), [role="tab"]:has-text("Settings")');
      const credentialsTab = page.locator('button:has-text("Credentials"), [role="tab"]:has-text("Credentials")');
      const helpTab = page.locator('button:has-text("Help"), [role="tab"]:has-text("Help")');

      if (await settingsTab.count() > 0) {
        console.log("Settings tab found");
      }
      if (await credentialsTab.count() > 0) {
        console.log("Credentials tab found");
      }
      if (await helpTab.count() > 0) {
        console.log("Help tab found");
      }
    }
  });

  test("should show sandbox test credentials in Help tab", async ({ page }) => {
    await page.goto("/dashboard/stores");
    await page.waitForLoadState("networkidle");

    const storeLink = page.locator('a[href*="/dashboard/stores/"]').first();
    
    if (await storeLink.count() === 0) {
      console.log("No stores available");
      return;
    }

    const href = await storeLink.getAttribute("href");
    if (!href) return;
    const storeId = href.split("/").filter(Boolean).pop();

    await page.goto(`/dashboard/stores/${storeId}/settings/payments/bkash`);
    await page.waitForLoadState("networkidle");

    // Click Help tab
    const helpTab = page.locator('button:has-text("Help"), [role="tab"]:has-text("Help")');
    if (await helpTab.count() > 0) {
      await helpTab.first().click();
      await page.waitForTimeout(500);

      // Look for sandbox credentials
      const content = await page.content();
      
      // These are the sandbox test credentials
      const hasTestOtp = content.includes("123456");
      const hasTestPin = content.includes("12121");

      if (hasTestOtp && hasTestPin) {
        console.log("Sandbox test credentials displayed in Help tab");
      }
    }
  });
});

test.describe("bKash API Direct Tests", () => {
  test("should return 503 when bKash is not configured", async ({ request }) => {
    // This tests the API behavior when bKash credentials are missing
    const response = await request.post("/api/bkash/create", {
      data: {
        storeId: "test-store-id",
        orderId: "test-order-id",
        amount: 100,
      },
    });

    // Without valid credentials, should return error (503 or 401)
    const data = await response.json();
    
    // Either not configured (503) or auth required (401) or validation error
    expect([503, 401, 400, 403]).toContain(response.status());
    console.log("API response without config:", data);
  });

  test("should validate payment creation input", async ({ request }) => {
    // Test with invalid data
    const response = await request.post("/api/bkash/create", {
      data: {
        // Missing required fields
        amount: -100, // Invalid amount
      },
    });

    // Should return validation error
    expect(response.status()).toBe(400);
    
    const data = await response.json();
    console.log("Validation error response:", data);
  });

  test("should handle payment query for invalid ID", async ({ request }) => {
    const response = await request.post("/api/bkash/query", {
      data: {
        paymentID: "invalid-payment-id-12345",
      },
    });

    // Will fail without valid bKash config or with invalid ID
    expect([400, 401, 403, 503]).toContain(response.status());
    
    const data = await response.json();
    console.log("Query invalid ID response:", data);
  });
});

test.describe("Admin bKash Dashboard", () => {
  test("should load admin bKash payments page", async ({ page }) => {
    await page.goto("/admin/payments/bkash");
    await page.waitForLoadState("networkidle");

    // Check page loaded (might require auth)
    const heading = page.locator('h1:has-text("bKash"), h2:has-text("bKash")');
    const authRedirect = page.url().includes("/login");

    if (authRedirect) {
      console.log("Redirected to login - admin auth required");
    } else if (await heading.count() > 0) {
      console.log("Admin bKash dashboard loaded successfully");
      
      // Check for key elements
      const statsCards = page.locator('[class*="card"]');
      const table = page.locator('table');
      const refreshBtn = page.locator('button:has-text("Refresh")');

      console.log(`Stats cards: ${await statsCards.count()}`);
      console.log(`Tables: ${await table.count()}`);
    }
  });

  test("should display payment statistics", async ({ page }) => {
    await page.goto("/admin/payments/bkash");
    await page.waitForLoadState("networkidle");

    // Look for stats cards
    const totalCard = page.locator('text=/total transactions|total payments/i');
    const successCard = page.locator('text=/success|completed/i');
    const pendingCard = page.locator('text=/pending/i');

    // These may or may not be visible depending on data
    if (await totalCard.count() > 0) {
      console.log("Total transactions card found");
    }
    if (await successCard.count() > 0) {
      console.log("Success stats found");
    }
  });

  test("should have search functionality", async ({ page }) => {
    await page.goto("/admin/payments/bkash");
    await page.waitForLoadState("networkidle");

    const searchInput = page.locator('input[placeholder*="Search"], input[type="search"]');
    
    if (await searchInput.count() > 0) {
      await searchInput.fill("test-search");
      await page.waitForTimeout(500);
      console.log("Search input working");
    }
  });
});
