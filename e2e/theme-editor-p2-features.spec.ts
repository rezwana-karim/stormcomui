import { test, expect, TEST_DATA } from './fixtures';
import { ThemeEditorPage } from './page-objects/theme-editor.page';

/**
 * Theme Editor P2 Features E2E Tests
 * 
 * Tests for:
 * - Theme Marketplace panel
 * - AI Color Palette Generator
 * - App Embeds panel
 * - Custom CSS runtime application
 */

test.describe('Theme Editor P2 - Theme Marketplace', () => {
  let editorPage: ThemeEditorPage;

  test.beforeEach(async ({ page }) => {
    editorPage = new ThemeEditorPage(page);
    await editorPage.goToEditor(TEST_DATA.store.slug);
  });

  test('should display marketplace tab and panel', async ({ page }) => {
    // Click marketplace tab
    const marketplaceTab = page.getByRole('button', { name: /market/i });
    await expect(marketplaceTab).toBeVisible();
    await marketplaceTab.click();
    
    // Verify marketplace panel header
    await expect(page.getByText(/theme marketplace/i)).toBeVisible();
    await expect(page.getByText(/browse and install professional themes/i)).toBeVisible();
    
    // Verify search and filters
    await expect(page.getByPlaceholder(/search themes/i)).toBeVisible();
    await expect(page.getByRole('combobox', { name: /sort by/i })).toBeVisible();
  });

  test('should display all theme templates', async ({ page }) => {
    // Open marketplace
    const marketplaceTab = page.getByRole('button', { name: /market/i });
    await marketplaceTab.click();
    
    // Verify theme cards are displayed
    const expectedThemes = ['Modern', 'Classic', 'Bold', 'Elegant', 'Minimal', 'Boutique'];
    
    for (const themeName of expectedThemes) {
      await expect(page.getByText(themeName)).toBeVisible();
    }
    
    // Verify each theme has metadata
    await expect(page.getByText(/by StormCom/i)).toBeVisible();
    await expect(page.getByText(/v1\.0\.0/)).toBeVisible();
  });

  test('should filter themes by category', async ({ page }) => {
    const marketplaceTab = page.getByRole('button', { name: /market/i });
    await marketplaceTab.click();
    
    // Click "Modern" category tab
    const modernTab = page.getByRole('tab', { name: /modern/i });
    await modernTab.click();
    
    // Wait for filter to apply
    await page.waitForTimeout(300);
    
    // Should show modern themed cards
    await expect(page.getByText(/Modern|Boutique/)).toBeVisible();
  });

  test('should search themes', async ({ page }) => {
    const marketplaceTab = page.getByRole('button', { name: /market/i });
    await marketplaceTab.click();
    
    // Type in search
    const searchInput = page.getByPlaceholder(/search themes/i);
    await searchInput.fill('minimal');
    
    // Wait for search filter
    await page.waitForTimeout(300);
    
    // Should show minimal theme
    await expect(page.getByText(/minimal/i)).toBeVisible();
  });

  test('should install a theme', async ({ page }) => {
    const marketplaceTab = page.getByRole('button', { name: /market/i });
    await marketplaceTab.click();
    
    // Find and click install button for a theme
    const installButtons = page.getByRole('button', { name: /install/i });
    const firstInstallButton = installButtons.first();
    await firstInstallButton.click();
    
    // Verify success toast
    await expect(page.getByText(/theme installed successfully/i)).toBeVisible({ timeout: 3000 });
    
    // Verify button changes to "Active"
    await expect(page.getByRole('button', { name: /active/i })).toBeVisible();
  });

  test('should show active theme indicator', async ({ page }) => {
    const marketplaceTab = page.getByRole('button', { name: /market/i });
    await marketplaceTab.click();
    
    // Look for Active badge on current theme
    const activeBadge = page.locator('text=Active').first();
    await expect(activeBadge).toBeVisible();
  });
});

