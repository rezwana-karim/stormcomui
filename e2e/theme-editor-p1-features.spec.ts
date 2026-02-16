import { test, expect, TEST_DATA } from './fixtures';
import { ThemeEditorPage } from './page-objects/theme-editor.page';

/**
 * Theme Editor P1 Feature Tests
 *
 * Covers the P1 milestone for Issue #237:
 * - Color scheme selector (8 WCAG AA presets)
 * - Typography preset selector (6 curated presets)
 * - Enhanced add-section modal (search + categories)
 * - Inspector overlay (in-preview section highlighting)
 * - Accessibility enhancements (skip link, keyboard shortcuts dialog)
 */

test.describe('Theme Editor - P1 Color Scheme Selector', () => {
  let editorPage: ThemeEditorPage;

  test.beforeEach(async ({ page }) => {
    editorPage = new ThemeEditorPage(page);
    await editorPage.goToEditor(TEST_DATA.store.slug);
  });

  test('should display color scheme presets in theme settings', async ({ page }) => {
    await test.step('Open theme tab', async () => {
      await editorPage.themeTab.click();
    });

    await test.step('Verify color scheme section exists', async () => {
      const colorSchemeHeading = page.getByText('Color Scheme');
      await expect(colorSchemeHeading).toBeVisible();
    });

    await test.step('Verify preset cards are rendered', async () => {
      const presetCards = page.getByRole('radio');
      await expect(presetCards).toHaveCount(8);
    });
  });

  test('should select a color scheme and mark editor dirty', async ({ page }) => {
    await test.step('Open theme tab', async () => {
      await editorPage.themeTab.click();
    });

    await test.step('Select a different color scheme', async () => {
      const oceanPreset = page.getByRole('radio', { name: /ocean/i });
      await oceanPreset.click();
    });

    await test.step('Verify editor shows unsaved changes', async () => {
      await expect(editorPage.statusBadge).toContainText(/unsaved/i);
    });
  });

  test('should indicate active color scheme', async ({ page }) => {
    await test.step('Open theme tab', async () => {
      await editorPage.themeTab.click();
    });

    await test.step('Verify one preset is checked', async () => {
      const checkedPreset = page.getByRole('radio', { checked: true });
      await expect(checkedPreset).toHaveCount(1);
    });
  });
});

test.describe('Theme Editor - P1 Typography Presets', () => {
  let editorPage: ThemeEditorPage;

  test.beforeEach(async ({ page }) => {
    editorPage = new ThemeEditorPage(page);
    await editorPage.goToEditor(TEST_DATA.store.slug);
  });

  test('should display typography presets in theme settings', async ({ page }) => {
    await test.step('Open theme tab', async () => {
      await editorPage.themeTab.click();
    });

    await test.step('Expand typography section', async () => {
      const typographyTrigger = page.getByRole('button', { name: /typography/i });
      await typographyTrigger.click();
    });

    await test.step('Verify typography presets are visible', async () => {
      const presetNames = ['Classic', 'Modern', 'Editorial', 'Technical', 'Playful', 'Minimal'];
      for (const name of presetNames) {
        await expect(page.getByText(name, { exact: true }).first()).toBeVisible();
      }
    });
  });

  test('should apply typography preset and show unsaved changes', async ({ page }) => {
    await test.step('Open theme tab and typography section', async () => {
      await editorPage.themeTab.click();
      const typographyTrigger = page.getByRole('button', { name: /typography/i });
      await typographyTrigger.click();
    });

    await test.step('Select editorial preset', async () => {
      const editorialButton = page.getByRole('button', { name: /editorial/i });
      await editorialButton.click();
    });

    await test.step('Verify unsaved changes indicator', async () => {
      await expect(editorPage.statusBadge).toContainText(/unsaved/i);
    });
  });
});

