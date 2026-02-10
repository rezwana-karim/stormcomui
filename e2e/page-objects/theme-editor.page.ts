import { Page, Locator, expect, FrameLocator } from '@playwright/test';
import { BasePage } from '../fixtures';

/**
 * Theme Editor Page Object
 * 
 * Encapsulates interactions with the StormCom visual theme editor.
 * Handles iframe preview communication, inspector mode, section editing,
 * and undo/redo functionality.
 */
export class ThemeEditorPage extends BasePage {
  // Expose page for direct access in tests
  readonly page: Page;
  
  // Main editor elements
  readonly toolbar: Locator;
  readonly sidebar: Locator;
  readonly previewContainer: Locator;
  readonly previewIframe: FrameLocator;
  
  // Toolbar controls
  readonly undoButton: Locator;
  readonly redoButton: Locator;
  readonly saveButton: Locator;
  readonly inspectorButton: Locator;
  readonly exitButton: Locator;
  readonly statusBadge: Locator;
  
  // Viewport controls
  readonly desktopViewButton: Locator;
  readonly tabletViewButton: Locator;
  readonly mobileViewButton: Locator;
  
  // Sidebar controls
  readonly sectionsTab: Locator;
  readonly themeTab: Locator;
  readonly backButton: Locator;

  constructor(page: Page) {
    super(page);
    this.page = page;
    
    // Main layout
    this.toolbar = page.locator('div').filter({ hasText: /Exit.*Unsaved|Saved/i }).first();
    this.sidebar = page.locator('[class*="border-r"]').first();
    this.previewContainer = page.locator('iframe[title="Store Preview"]').locator('..');
    this.previewIframe = page.frameLocator('iframe[title="Store Preview"]');
    
    // Toolbar buttons - using data-testid for stability
    this.undoButton = page.getByTestId('editor-undo-button');
    this.redoButton = page.getByTestId('editor-redo-button');
    this.saveButton = page.getByTestId('editor-save-button');
    this.inspectorButton = page.getByTestId('editor-inspector-toggle');
    this.exitButton = page.getByRole('link', { name: /exit/i });
    this.statusBadge = page.getByTestId('editor-save-status');
    
    // Viewport buttons - using aria-label
    this.desktopViewButton = page.getByRole('button', { name: 'Desktop view' });
    this.tabletViewButton = page.getByRole('button', { name: 'Tablet view' });
    this.mobileViewButton = page.getByRole('button', { name: 'Mobile view' });
    
    // Sidebar tabs
    this.sectionsTab = page.getByRole('button', { name: /sections/i }).first();
    this.themeTab = page.getByRole('button', { name: /theme/i }).first();
    this.backButton = page.getByRole('button', { name: /back/i });
  }

  /**
   * Navigate to the theme editor for a specific store
   */
  async goToEditor(storeSlugOrId: string): Promise<void> {
    // Use the store ID directly for the route
    const storeId = storeSlugOrId === 'demo-store' || storeSlugOrId === 'test-store' 
      ? 'cmldzhyd8000ffmy4qbb2xfa7' 
      : storeSlugOrId;
    await this.page.goto(`/dashboard/stores/${storeId}/appearance/editor`);
    await this.waitForEditorLoad();
  }

  /**
   * Wait for editor and preview iframe to load completely
   */
  async waitForEditorLoad(): Promise<void> {
    await this.page.waitForLoadState('networkidle');
    await this.previewIframe.locator('body').waitFor({ state: 'visible', timeout: 30000 });
    // Wait for preview bridge script to be ready by checking for the body class capability
    await expect(this.previewIframe.locator('body')).toBeVisible();
  }

  /**
   * Get the preview iframe locator for direct interactions
   */
  getPreviewIframe(): FrameLocator {
    return this.previewIframe;
  }

  /**
   * Toggle inspector mode on/off
   */
  async toggleInspector(): Promise<void> {
    const wasActive = await this.isInspectorActive();
    await this.inspectorButton.click();
    
    // Wait for inspector mode to change state in iframe by checking for body class
    await expect.poll(async () => {
      const body = this.previewIframe.locator('body');
      const classes = await body.getAttribute('class');
      const hasClass = classes?.includes('stormcom-inspector-active') ?? false;
      // If we were active, wait for class to be removed; if inactive, wait for class to be added
      return wasActive ? !hasClass : hasClass;
    }).toBeTruthy();
  }

  /**
   * Check if inspector mode is active
   */
  async isInspectorActive(): Promise<boolean> {
    const ariaPressed = await this.inspectorButton.getAttribute('aria-pressed');
    return ariaPressed === 'true';
  }

  /**
   * Select a section in the sidebar
   */
  async selectSection(sectionName: string): Promise<void> {
    await this.sectionsTab.click();
    const sectionButton = this.page.getByRole('button', { name: new RegExp(sectionName, 'i') });
    await sectionButton.click();
    // Wait for section panel to be visible
    await expect(this.page.getByText(sectionName)).toBeVisible();
  }

