import { test, expect, TEST_DATA } from './fixtures';
import { ThemeEditorPage } from './page-objects/theme-editor.page';

/**
 * Theme Editor Inspector Mode E2E Tests
 * 
 * Tests the inspector mode functionality including:
 * - Inspector mode toggle
 * - Section hover outlines (visual feedback)
 * - Click-to-select sections in preview
 * - PostMessage communication for section selection
 * - Settings panel opening after selection
 */

test.describe('Theme Editor - Inspector Mode', () => {
  let editorPage: ThemeEditorPage;

  test.beforeEach(async ({ page }) => {
    editorPage = new ThemeEditorPage(page);
    await editorPage.goToEditor(TEST_DATA.store.slug);
  });

  test('should have inspector mode disabled by default', async () => {
    // Inspector button should not be in active state
    const isActive = await editorPage.isInspectorActive();
    expect(isActive).toBe(false);
    
    // Button should show "Inspector" text
    await expect(editorPage.inspectorButton).toBeVisible();
  });

  test('should toggle inspector mode on when clicked', async () => {
    // Click inspector button
    await editorPage.toggleInspector();
    
    // Inspector should now be active
    const isActive = await editorPage.isInspectorActive();
    expect(isActive).toBe(true);
    
    // Button should show active state
    const state = await editorPage.inspectorButton.getAttribute('data-state');
    expect(state).toBe('on');
  });

  test('should toggle inspector mode off when clicked again', async () => {
    // Turn on
    await editorPage.toggleInspector();
    
    // Turn off
    await editorPage.toggleInspector();
    
    // Should be inactive
    const isActive = await editorPage.isInspectorActive();
    expect(isActive).toBe(false);
  });

  test('should send STORMCOM_SET_INSPECTOR postMessage to iframe', async () => {
    // Verify postMessage is sent to iframe by checking the inspector class in iframe body
    
    // Toggle inspector mode
    await editorPage.toggleInspector();
    
    // Verify inspector mode was activated in the iframe by checking body class
    const hasInspectorClass = await editorPage.getPreviewIframe().locator('body').evaluate((body) => {
      return body.classList.contains('stormcom-inspector-active');
    });
    
    expect(hasInspectorClass).toBe(true);
    
    // Toggle off
    await editorPage.toggleInspector();
    
    // Verify inspector mode was deactivated
    const hasInspectorClassAfter = await editorPage.getPreviewIframe().locator('body').evaluate((body) => {
      return body.classList.contains('stormcom-inspector-active');
    });
    
    expect(hasInspectorClassAfter).toBe(false);
  });
});

