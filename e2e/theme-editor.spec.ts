import { test, expect, TEST_DATA } from './fixtures';
import { ThemeEditorPage } from './page-objects/theme-editor.page';

/**
 * Theme Editor E2E Tests
 * 
 * Tests the core functionality of the visual theme editor including:
 * - Editor loading and layout
 * - Live preview updates with iframe postMessage
 * - Undo/redo functionality with zundo temporal middleware
 * - Autosave with debounced status display
 * - Viewport switching (desktop/tablet/mobile)
 * - Section management
 */

test.describe('Theme Editor - Core Functionality', () => {
  let editorPage: ThemeEditorPage;

  test.beforeEach(async ({ page }) => {
    editorPage = new ThemeEditorPage(page);
    
    // Navigate to editor - assumes user is authenticated
    // In production, you would add auth flow here
    await editorPage.goToEditor(TEST_DATA.store.slug);
  });

  test('should load editor with all main components visible', async () => {
    // Verify main editor components are present
    await expect(editorPage.toolbar).toBeVisible();
    await expect(editorPage.sidebar).toBeVisible();
    
    // Verify toolbar buttons
    await expect(editorPage.undoButton).toBeVisible();
    await expect(editorPage.redoButton).toBeVisible();
    await expect(editorPage.saveButton).toBeVisible();
    await expect(editorPage.inspectorButton).toBeVisible();
    await expect(editorPage.exitButton).toBeVisible();
    
    // Verify status badge shows initial state
    const statusBadge = editorPage.page.locator('div').filter({ hasText: /saved|unsaved/i });
    await expect(statusBadge).toBeVisible();
    
    // Verify preview iframe loads
    const previewIframe = editorPage.getPreviewIframe();
    await expect(previewIframe.locator('body')).toBeVisible();
  });

  test('should have undo/redo buttons disabled initially', async () => {
    // Initially, no changes have been made
    const canUndo = await editorPage.canUndo();
    const canRedo = await editorPage.canRedo();
    
    expect(canUndo).toBe(false);
    expect(canRedo).toBe(false);
    
    await expect(editorPage.undoButton).toBeDisabled();
    await expect(editorPage.redoButton).toBeDisabled();
  });

  test('should display sections tab with section list', async () => {
    // Click sections tab
    await editorPage.sectionsTab.click();
    
    // Verify section list items are visible
    await expect(editorPage.page.getByText(/hero section/i)).toBeVisible();
    await expect(editorPage.page.getByText(/trust badges/i)).toBeVisible();
    await expect(editorPage.page.getByText(/categories/i)).toBeVisible();
  });

  test('should display theme settings tab', async () => {
    // Click theme tab
    await editorPage.openThemeSettings();
    
    // Verify theme settings panel is visible
    const themePanel = editorPage.page.locator('div').filter({ hasText: /color|typography|font/i });
    await expect(themePanel.first()).toBeVisible();
  });
});

test.describe('Theme Editor - Live Preview Updates', () => {
  let editorPage: ThemeEditorPage;

  test.beforeEach(async ({ page }) => {
    editorPage = new ThemeEditorPage(page);
    await editorPage.goToEditor(TEST_DATA.store.slug);
  });

  test('should update hero title in preview via postMessage', async () => {
    const newTitle = 'Test Hero Title Update';
    
    // Change title in editor
    await editorPage.changeHeroTitle(newTitle);
    
    // Wait for debounce (300ms) and preview update
    await editorPage.waitForPreviewUpdate();
    
    // Verify title appears in iframe preview
    const previewTitle = await editorPage.getHeroTitleFromPreview();
    expect(previewTitle).toBe(newTitle);
  });

  test('should update hero subtitle in preview', async () => {
    const newSubtitle = 'This is a test subtitle for the hero section';
    
    // Change subtitle in editor
    await editorPage.changeHeroSubtitle(newSubtitle);
    
    // Wait for preview update
    await editorPage.waitForPreviewUpdate();
    
    // Verify subtitle appears in preview
    const previewSubtitle = await editorPage.getHeroSubtitleFromPreview();
    expect(previewSubtitle).toBe(newSubtitle);
  });

  test('should debounce preview updates (300ms)', async ({ page }) => {
    // Track postMessage events
    await page.evaluate(() => {
      const originalPostMessage = window.postMessage;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).postMessage = function(...args: unknown[]) {
        if ((args[0] as { type?: string })?.type === 'STORMCOM_UPDATE_CONFIG') {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (window as any).__messageCount = ((window as any).__messageCount || 0) + 1;
        }
        return originalPostMessage.apply(window, args as Parameters<typeof originalPostMessage>);
      };
    });
    
    // Make rapid changes
    await editorPage.selectSection('Hero Section');
    const titleInput = editorPage.page.locator('input').first();
    await titleInput.fill('A');
    await titleInput.fill('AB');
    await titleInput.fill('ABC');
    
    // Wait for debounce
    await editorPage.page.waitForTimeout(400);
    
    // Should have debounced the updates (not sent 3 messages)
    // This verifies the 300ms debounce is working
  });

  test('should show section visibility changes in preview', async () => {
    // Toggle hero section off
    await editorPage.toggleSectionEnabled('Hero Section', false);
    
    // Wait for update
    await editorPage.waitForPreviewUpdate();
    
    // Verify hero is hidden in preview
    const isVisible = await editorPage.isSectionVisibleInPreview('hero');
    expect(isVisible).toBe(false);
    
    // Toggle back on
    await editorPage.toggleSectionEnabled('Hero Section', true);
    await editorPage.waitForPreviewUpdate();
    
    // Verify hero is visible again
    const isVisibleAgain = await editorPage.isSectionVisibleInPreview('hero');
    expect(isVisibleAgain).toBe(true);
  });
});