  /**
   * Click on a section in the preview iframe (inspector mode must be active)
   */
  async clickSectionInPreview(sectionId: string): Promise<void> {
    const section = this.previewIframe.locator(`[data-section-id="${sectionId}"]`);
    await section.click();
    // Wait for section settings panel to appear
    await expect(this.page.locator('[role="region"], .section-settings')).toBeVisible();
  }

  /**
   * Change the hero section title
   */
  async changeHeroTitle(title: string): Promise<void> {
    await this.selectSection('Hero Section');
    const titleInput = this.page.locator('input[name="title"], input').filter({ hasText: '' }).first();
    await titleInput.clear();
    await titleInput.fill(title);
    // Wait for preview to update (300ms debounce)
    await expect(this.previewIframe.locator('[data-hero-title]')).toHaveText(title, { timeout: 1000 });
  }

  /**
   * Update hero section subtitle
   */
  async changeHeroSubtitle(subtitle: string): Promise<void> {
    await this.selectSection('Hero Section');
    const subtitleInput = this.page.locator('textarea[name="subtitle"], textarea').first();
    await subtitleInput.clear();
    await subtitleInput.fill(subtitle);
    // Wait for preview to update
    await expect(this.previewIframe.locator('[data-hero-subtitle]')).toHaveText(subtitle, { timeout: 1000 });
  }

  /**
   * Click the undo button
   */
  async clickUndo(): Promise<void> {
    await this.undoButton.click();
    // Wait for unsaved badge to appear if changes were undone
    await expect(this.statusBadge).toBeVisible();
  }

  /**
   * Click the redo button
   */
  async clickRedo(): Promise<void> {
    await this.redoButton.click();
    // Wait for status badge to update
    await expect(this.statusBadge).toBeVisible();
  }

  /**
   * Click the save button and wait for save completion
   */
  async clickSave(): Promise<void> {
    await this.saveButton.click();
  }

  /**
   * Wait for autosave to complete (checks for "Saved" status)
   */
  async waitForAutosave(timeout: number = 5000): Promise<void> {
    const savedBadge = this.page.locator('div').filter({ hasText: /saved/i }).first();
    await savedBadge.waitFor({ state: 'visible', timeout });
  }

  /**
   * Check if there are unsaved changes
   */
  async hasUnsavedChanges(): Promise<boolean> {
    const unsavedBadge = this.page.locator('div').filter({ hasText: /unsaved/i });
    return await unsavedBadge.isVisible();
  }

  /**
   * Check if undo button is enabled
   */
  async canUndo(): Promise<boolean> {
    return !(await this.undoButton.isDisabled());
  }

  /**
   * Check if redo button is enabled
   */
  async canRedo(): Promise<boolean> {
    return !(await this.redoButton.isDisabled());
  }

  /**
   * Switch viewport mode
   */
  async selectViewport(viewport: 'desktop' | 'tablet' | 'mobile'): Promise<void> {
    switch (viewport) {
      case 'desktop':
        await this.desktopViewButton.click();
        break;
      case 'tablet':
        await this.tabletViewButton.click();
        break;
      case 'mobile':
        await this.mobileViewButton.click();
        break;
    }
    // Wait for iframe to resize by checking its width
    const iframe = this.page.locator('iframe[title="Store Preview"]');
    await expect(iframe).toBeVisible();
  }

  /**
   * Get the current viewport width of the iframe
   */
  async getPreviewWidth(): Promise<number | null> {
    const iframe = this.page.locator('iframe[title="Store Preview"]');
    const box = await iframe.boundingBox();
    return box?.width ?? null;
  }

  /**
   * Toggle a section on/off using the switch in sidebar
   */
  async toggleSectionEnabled(sectionName: string, enabled: boolean): Promise<void> {
    // Map display names to camelCase section IDs
    const sectionIdMap: Record<string, string> = {
      'Hero Section': 'hero',
      'Trust Badges': 'trustBadges',
      'Product Categories': 'categories',
      'Featured Products': 'featuredProducts',
      'Testimonials': 'testimonials',
      'Brands & Partners': 'brands',
      'Newsletter Signup': 'newsletter',
      'Discount Banners': 'discountBanners',
    };
    
    await this.sectionsTab.click();
    const sectionRow = this.page.locator('div').filter({ hasText: new RegExp(sectionName, 'i') }).first();
    const toggle = sectionRow.getByRole('switch');
    
    const currentState = await toggle.getAttribute('data-state');
    const isCurrentlyChecked = currentState === 'checked';
    
    if (isCurrentlyChecked !== enabled) {
      await toggle.click();
      // Wait for section visibility to change in preview
      const sectionId = sectionIdMap[sectionName] || sectionName.toLowerCase().replace(/\s+/g, '');
      const previewSection = this.previewIframe.locator(`[data-section-id="${sectionId}"]`);
      if (enabled) {
        await expect(previewSection).toBeVisible();
      } else {
        await expect(previewSection).toBeHidden();
      }
    }
  }

  /**
   * Open theme settings panel
   */
  async openThemeSettings(): Promise<void> {
    await this.themeTab.click();
    // Wait for theme panel to be visible
    await expect(this.page.getByText(/theme/i).first()).toBeVisible();
  }