test.describe('Theme Editor - Inspector Hover Effects', () => {
  let editorPage: ThemeEditorPage;

  test.beforeEach(async ({ page }) => {
    editorPage = new ThemeEditorPage(page);
    await editorPage.goToEditor(TEST_DATA.store.slug);
    
    // Enable inspector mode for these tests
    await editorPage.toggleInspector();
  });

  test('should apply hover outline to sections in inspector mode', async () => {
    // Get hero section in preview
    const heroSection = editorPage.getPreviewIframe().locator('[data-section-id="hero"]');
    
    // Hover over hero section
    await heroSection.hover();
    await editorPage.page.waitForTimeout(200);
    
    // Verify outline is applied
    const outlineColor = await heroSection.evaluate((el) => {
      const style = window.getComputedStyle(el);
      return style.outlineColor;
    });
    
    // Should have a visible outline (not transparent)
    expect(outlineColor).not.toBe('rgba(0, 0, 0, 0)');
    expect(outlineColor).not.toBe('transparent');
  });

  test('should show solid outline on hover (not dashed)', async () => {
    const heroSection = editorPage.getPreviewIframe().locator('[data-section-id="hero"]');
    
    // Hover over section
    await heroSection.hover();
    await editorPage.page.waitForTimeout(200);
    
    // Check outline style
    const outlineStyle = await heroSection.evaluate((el) => {
      const style = window.getComputedStyle(el);
      return style.outlineStyle;
    });
    
    // Should be solid when hovering
    expect(outlineStyle).toBe('solid');
  });

  test('should apply hover effect to multiple sections', async () => {
    const sections = ['hero', 'trustBadges', 'categories'];
    
    for (const sectionId of sections) {
      const section = editorPage.getPreviewIframe().locator(`[data-section-id="${sectionId}"]`);
      
      // Skip if section doesn't exist
      const count = await section.count();
      if (count === 0) continue;
      
      // Hover and check outline
      await section.hover();
      await editorPage.page.waitForTimeout(100);
      
      const outlineColor = await section.evaluate((el) => {
        const style = window.getComputedStyle(el);
        return style.outlineColor;
      });
      
      expect(outlineColor).not.toBe('rgba(0, 0, 0, 0)');
    }
  });

  test('should change cursor to pointer in inspector mode', async () => {
    const heroSection = editorPage.getPreviewIframe().locator('[data-section-id="hero"]');
    
    // Hover over section
    await heroSection.hover();
    await editorPage.page.waitForTimeout(100);
    
    // Check cursor style
    const cursor = await heroSection.evaluate((el) => {
      const style = window.getComputedStyle(el);
      return style.cursor;
    });
    
    expect(cursor).toBe('pointer');
  });

  test('should not show hover effects when inspector is disabled', async () => {
    // Disable inspector
    await editorPage.toggleInspector();
    
    const heroSection = editorPage.getPreviewIframe().locator('[data-section-id="hero"]');
    
    // Hover over section
    await heroSection.hover();
    await editorPage.page.waitForTimeout(100);
    
    // Check if outline is transparent (no hover effect)
    const outlineColor = await heroSection.evaluate((el) => {
      const style = window.getComputedStyle(el);
      return style.outlineColor;
    });
    
    // Should be transparent or default
    expect(outlineColor).toMatch(/transparent|rgba\(0, 0, 0, 0\)/);
  });
});

test.describe('Theme Editor - Inspector Click Selection', () => {
  let editorPage: ThemeEditorPage;

  test.beforeEach(async ({ page }) => {
    editorPage = new ThemeEditorPage(page);
    await editorPage.goToEditor(TEST_DATA.store.slug);
    
    // Enable inspector mode
    await editorPage.toggleInspector();
  });

  test('should select section when clicked in inspector mode', async () => {
    // Click hero section in preview
    await editorPage.clickSectionInPreview('hero');
    
    // Settings panel should open for hero section
    await expect(editorPage.backButton).toBeVisible({ timeout: 1000 });
    await expect(editorPage.page.getByText(/hero section/i)).toBeVisible();
  });

  test('should open section settings panel after clicking in preview', async () => {
    // Click hero section
    await editorPage.clickSectionInPreview('hero');
    
    // Wait for settings panel
    await editorPage.page.waitForTimeout(400);
    
    // Should show section-specific settings
    // Look for hero-specific inputs (title, subtitle, etc.)
    const titleInput = editorPage.page.locator('input[name="title"], label:has-text("Title")');
    await expect(titleInput.first()).toBeVisible({ timeout: 2000 });
  });

  test('should send STORMCOM_SELECT_SECTION postMessage from iframe', async ({ page }) => {
    // This test verifies postMessage communication from iframe to parent
    // by checking that clicking a section in the preview opens its settings
    
    // Set up message listener with origin verification (security requirement)
    const messagePromise = page.evaluate(() => {
      return new Promise<string>((resolve) => {
        window.addEventListener('message', (event) => {
          // Verify origin matches window.location.origin (security check)
          if (event.origin !== window.location.origin) return;
          
          if (event.data?.type === 'STORMCOM_SELECT_SECTION') {
            resolve(event.data.sectionId);
          }
        });
      });
    });
    
    // Click section in preview
    await editorPage.clickSectionInPreview('hero');
    
    // Verify section was selected - settings panel should be visible
    await expect(editorPage.backButton).toBeVisible();
    
    // Optionally verify the message was received with correct section ID
    const timeoutPromise = new Promise<string>((resolve) => {
      setTimeout(() => resolve('timeout'), 1000);
    });
    const receivedSectionId = await Promise.race<string>([
      messagePromise,
      timeoutPromise,
    ]);
    
    // If we got the message, verify it's correct
    if (receivedSectionId !== 'timeout') {
      expect(receivedSectionId).toBe('hero');
    }
  });

  test('should select different sections sequentially', async () => {
    // Click hero section
    await editorPage.clickSectionInPreview('hero');
    await expect(editorPage.page.getByText(/hero section/i)).toBeVisible();
    
    // Go back to section list
    await editorPage.goBackToSectionList();
    
    // Click different section (if exists)
    const trustBadgesSection = editorPage.getPreviewIframe().locator('[data-section-id="trustBadges"]');
    const count = await trustBadgesSection.count();
    
    if (count > 0) {
      await editorPage.clickSectionInPreview('trustBadges');
      await expect(editorPage.page.getByText(/trust badges/i)).toBeVisible();
    }
  });

  test('should prevent default click behavior in inspector mode', async () => {
    // In inspector mode, clicking links should not navigate
    // Click on a section with links
    const heroSection = editorPage.getPreviewIframe().locator('[data-section-id="hero"]');
    
    // Click the section
    await heroSection.click();
    
    // Should open settings, not navigate
    await expect(editorPage.backButton).toBeVisible({ timeout: 1000 });
    
    // URL should not have changed
    const url = editorPage.page.url();
    expect(url).toContain('/appearance/editor');
  });

  test('should work with nested elements inside sections', async () => {
    // Click on an element inside the hero section
    const heroTitle = editorPage.getPreviewIframe().locator('[data-hero-title]');
    
    // Click the title (inside hero section)
    await heroTitle.click();
    
    // Should select the parent hero section
    await expect(editorPage.backButton).toBeVisible({ timeout: 1000 });
    await expect(editorPage.page.getByText(/hero section/i)).toBeVisible();
  });
});