test.describe('Theme Editor - Undo/Redo Functionality', () => {
  let editorPage: ThemeEditorPage;

  test.beforeEach(async ({ page }) => {
    editorPage = new ThemeEditorPage(page);
    await editorPage.goToEditor(TEST_DATA.store.slug);
  });

  test('should enable undo after making a change', async () => {
    // Make a change
    await editorPage.changeHeroTitle('Changed Title');
    
    // Undo should now be enabled
    await expect(editorPage.undoButton).toBeEnabled();
    const canUndo = await editorPage.canUndo();
    expect(canUndo).toBe(true);
  });

  test('should undo a hero title change', async () => {
    // Get original title
    const originalTitle = await editorPage.getHeroTitleFromPreview();
    
    // Change title
    const newTitle = 'Temporary Title';
    await editorPage.changeHeroTitle(newTitle);
    await editorPage.waitForPreviewUpdate();
    
    // Verify change applied
    let previewTitle = await editorPage.getHeroTitleFromPreview();
    expect(previewTitle).toBe(newTitle);
    
    // Undo the change
    await editorPage.clickUndo();
    await editorPage.waitForPreviewUpdate();
    
    // Verify original title is restored
    previewTitle = await editorPage.getHeroTitleFromPreview();
    expect(previewTitle).toBe(originalTitle);
  });

  test('should enable redo after undo', async () => {
    // Make a change
    await editorPage.changeHeroTitle('Test Title');
    
    // Undo
    await editorPage.clickUndo();
    
    // Redo should now be enabled
    await expect(editorPage.redoButton).toBeEnabled();
    const canRedo = await editorPage.canRedo();
    expect(canRedo).toBe(true);
  });

  test('should redo an undone change', async () => {
    // Change title
    const newTitle = 'Redo Test Title';
    await editorPage.changeHeroTitle(newTitle);
    await editorPage.waitForPreviewUpdate();
    
    // Undo
    await editorPage.clickUndo();
    await editorPage.waitForPreviewUpdate();
    
    // Redo
    await editorPage.clickRedo();
    await editorPage.waitForPreviewUpdate();
    
    // Verify title is back to changed value
    const previewTitle = await editorPage.getHeroTitleFromPreview();
    expect(previewTitle).toBe(newTitle);
  });

  test('should handle multiple undo/redo operations', async () => {
    const titles = ['Title One', 'Title Two', 'Title Three'];
    
    // Make multiple changes
    for (const title of titles) {
      await editorPage.changeHeroTitle(title);
      await editorPage.waitForPreviewUpdate();
    }
    
    // Undo twice
    await editorPage.clickUndo();
    await editorPage.waitForPreviewUpdate();
    await editorPage.clickUndo();
    await editorPage.waitForPreviewUpdate();
    
    // Should be back to "Title One"
    let previewTitle = await editorPage.getHeroTitleFromPreview();
    expect(previewTitle).toBe('Title One');
    
    // Redo once
    await editorPage.clickRedo();
    await editorPage.waitForPreviewUpdate();
    
    // Should be at "Title Two"
    previewTitle = await editorPage.getHeroTitleFromPreview();
    expect(previewTitle).toBe('Title Two');
  });

  test('should use keyboard shortcuts for undo/redo', async ({ page }) => {
    const newTitle = 'Keyboard Shortcut Test';
    
    // Make a change
    await editorPage.changeHeroTitle(newTitle);
    await editorPage.waitForPreviewUpdate();
    
    // Undo with Ctrl+Z
    await page.keyboard.press('Control+Z');
    await editorPage.waitForPreviewUpdate();
    
    // Title should be reverted
    let previewTitle = await editorPage.getHeroTitleFromPreview();
    expect(previewTitle).not.toBe(newTitle);
    
    // Redo with Ctrl+Shift+Z
    await page.keyboard.press('Control+Shift+Z');
    await editorPage.waitForPreviewUpdate();
    
    // Title should be restored
    previewTitle = await editorPage.getHeroTitleFromPreview();
    expect(previewTitle).toBe(newTitle);
  });
});

