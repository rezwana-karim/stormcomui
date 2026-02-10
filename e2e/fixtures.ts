import { test as base, expect, Page, Locator } from "@playwright/test";

/**
 * Test fixtures for StormCom E2E tests
 */

/**
 * Test user credentials for different roles
 */
export const TEST_USERS = {
  customer: {
    email: "customer@example.com",
    name: "Test Customer",
  },
  storeOwner: {
    email: "owner@example.com",
    name: "Store Owner",
  },
  superAdmin: {
    email: "admin@stormcom.dev",
    name: "Super Admin",
  },
} as const;

/**
 * Common test data
 */
export const TEST_DATA = {
  store: {
    slug: "demo-store",
    name: "Demo Store",
    id: "cmldzhyd8000ffmy4qbb2xfa7",
  },
  product: {
    name: "Test Product",
    price: 29.99,
  },
} as const;

/**
 * Extended test fixtures with common utilities
 */
export interface TestFixtures {
  /** Navigate to store page */
  goToStore: (slug?: string) => Promise<void>;
  /** Wait for page to be fully loaded */
  waitForPageLoad: () => Promise<void>;
  /** Get current toast message */
  getToast: () => Promise<Locator>;
  /** Close any open dialogs */
  closeDialogs: () => Promise<void>;
}

/**
 * Page Object for common page interactions
 */
export class BasePage {
  constructor(protected page: Page) {}

  /**
   * Wait for the page to be fully loaded
   */
  async waitForLoad(): Promise<void> {
    await this.page.waitForLoadState("networkidle");
  }

  /**
   * Get the current page title
   */
  async getTitle(): Promise<string> {
    return this.page.title();
  }

  /**
   * Check if element is visible
   */
  async isVisible(selector: string): Promise<boolean> {
    const element = this.page.locator(selector);
    return element.isVisible();
  }

  /**
   * Click element with retry
   */
  async clickWithRetry(
    selector: string,
    options?: { timeout?: number }
  ): Promise<void> {
    const element = this.page.locator(selector);
    await element.waitFor({ state: "visible", timeout: options?.timeout });
    await element.click();
  }

  /**
   * Fill input with value
   */
  async fillInput(selector: string, value: string): Promise<void> {
    const input = this.page.locator(selector);
    await input.fill(value);
  }

  /**
   * Get text content of element
   */
  async getText(selector: string): Promise<string | null> {
    const element = this.page.locator(selector);
    return element.textContent();
  }

  /**
   * Wait for toast notification
   */
  async waitForToast(message?: string): Promise<Locator> {
    const toast = this.page.locator('[data-sonner-toast], [role="status"]');
    await toast.first().waitFor({ state: "visible" });
    if (message) {
      await expect(toast.first()).toContainText(message);
    }
    return toast.first();
  }

  /**
   * Dismiss all toasts
   */
  async dismissToasts(): Promise<void> {
    const dismissButtons = this.page.locator('[data-sonner-dismiss]');
    const count = await dismissButtons.count();
    for (let i = 0; i < count; i++) {
      await dismissButtons.nth(i).click();
    }
  }
}

/**
 * Auth page object for login/signup flows
 */
export class AuthPage extends BasePage {
  async goToLogin(): Promise<void> {
    await this.page.goto("/login");
    await this.waitForLoad();
  }

  async goToSignup(): Promise<void> {
    await this.page.goto("/signup");
    await this.waitForLoad();
  }

  async loginWithEmail(email: string): Promise<void> {
    await this.fillInput('input[name="email"], input[type="email"]', email);
    await this.page.locator('button[type="submit"]').click();
  }

  async waitForMagicLinkMessage(): Promise<void> {
    await this.page.waitForSelector('text=/magic link|check your email/i');
  }
}

/**
 * Store page object for store interactions
 */
export class StorePage extends BasePage {
  constructor(
    page: Page,
    private storeSlug: string = TEST_DATA.store.slug
  ) {
    super(page);
  }

  async goToStore(): Promise<void> {
    await this.page.goto(`/stores/${this.storeSlug}`);
    await this.waitForLoad();
  }

  async goToProducts(): Promise<void> {
    await this.page.goto(`/stores/${this.storeSlug}/products`);
    await this.waitForLoad();
  }