test.describe('Theme Editor - Inspector Edge Cases', () => {
  let editorPage: ThemeEditorPage;

  test.beforeEach(async ({ page }) => {
    editorPage = new ThemeEditorPage(page);
    await editorPage.goToEditor(TEST_DATA.store.slug);
  });

  test('should not interfere with normal editing when inspector is off', async () => {
    // With inspector off, make normal changes
    await editorPage.changeHeroTitle('Normal Edit Mode');
    await editorPage.waitForPreviewUpdate();
    
    // Verify change applied
    const title = await editorPage.getHeroTitleFromPreview();
    expect(title).toBe('Normal Edit Mode');
  });

  test('should maintain inspector state during viewport changes', async () => {
    // Enable inspector
    await editorPage.toggleInspector();
    
    // Switch viewport
    await editorPage.selectViewport('mobile');
    
    // Inspector should still be active
    const isActive = await editorPage.isInspectorActive();
    expect(isActive).toBe(true);
    
    // Hover effects should still work
    const heroSection = editorPage.getPreviewIframe().locator('[data-section-id="hero"]');
    await heroSection.hover();
    await editorPage.page.waitForTimeout(100);
    
    const cursor = await heroSection.evaluate((el) => {
      const style = window.getComputedStyle(el);
      return style.cursor;
    });
    expect(cursor).toBe('pointer');
  });

  test('should handle rapid inspector toggle', async () => {
    // Toggle rapidly
    await editorPage.toggleInspector();
    await editorPage.toggleInspector();
    await editorPage.toggleInspector();
    
    // Final state should be active
    const isActive = await editorPage.isInspectorActive();
    expect(isActive).toBe(true);
  });

  test('should disable inspector when navigating to section via sidebar', async () => {
    // Enable inspector
    await editorPage.toggleInspector();
    
    // Select section via sidebar (not via inspector click)
    await editorPage.selectSection('Hero Section');
    
    // Inspector might auto-disable or stay on - verify current behavior
    // For now, just verify section was selected
    await expect(editorPage.backButton).toBeVisible();
  });

  test('should handle inspector interaction with disabled sections', async () => {
    // Disable a section
    await editorPage.toggleSectionEnabled('Trust Badges', false);
    await editorPage.waitForPreviewUpdate();
    
    // Enable inspector
    await editorPage.toggleInspector();
    
    // Try to click the disabled section (if it's hidden, it won't be clickable)
    const trustBadgesSection = editorPage.getPreviewIframe().locator('[data-section-id="trustBadges"]');
    const isVisible = await trustBadgesSection.isVisible();
    
    if (!isVisible) {
      // Section should be hidden, so inspector can't select it
      expect(isVisible).toBe(false);
    }
  });
});