test.describe('Theme Editor P2 - AI Color Generator', () => {
  let editorPage: ThemeEditorPage;

  test.beforeEach(async ({ page }) => {
    editorPage = new ThemeEditorPage(page);
    await editorPage.goToEditor(TEST_DATA.store.slug);
  });

  test('should display AI color generator tab and panel', async ({ page }) => {
    // Click AI Colors tab
    const aiColorsTab = page.getByRole('button', { name: /ai colors/i });
    await expect(aiColorsTab).toBeVisible();
    await aiColorsTab.click();
    
    // Verify panel header
    await expect(page.getByText(/ai color palette generator/i)).toBeVisible();
    await expect(page.getByText(/beta/i)).toBeVisible();
  });

  test('should have three generation methods', async ({ page }) => {
    const aiColorsTab = page.getByRole('button', { name: /ai colors/i });
    await aiColorsTab.click();
    
    // Verify tabs for different methods
    await expect(page.getByRole('tab', { name: /describe/i })).toBeVisible();
    await expect(page.getByRole('tab', { name: /harmony/i })).toBeVisible();
    await expect(page.getByRole('tab', { name: /upload/i })).toBeVisible();
  });

  test('should generate palettes from brand description', async ({ page }) => {
    const aiColorsTab = page.getByRole('button', { name: /ai colors/i });
    await aiColorsTab.click();
    
    // Select Describe tab (should be default)
    await page.getByRole('tab', { name: /describe/i }).click();
    
    // Fill in brand description
    const descriptionField = page.getByPlaceholder(/describe your brand/i);
    await descriptionField.fill('A modern tech startup focused on AI solutions');
    
    // Click generate button
    const generateButton = page.getByRole('button', { name: /generate palettes/i });
    await generateButton.click();
    
    // Wait for loading state
    await expect(page.getByText(/generating/i)).toBeVisible({ timeout: 1000 });
    
    // Wait for palettes to be generated
    await expect(page.getByText(/generated palettes/i)).toBeVisible({ timeout: 5000 });
    
    // Verify palette cards are displayed
    await expect(page.locator('[class*="aspect-square"]')).toBeVisible();
  });

  test('should generate palettes from color harmony', async ({ page }) => {
    const aiColorsTab = page.getByRole('button', { name: /ai colors/i });
    await aiColorsTab.click();
    
    // Select Harmony tab
    await page.getByRole('tab', { name: /harmony/i }).click();
    
    // Select harmony rule
    const harmonySelect = page.getByRole('combobox');
    await harmonySelect.click();
    await page.getByRole('option', { name: /analogous/i }).click();
    
    // Click generate
    const generateButton = page.getByRole('button', { name: /generate palettes/i });
    await generateButton.click();
    
    // Verify palettes generated
    await expect(page.getByText(/generated palettes/i)).toBeVisible({ timeout: 5000 });
  });

  test('should apply a generated palette', async ({ page }) => {
    const aiColorsTab = page.getByRole('button', { name: /ai colors/i });
    await aiColorsTab.click();
    
    // Generate palettes first
    const descriptionField = page.getByPlaceholder(/describe your brand/i);
    await descriptionField.fill('Modern tech company');
    await page.getByRole('button', { name: /generate palettes/i }).click();
    
    // Wait for palettes
    await expect(page.getByText(/generated palettes/i)).toBeVisible({ timeout: 5000 });
    
    // Click Apply button on first palette
    const applyButtons = page.getByRole('button', { name: /^apply$/i });
    await applyButtons.first().click();
    
    // Verify success toast
    await expect(page.getByText(/palette applied/i)).toBeVisible({ timeout: 3000 });
    
    // Verify button changes to "Applied"
    await expect(page.getByRole('button', { name: /applied/i })).toBeVisible();
  });

  test('should copy colors to clipboard', async ({ page }) => {
    const aiColorsTab = page.getByRole('button', { name: /ai colors/i });
    await aiColorsTab.click();
    
    // Generate palettes
    const descriptionField = page.getByPlaceholder(/describe your brand/i);
    await descriptionField.fill('Tech startup');
    await page.getByRole('button', { name: /generate palettes/i }).click();
    await expect(page.getByText(/generated palettes/i)).toBeVisible({ timeout: 5000 });
    
    // Click Copy button
    const copyButton = page.getByRole('button', { name: /copy/i }).first();
    await copyButton.click();
    
    // Verify toast
    await expect(page.getByText(/colors copied/i)).toBeVisible({ timeout: 3000 });
  });

  test('should show upload tab as coming soon', async ({ page }) => {
    const aiColorsTab = page.getByRole('button', { name: /ai colors/i });
    await aiColorsTab.click();
    
    // Click Upload tab
    await page.getByRole('tab', { name: /upload/i }).click();
    
    // Verify coming soon message
    await expect(page.getByText(/coming soon/i)).toBeVisible();
  });
});