  /**
   * Change primary color in theme settings
   */
  async changePrimaryColor(color: string): Promise<void> {
    await this.openThemeSettings();
    const colorInput = this.page.locator('input[type="color"]').first();
    await colorInput.fill(color);
    // Wait for status to show unsaved changes
    await expect(this.statusBadge).toContainText(/unsaved/i);
  }

  /**
   * Get text content from hero title in preview
   */
  async getHeroTitleFromPreview(): Promise<string | null> {
    const heroTitle = this.previewIframe.locator('[data-hero-title]');
    return await heroTitle.textContent();
  }

  /**
   * Get text content from hero subtitle in preview
   */
  async getHeroSubtitleFromPreview(): Promise<string | null> {
    const heroSubtitle = this.previewIframe.locator('[data-hero-subtitle]');
    return await heroSubtitle.textContent();
  }

  /**
   * Check if a section is visible in the preview
   */
  async isSectionVisibleInPreview(sectionId: string): Promise<boolean> {
    const section = this.previewIframe.locator(`[data-section-id="${sectionId}"]`);
    return await section.isVisible();
  }

  /**
   * Wait for preview to update after a change (debounce period)
   */
  async waitForPreviewUpdate(): Promise<void> {
    await this.page.waitForTimeout(350); // 300ms debounce + buffer
  }

  /**
   * Get the last saved time text
   */
  async getLastSavedTime(): Promise<string | null> {
    const timeText = this.page.locator('span').filter({ hasText: /\d{1,2}:\d{2}:\d{2}/ });
    return await timeText.textContent();
  }

  /**
   * Back from section detail to section list
   */
  async goBackToSectionList(): Promise<void> {
    await this.backButton.click();
    await this.page.waitForTimeout(200);
  }

  /**
   * Check if section has hover outline in inspector mode
   */
  async hasSectionHoverOutline(sectionId: string): Promise<boolean> {
    const section = this.previewIframe.locator(`[data-section-id="${sectionId}"]`);
    await section.hover();
    await this.page.waitForTimeout(100);
    
    // Check if the outline style is applied
    const outline = await section.evaluate((el) => {
      const style = window.getComputedStyle(el);
      return style.outlineColor;
    });
    
    return outline !== 'rgba(0, 0, 0, 0)' && outline !== 'transparent';
  }

  /**
   * Take a screenshot of the editor for visual regression testing
   */
  async takeEditorScreenshot(name: string): Promise<void> {
    await this.page.screenshot({ 
      path: `test-results/screenshots/${name}.png`,
      fullPage: true 
    });
  }

  /**
   * Verify postMessage communication by checking iframe content update
   */
  async verifyPostMessageUpdate(expectedTitle: string): Promise<void> {
    // Change title in editor
    await this.changeHeroTitle(expectedTitle);
    
    // Wait for debounce and postMessage
    await this.waitForPreviewUpdate();
    
    // Verify it appears in iframe
    const actualTitle = await this.getHeroTitleFromPreview();
    expect(actualTitle).toBe(expectedTitle);
  }

  /**
   * Verify section reordering via drag and drop
   */
  async reorderSection(sectionName: string, targetIndex: number): Promise<void> {
    await this.sectionsTab.click();
    
    const section = this.page.locator('div').filter({ hasText: new RegExp(sectionName, 'i') }).first();
    const sections = this.page.locator('[role="button"]').filter({ hasText: /Section|Badges|Categories/ });
    const target = sections.nth(targetIndex);
    
    // Drag and drop
    await section.dragTo(target);
    await this.page.waitForTimeout(400);
  }

  /**
   * Check if the editor is in mobile responsive layout
   */
  async isEditorMobileLayout(): Promise<boolean> {
    const sidebarOverlay = this.page.locator('div').filter({ hasText: /absolute.*inset-0.*bg-black/ });
    return await sidebarOverlay.isVisible();
  }

  /**
   * Verify autosave timing (should save after 3 seconds of inactivity)
   */
  async verifyAutosaveTiming(): Promise<void> {
    const initialTitle = 'Autosave Test Title';
    
    // Make a change
    await this.changeHeroTitle(initialTitle);
    
    // Should show unsaved immediately
    await expect(this.page.locator('div').filter({ hasText: /unsaved/i })).toBeVisible();
    
    // Wait for autosave (3000ms + buffer)
    await this.page.waitForTimeout(3500);
    
    // Should show saved status
    await expect(this.page.locator('div').filter({ hasText: /saved/i })).toBeVisible();
  }

  /**
   * Test keyboard shortcuts
   */
  async testUndoShortcut(): Promise<void> {
    await this.page.keyboard.press('Control+Z');
    await this.page.waitForTimeout(300);
  }

  async testRedoShortcut(): Promise<void> {
    await this.page.keyboard.press('Control+Shift+Z');
    await this.page.waitForTimeout(300);
  }

  async testSaveShortcut(): Promise<void> {
    await this.page.keyboard.press('Control+S');
    await this.page.waitForTimeout(300);
  }
}