  async goToProduct(slug: string): Promise<void> {
    await this.page.goto(`/stores/${this.storeSlug}/products/${slug}`);
    await this.waitForLoad();
  }

  async clickProduct(name: string): Promise<void> {
    await this.page.locator(`text=${name}`).first().click();
  }

  async addToCart(): Promise<void> {
    await this.clickWithRetry('button:has-text("Add to Cart")');
    await this.waitForToast("added to cart");
  }

  async openCart(): Promise<void> {
    await this.clickWithRetry('[data-testid="cart-trigger"], button:has-text("Cart")');
  }

  async getCartItemCount(): Promise<number> {
    const badge = this.page.locator('[data-testid="cart-count"]');
    const text = await badge.textContent();
    return text ? parseInt(text, 10) : 0;
  }
}

/**
 * Cart page object for cart interactions
 */
export class CartPage extends BasePage {
  async goToCart(): Promise<void> {
    await this.page.goto("/cart");
    await this.waitForLoad();
  }

  async getItemCount(): Promise<number> {
    const items = this.page.locator('[data-testid="cart-item"]');
    return items.count();
  }

  async updateQuantity(itemIndex: number, quantity: number): Promise<void> {
    const quantityInput = this.page
      .locator('[data-testid="cart-item"]')
      .nth(itemIndex)
      .locator('input[type="number"]');
    await quantityInput.fill(quantity.toString());
  }

  async removeItem(itemIndex: number): Promise<void> {
    const removeButton = this.page
      .locator('[data-testid="cart-item"]')
      .nth(itemIndex)
      .locator('button:has-text("Remove"), [data-testid="remove-item"]');
    await removeButton.click();
  }

  async getSubtotal(): Promise<string | null> {
    const subtotal = this.page.locator('[data-testid="cart-subtotal"]');
    return subtotal.textContent();
  }

  async proceedToCheckout(): Promise<void> {
    await this.clickWithRetry('button:has-text("Checkout")');
  }
}

/**
 * Checkout page object for checkout flow
 */
export class CheckoutPage extends BasePage {
  async goToCheckout(): Promise<void> {
    await this.page.goto("/checkout");
    await this.waitForLoad();
  }

  async fillShippingAddress(address: {
    name: string;
    line1: string;
    city: string;
    postalCode: string;
    country: string;
  }): Promise<void> {
    await this.fillInput('input[name="name"]', address.name);
    await this.fillInput('input[name="addressLine1"]', address.line1);
    await this.fillInput('input[name="city"]', address.city);
    await this.fillInput('input[name="postalCode"]', address.postalCode);
    await this.fillInput('input[name="country"]', address.country);
  }

  async selectPaymentMethod(method: string): Promise<void> {
    await this.page.locator(`[data-testid="payment-${method}"]`).click();
  }

  async placeOrder(): Promise<void> {
    await this.clickWithRetry('button:has-text("Place Order")');
  }

  async waitForOrderConfirmation(): Promise<void> {
    await this.page.waitForSelector('text=/order confirmed|thank you/i');
  }
}

/* eslint-disable react-hooks/rules-of-hooks */
/**
 * Create extended test with fixtures
 */
export const test = base.extend<TestFixtures>({
  goToStore: async ({ page }, use) => {
    const goToStore = async (slug?: string) => {
      const storeSlug = slug ?? TEST_DATA.store.slug;
      await page.goto(`/stores/${storeSlug}`);
      await page.waitForLoadState("networkidle");
    };
    await use(goToStore);
  },

  waitForPageLoad: async ({ page }, use) => {
    const waitForPageLoad = async () => {
      await page.waitForLoadState("networkidle");
    };
    await use(waitForPageLoad);
  },

  getToast: async ({ page }, use) => {
    const getToast = async () => {
      const toast = page.locator('[data-sonner-toast], [role="status"]');
      await toast.first().waitFor({ state: "visible" });
      return toast.first();
    };
    await use(getToast);
  },

  closeDialogs: async ({ page }, use) => {
    const closeDialogs = async () => {
      const closeButton = page.locator('[data-radix-dialog-close]');
      const count = await closeButton.count();
      for (let i = 0; i < count; i++) {
        await closeButton.nth(i).click({ force: true });
      }
    };
    await use(closeDialogs);
  },
});

export { expect };