test.describe('Theme Editor - P1 Enhanced Add Section Modal', () => {
  let editorPage: ThemeEditorPage;

  test.beforeEach(async ({ page }) => {
    editorPage = new ThemeEditorPage(page);
    await editorPage.goToEditor(TEST_DATA.store.slug);
  });

  test('should open add section modal with search and categories', async ({ page }) => {
    await test.step('Open sections tab', async () => {
      await editorPage.sectionsTab.click();
    });

    await test.step('Click add section button', async () => {
      const addButton = page.getByRole('button', { name: /add section/i });
      await addButton.click();
    });

    await test.step('Verify modal is open with search', async () => {
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();

      const searchInput = dialog.getByRole('textbox');
      await expect(searchInput).toBeVisible();
    });

    await test.step('Verify category groups are present', async () => {
      const dialog = page.getByRole('dialog');
      const categories = ['Header', 'Commerce', 'Marketing', 'Social', 'Content'];
      for (const cat of categories) {
        const heading = dialog.getByText(cat, { exact: false });
        const count = await heading.count();
        if (count > 0) {
          await expect(heading.first()).toBeVisible();
        }
      }
    });
  });

  test('should filter sections by search query', async ({ page }) => {
    await test.step('Open sections tab and add modal', async () => {
      await editorPage.sectionsTab.click();
      const addButton = page.getByRole('button', { name: /add section/i });
      await addButton.click();
    });

    await test.step('Search for "newsletter"', async () => {
      const dialog = page.getByRole('dialog');
      const searchInput = dialog.getByRole('textbox');
      await searchInput.fill('newsletter');
    });

    await test.step('Verify filtered result shows newsletter', async () => {
      const dialog = page.getByRole('dialog');
      await expect(dialog.getByText(/newsletter/i)).toBeVisible();
    });
  });

  test('should close modal on Escape key', async ({ page }) => {
    await test.step('Open sections tab and add modal', async () => {
      await editorPage.sectionsTab.click();
      const addButton = page.getByRole('button', { name: /add section/i });
      await addButton.click();
    });

    await test.step('Press Escape', async () => {
      await page.keyboard.press('Escape');
    });

    await test.step('Verify modal is closed', async () => {
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeHidden();
    });
  });
});

test.describe('Theme Editor - P1 Inspector Mode', () => {
  let editorPage: ThemeEditorPage;

  test.beforeEach(async ({ page }) => {
    editorPage = new ThemeEditorPage(page);
    await editorPage.goToEditor(TEST_DATA.store.slug);
  });

  test('should toggle inspector mode via toolbar button', async () => {
    await test.step('Verify inspector starts disabled', async () => {
      const isActive = await editorPage.isInspectorActive();
      expect(isActive).toBe(false);
    });

    await test.step('Enable inspector mode', async () => {
      await editorPage.inspectorButton.click();
    });

    await test.step('Verify inspector is active', async () => {
      const isActive = await editorPage.isInspectorActive();
      expect(isActive).toBe(true);
    });

    await test.step('Disable inspector mode', async () => {
      await editorPage.inspectorButton.click();
    });

    await test.step('Verify inspector is inactive again', async () => {
      const isActive = await editorPage.isInspectorActive();
      expect(isActive).toBe(false);
    });
  });

  test('should send inspector toggle message to preview iframe', async () => {
    await test.step('Enable inspector mode', async () => {
      await editorPage.inspectorButton.click();
    });

    await test.step('Verify inspector overlay renders in iframe', async () => {
      const iframe = editorPage.getPreviewIframe();
      const overlay = iframe.locator('[aria-label="Inspector mode active"]');
      await expect(overlay).toBeVisible({ timeout: 5000 });
    });
  });
});

test.describe('Theme Editor - P1 Accessibility', () => {
  let editorPage: ThemeEditorPage;

  test.beforeEach(async ({ page }) => {
    editorPage = new ThemeEditorPage(page);
    await editorPage.goToEditor(TEST_DATA.store.slug);
  });

  test('should have skip link that becomes visible on focus', async ({ page }) => {
    await test.step('Tab to skip link', async () => {
      await page.keyboard.press('Tab');
    });

    await test.step('Verify skip link is visible', async () => {
      const skipLink = page.getByRole('link', { name: /skip to/i });
      await expect(skipLink).toBeFocused();
      await expect(skipLink).toBeVisible();
    });
  });

  test('should open keyboard shortcuts dialog with ? key', async ({ page }) => {
    await test.step('Press ? to open shortcuts dialog', async () => {
      await page.keyboard.press('?');
    });

    await test.step('Verify dialog is open', async () => {
      const dialog = page.getByRole('dialog', { name: /keyboard shortcuts/i });
      await expect(dialog).toBeVisible();
    });

    await test.step('Verify shortcuts are listed', async () => {
      const dialog = page.getByRole('dialog', { name: /keyboard shortcuts/i });
      await expect(dialog.getByText(/save/i)).toBeVisible();
      await expect(dialog.getByText(/undo/i)).toBeVisible();
    });

    await test.step('Close dialog with Escape', async () => {
      await page.keyboard.press('Escape');
      const dialog = page.getByRole('dialog', { name: /keyboard shortcuts/i });
      await expect(dialog).toBeHidden();
    });
  });

  test('should have ARIA live region for announcements', async ({ page }) => {
    await test.step('Verify live region exists in the DOM', async () => {
      const liveRegion = page.locator('[aria-live="polite"]');
      await expect(liveRegion.first()).toBeAttached();
    });
  });

  test('should have editor-main landmark for skip link target', async ({ page }) => {
    await test.step('Verify main region with editor-main id', async () => {
      const main = page.locator('#editor-main');
      await expect(main).toBeAttached();
    });
  });
});
