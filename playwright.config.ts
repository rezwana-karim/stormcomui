import { defineConfig, devices } from "@playwright/test";

/**
 * Playwright configuration for StormCom E2E tests
 * @see https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
  // Test directory
  testDir: "./e2e",

  // Run tests in files in parallel
  fullyParallel: true,

  // Fail the build on CI if you accidentally left test.only in the source code
  forbidOnly: !!process.env.CI,

  // Retry on CI only
  retries: process.env.CI ? 2 : 0,

  // Opt out of parallel tests on CI for stability
  workers: process.env.CI ? 1 : undefined,

  // Reporter configuration
  reporter: [
    ["list"],
    ["html", { outputFolder: "playwright-report" }],
    ...(process.env.CI ? [["github", {}] as ["github", object]] : []),
  ],

  // Shared settings for all tests
  use: {
    // Base URL for all page.goto() calls
    baseURL: process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000",

    // Collect trace when retrying the failed test
    trace: "on-first-retry",

    // Screenshot on failure
    screenshot: "only-on-failure",

    // Video recording
    video: process.env.CI ? "off" : "retain-on-failure",

    // Default timeout for actions
    actionTimeout: 10000,

    // Default navigation timeout
    navigationTimeout: 30000,
  },

  // Global timeout for each test
  timeout: 120000,

  // Expect timeout
  expect: {
    timeout: 10000,
  },
  
  // Shared settings for all tests
  use: {
    // Base URL for all page.goto() calls
    baseURL: process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000",

    // Collect trace when retrying the failed test
    trace: "on-first-retry",

    // Screenshot on failure
    screenshot: "only-on-failure",

    // Video recording
    video: process.env.CI ? "off" : "retain-on-failure",

    // Default timeout for actions
    actionTimeout: 10000,

    // Navigation timeout (increased for slow dev server)
    navigationTimeout: 90000,
  },

  // Output directory for test artifacts
  outputDir: "test-results",

  // Configure projects for major browsers
  projects: [
    // Setup project - runs before tests
    { name: 'setup', testMatch: /.*\.setup\.ts/ },
    
    {
      name: "chromium",
      use: { 
        ...devices["Desktop Chrome"],
        storageState: '.auth/user.json',
      },
      dependencies: ['setup'],
    },
    {
      name: "firefox",
      use: { 
        ...devices["Desktop Firefox"],
        storageState: '.auth/user.json',
      },
      dependencies: ['setup'],
    },
    {
      name: "webkit",
      use: { ...devices["Desktop Safari"] },
    },

    // Mobile viewports
    {
      name: "Mobile Chrome",
      use: { ...devices["Pixel 5"] },
    },
    {
      name: "Mobile Safari",
      use: { ...devices["iPhone 12"] },
    },
  ],

  // Run local dev server before starting the tests
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 120 * 1000,
    stdout: "ignore",
    stderr: "pipe",
  },
});