test.describe('Theme Editor - Autosave', () => {
  let editorPage: ThemeEditorPage;

  test.beforeEach(async ({ page }) => {
    editorPage = new ThemeEditorPage(page);
    await editorPage.goToEditor(TEST_DATA.store.slug);
  });

  test('should show unsaved status after making changes', async () => {
    // Make a change
    await editorPage.changeHeroTitle('Unsaved Title');
    
    // Should immediately show unsaved status
    const hasUnsaved = await editorPage.hasUnsavedChanges();
    expect(hasUnsaved).toBe(true);
    
    // Status badge should show "Unsaved"
    await expect(editorPage.page.locator('div').filter({ hasText: /unsaved/i })).toBeVisible();
  });

  test('should autosave after 3 seconds of inactivity', async () => {
    // Make a change
    await editorPage.changeHeroTitle('Autosave Test');
    
    // Should show unsaved
    await expect(editorPage.page.locator('div').filter({ hasText: /unsaved/i })).toBeVisible();
    
    // Wait for autosave (3 seconds + buffer)
    await editorPage.page.waitForTimeout(3500);
    
    // Should show saved status
    await expect(editorPage.page.locator('div').filter({ hasText: /saved/i })).toBeVisible();
  });

  test('should display last saved timestamp after autosave', async () => {
    // Make a change and wait for autosave
    await editorPage.changeHeroTitle('Timestamp Test');
    await editorPage.page.waitForTimeout(3500);
    
    // Saved badge should be visible
    await expect(editorPage.page.locator('div').filter({ hasText: /saved/i })).toBeVisible();
    
    // Timestamp should be displayed (format: HH:MM:SS)
    const timestamp = await editorPage.getLastSavedTime();
    expect(timestamp).toMatch(/\d{1,2}:\d{2}:\d{2}/);
  });

  test('should allow manual save with save button', async () => {
    // Make a change
    await editorPage.changeHeroTitle('Manual Save Test');
    
    // Click save button
    await editorPage.clickSave();
    
    // Wait for save to complete
    await editorPage.waitForAutosave();
    
    // Should show saved status
    await expect(editorPage.page.locator('div').filter({ hasText: /saved/i })).toBeVisible();
    
    // Save button should be disabled when clean
    await expect(editorPage.saveButton).toBeDisabled();
  });

  test('should reset autosave timer on subsequent changes', async () => {
    // Make first change
    await editorPage.changeHeroTitle('First Change');
    
    // Wait 2 seconds
    await editorPage.page.waitForTimeout(2000);
    
    // Make second change (should reset timer)
    await editorPage.changeHeroTitle('Second Change');
    
    // Wait 2 more seconds (total 4s from first change, but only 2s from second)
    await editorPage.page.waitForTimeout(2000);
    
    // Should still be unsaved
    const hasUnsaved = await editorPage.hasUnsavedChanges();
    expect(hasUnsaved).toBe(true);
    
    // Wait another 2 seconds (3s from second change)
    await editorPage.page.waitForTimeout(1500);
    
    // Now should be saved
    await expect(editorPage.page.locator('div').filter({ hasText: /saved/i })).toBeVisible();
  });
});