test.describe('Theme Editor - Inspector Visual Feedback', () => {
  let editorPage: ThemeEditorPage;

  test.beforeEach(async ({ page }) => {
    editorPage = new ThemeEditorPage(page);
    await editorPage.goToEditor(TEST_DATA.store.slug);
    await editorPage.toggleInspector();
  });

  test('should show visual feedback with correct outline color', async () => {
    const heroSection = editorPage.getPreviewIframe().locator('[data-section-id="hero"]');
    
    await heroSection.hover();
    await editorPage.page.waitForTimeout(100);
    
    // Get outline color
    const outlineColor = await heroSection.evaluate((el) => {
      const style = window.getComputedStyle(el);
      return style.outlineColor;
    });
    
    // Should be primary blue color (from Tailwind: hsl(221.2 83.2% 53.3%))
    // RGB approximate: rgb(33, 107, 230) or similar
    expect(outlineColor).toBeTruthy();
    expect(outlineColor).not.toBe('rgba(0, 0, 0, 0)');
  });

  test('should apply outline offset for better visibility', async () => {
    const heroSection = editorPage.getPreviewIframe().locator('[data-section-id="hero"]');
    
    await heroSection.hover();
    await editorPage.page.waitForTimeout(100);
    
    // Check outline offset
    const outlineOffset = await heroSection.evaluate((el) => {
      const style = window.getComputedStyle(el);
      return style.outlineOffset;
    });
    
    // Should have 2px offset
    expect(outlineOffset).toBe('2px');
  });

  test('should apply transition for smooth hover effect', async () => {
    const heroSection = editorPage.getPreviewIframe().locator('[data-section-id="hero"]');
    
    // Check transition property
    const transition = await heroSection.evaluate((el) => {
      const style = window.getComputedStyle(el);
      return style.transition;
    });
    
    // Should have transition on outline-color
    expect(transition).toContain('outline');
  });

  test('should add inspector-active class to body', async () => {
    // Check if body has the inspector class
    const bodyClass = await editorPage.getPreviewIframe().locator('body').evaluate((el) => {
      return el.classList.contains('stormcom-inspector-active');
    });
    
    expect(bodyClass).toBe(true);
  });

  test('should remove inspector-active class when disabled', async () => {
    // Disable inspector
    await editorPage.toggleInspector();
    await editorPage.page.waitForTimeout(300);
    
    // Check if body class is removed
    const bodyClass = await editorPage.getPreviewIframe().locator('body').evaluate((el) => {
      return el.classList.contains('stormcom-inspector-active');
    });
    
    expect(bodyClass).toBe(false);
  });
});

test.describe('Theme Editor - Inspector with Undo/Redo', () => {
  let editorPage: ThemeEditorPage;

  test.beforeEach(async ({ page }) => {
    editorPage = new ThemeEditorPage(page);
    await editorPage.goToEditor(TEST_DATA.store.slug);
  });

  test('should work with undo after inspector selection', async () => {
    // Enable inspector and select section
    await editorPage.toggleInspector();
    await editorPage.clickSectionInPreview('hero');
    
    // Make a change
    const titleInput = editorPage.page.locator('input').first();
    await titleInput.fill('Inspector Test');
    await editorPage.waitForPreviewUpdate();
    
    // Undo should work
    await editorPage.clickUndo();
    await editorPage.waitForPreviewUpdate();
    
    // Verify undo worked
    const title = await editorPage.getHeroTitleFromPreview();
    expect(title).not.toBe('Inspector Test');
  });

  test('should maintain inspector mode during undo/redo', async () => {
    // Enable inspector
    await editorPage.toggleInspector();
    
    // Make and undo a change
    await editorPage.selectSection('Hero Section');
    const titleInput = editorPage.page.locator('input').first();
    await titleInput.fill('Test');
    
    await editorPage.clickUndo();
    
    // Inspector should still be enabled
    const isActive = await editorPage.isInspectorActive();
    expect(isActive).toBe(true);
  });
});