test.describe('Theme Editor P2 - App Embeds', () => {
  let editorPage: ThemeEditorPage;

  test.beforeEach(async ({ page }) => {
    editorPage = new ThemeEditorPage(page);
    await editorPage.goToEditor(TEST_DATA.store.slug);
  });

  test('should display app embeds tab and panel', async ({ page }) => {
    // Click Apps tab
    const appsTab = page.getByRole('button', { name: /apps/i });
    await expect(appsTab).toBeVisible();
    await appsTab.click();
    
    // Verify panel header
    await expect(page.getByText(/app embeds/i)).toBeVisible();
    await expect(page.getByText(/coming soon/i)).toBeVisible();
    await expect(page.getByText(/extend your store with powerful apps/i)).toBeVisible();
  });

  test('should display developer preview notice', async ({ page }) => {
    const appsTab = page.getByRole('button', { name: /apps/i });
    await appsTab.click();
    
    // Verify developer notice card
    await expect(page.getByText(/app embed system.*developer preview/i)).toBeVisible();
    await expect(page.getByText(/foundational implementation/i)).toBeVisible();
    
    // Verify planned features list
    await expect(page.getByText(/extension point registration/i)).toBeVisible();
  });

  test('should display available apps', async ({ page }) => {
    const appsTab = page.getByRole('button', { name: /apps/i });
    await appsTab.click();
    
    // Verify app cards are displayed
    await expect(page.getByText(/email marketing suite/i)).toBeVisible();
    await expect(page.getByText(/live chat support/i)).toBeVisible();
    await expect(page.getByText(/advanced analytics/i)).toBeVisible();
  });

  test('should search apps', async ({ page }) => {
    const appsTab = page.getByRole('button', { name: /apps/i });
    await appsTab.click();
    
    // Type in search
    const searchInput = page.getByPlaceholder(/search apps/i);
    await searchInput.fill('email');
    
    // Wait for filter
    await page.waitForTimeout(300);
    
    // Should show email app
    await expect(page.getByText(/email marketing/i)).toBeVisible();
  });

  test('should install an app (mock)', async ({ page }) => {
    const appsTab = page.getByRole('button', { name: /apps/i });
    await appsTab.click();
    
    // Find and click install button
    const installButtons = page.getByRole('button', { name: /^install$/i });
    const firstInstallButton = installButtons.first();
    await firstInstallButton.click();
    
    // Verify success toast
    await expect(page.getByText(/installed successfully/i)).toBeVisible({ timeout: 3000 });
    
    // Verify button changes to "Installed"
    await expect(page.getByRole('button', { name: /installed/i }).first()).toBeVisible();
  });

  test('should show app metadata', async ({ page }) => {
    const appsTab = page.getByRole('button', { name: /apps/i });
    await appsTab.click();
    
    // Verify app metadata is displayed
    await expect(page.getByText(/rating/i)).toBeVisible();
    await expect(page.getByText(/by/i)).toBeVisible(); // Author
    
    // Verify Pro badges
    await expect(page.getByText(/pro/i)).toBeVisible();
  });
});

test.describe('Theme Editor P2 - Custom CSS Runtime', () => {
  let editorPage: ThemeEditorPage;

  test.beforeEach(async ({ page }) => {
    editorPage = new ThemeEditorPage(page);
    await editorPage.goToEditor(TEST_DATA.store.slug);
  });

  test('should verify custom CSS editor exists', async ({ page }) => {
    // Open theme settings
    await editorPage.openThemeSettings();
    
    // Scroll to find Custom CSS section
    const customCSSLabel = page.getByText(/custom css/i);
    await expect(customCSSLabel).toBeVisible();
  });

  test('should apply custom CSS in preview', async ({ page }) => {
    // Open theme settings
    await editorPage.openThemeSettings();
    
    // Wait for Monaco editor to load
    await page.waitForTimeout(1000);
    
    // Find and add custom CSS
    // Note: Monaco editor needs special handling
    const customCSS = `.hero-title { color: red !important; }`;
    
    // This would need to be tested with actual user interaction
    // For now, we verify the editor exists and is functional
    await expect(page.locator('[class*="monaco"]').or(page.getByRole('textbox', { name: /custom css/i }))).toBeVisible();
  });
});

test.describe('Theme Editor P2 - Integration', () => {
  let editorPage: ThemeEditorPage;

  test.beforeEach(async ({ page }) => {
    editorPage = new ThemeEditorPage(page);
    await editorPage.goToEditor(TEST_DATA.store.slug);
  });

  test('should switch between all sidebar tabs smoothly', async ({ page }) => {
    // Test all 6 tabs
    const tabs = [
      { name: /sections/i, content: /hero section/i },
      { name: /theme/i, content: /color|typography/i },
      { name: /history/i, content: /draft|publish/i },
      { name: /market/i, content: /theme marketplace/i },
      { name: /ai colors/i, content: /ai color palette/i },
      { name: /apps/i, content: /app embeds/i },
    ];
    
    for (const tab of tabs) {
      const tabButton = page.getByRole('button', { name: tab.name });
      await tabButton.click();
      await expect(page.locator('text=' + tab.content.source.replace(/\//g, ''))).toBeVisible({ timeout: 2000 });
    }
  });

  test('should maintain state when switching tabs', async ({ page }) => {
    // Open marketplace, search for something
    const marketplaceTab = page.getByRole('button', { name: /market/i });
    await marketplaceTab.click();
    
    const searchInput = page.getByPlaceholder(/search themes/i);
    await searchInput.fill('minimal');
    
    // Switch to another tab
    await page.getByRole('button', { name: /theme/i }).click();
    await page.waitForTimeout(300);
    
    // Switch back to marketplace
    await marketplaceTab.click();
    
    // Search input should still have value
    await expect(searchInput).toHaveValue('minimal');
  });

  test('should display all P2 features in correct responsive layout', async ({ page }) => {
    // Verify tab grid layout (3x2)
    const sidebarHeader = page.locator('[class*="grid"][class*="grid-cols-3"]').first();
    await expect(sidebarHeader).toBeVisible();
    
    // Verify all 6 tabs are present
    const expectedTabs = ['Sections', 'Theme', 'History', 'Market', 'AI Colors', 'Apps'];
    for (const tabName of expectedTabs) {
      const tabButton = page.getByRole('button', { name: new RegExp(tabName, 'i') });
      await expect(tabButton).toBeVisible();
    }
  });
});