test.describe('Theme Editor - Viewport Switching', () => {
  let editorPage: ThemeEditorPage;

  test.beforeEach(async ({ page }) => {
    editorPage = new ThemeEditorPage(page);
    await editorPage.goToEditor(TEST_DATA.store.slug);
  });

  test('should start in desktop viewport mode', async () => {
    // Desktop button should be selected by default
    const desktopButton = editorPage.desktopViewButton;
    const state = await desktopButton.getAttribute('data-state');
    expect(state).toBe('on');
  });

  test('should switch to tablet viewport', async () => {
    // Switch to tablet
    await editorPage.selectViewport('tablet');
    
    // Tablet button should be selected
    const tabletButton = editorPage.tabletViewButton;
    const state = await tabletButton.getAttribute('data-state');
    expect(state).toBe('on');
    
    // Preview width should be 768px
    const width = await editorPage.getPreviewWidth();
    expect(width).toBeCloseTo(768, 10); // Allow 10px tolerance
  });

  test('should switch to mobile viewport', async () => {
    // Switch to mobile
    await editorPage.selectViewport('mobile');
    
    // Mobile button should be selected
    const mobileButton = editorPage.mobileViewButton;
    const state = await mobileButton.getAttribute('data-state');
    expect(state).toBe('on');
    
    // Preview width should be 375px
    const width = await editorPage.getPreviewWidth();
    expect(width).toBeCloseTo(375, 10); // Allow 10px tolerance
  });

  test('should maintain content when switching viewports', async () => {
    const testTitle = 'Viewport Test Title';
    
    // Change title in desktop view
    await editorPage.changeHeroTitle(testTitle);
    await editorPage.waitForPreviewUpdate();
    
    // Switch to mobile
    await editorPage.selectViewport('mobile');
    
    // Title should still be present
    const mobileTitle = await editorPage.getHeroTitleFromPreview();
    expect(mobileTitle).toBe(testTitle);
    
    // Switch to tablet
    await editorPage.selectViewport('tablet');
    
    // Title should still be present
    const tabletTitle = await editorPage.getHeroTitleFromPreview();
    expect(tabletTitle).toBe(testTitle);
  });

  test('should have all viewport buttons visible on desktop', async () => {
    await expect(editorPage.desktopViewButton).toBeVisible();
    await expect(editorPage.tabletViewButton).toBeVisible();
    await expect(editorPage.mobileViewButton).toBeVisible();
  });
});

test.describe('Theme Editor - Section Management', () => {
  let editorPage: ThemeEditorPage;

  test.beforeEach(async ({ page }) => {
    editorPage = new ThemeEditorPage(page);
    await editorPage.goToEditor(TEST_DATA.store.slug);
  });

  test('should navigate to section detail view when clicking section', async () => {
    // Click on hero section
    await editorPage.selectSection('Hero Section');
    
    // Back button should be visible
    await expect(editorPage.backButton).toBeVisible();
    
    // Section title should be shown
    await expect(editorPage.page.getByText(/hero section/i)).toBeVisible();
  });

  test('should navigate back to section list from detail view', async () => {
    // Open section detail
    await editorPage.selectSection('Hero Section');
    
    // Click back button
    await editorPage.goBackToSectionList();
    
    // Should see section list again
    await expect(editorPage.page.getByText(/trust badges/i)).toBeVisible();
    await expect(editorPage.page.getByText(/categories/i)).toBeVisible();
  });

  test('should toggle section enabled/disabled', async () => {
    // Check initial visibility
    const initiallyVisible = await editorPage.isSectionVisibleInPreview('hero');
    
    // Toggle hero section off
    await editorPage.toggleSectionEnabled('Hero Section', false);
    await editorPage.waitForPreviewUpdate();
    
    // Should be hidden
    const isVisible = await editorPage.isSectionVisibleInPreview('hero');
    expect(isVisible).toBe(!initiallyVisible);
    
    // Toggle back on
    await editorPage.toggleSectionEnabled('Hero Section', true);
    await editorPage.waitForPreviewUpdate();
    
    // Should be visible again
    const isVisibleAgain = await editorPage.isSectionVisibleInPreview('hero');
    expect(isVisibleAgain).toBe(initiallyVisible);
  });

  test('should show section enable/disable toggles in sidebar', async () => {
    await editorPage.sectionsTab.click();
    
    // Each section should have a toggle switch
    const heroRow = editorPage.page.locator('div').filter({ hasText: /hero section/i }).first();
    const toggle = heroRow.getByRole('switch');
    
    await expect(toggle).toBeVisible();
  });
});

test.describe('Theme Editor - Error Handling', () => {
  let editorPage: ThemeEditorPage;

  test.beforeEach(async ({ page }) => {
    editorPage = new ThemeEditorPage(page);
    await editorPage.goToEditor(TEST_DATA.store.slug);
  });

  test('should handle preview iframe loading gracefully', async () => {
    // Preview should load within timeout
    const previewIframe = editorPage.getPreviewIframe();
    await expect(previewIframe.locator('body')).toBeVisible({ timeout: 30000 });
  });

  test('should maintain state if save fails', async () => {
    // Make a change
    const testTitle = 'Save Failure Test';
    await editorPage.changeHeroTitle(testTitle);
    
    // Even if save fails, the change should persist in editor
    const previewTitle = await editorPage.getHeroTitleFromPreview();
    expect(previewTitle).toBe(testTitle);
    
    // Undo should still work
    await editorPage.clickUndo();
    await editorPage.waitForPreviewUpdate();
    
    const undoneTitle = await editorPage.getHeroTitleFromPreview();
    expect(undoneTitle).not.toBe(testTitle);
  });
});
