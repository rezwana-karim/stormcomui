# Theme Editor Tests - Quick Reference Card

## 🚀 Running Tests

```bash
# All theme editor tests
npm run test:e2e -- theme-editor

# UI mode (interactive)
npm run test:e2e -- --ui theme-editor

# Headed mode (watch browser)
npm run test:e2e -- --headed theme-editor

# Debug specific test
npm run test:e2e -- --debug theme-editor.spec.ts -g "should update hero title"
```

## 📁 File Structure

```
e2e/
├── page-objects/
│   └── theme-editor.page.ts         # Page Object Model (40+ methods)
├── theme-editor.spec.ts             # Core tests (32 tests)
├── theme-editor-inspector.spec.ts   # Inspector tests (26 tests)
├── README-THEME-EDITOR-TESTS.md     # Full documentation
└── QUICK_REFERENCE_THEME_EDITOR.md  # This file
```

## 🎯 Test Coverage

### Core Functionality (32 tests)
- ✅ Editor loading & layout
- ✅ Live preview updates (postMessage)
- ✅ Undo/redo with keyboard shortcuts
- ✅ Autosave (3s debounce)
- ✅ Viewport switching
- ✅ Section management

### Inspector Mode (26 tests)
- ✅ Toggle on/off
- ✅ Hover outlines
- ✅ Click-to-select
- ✅ PostMessage communication
- ✅ Visual feedback
- ✅ Integration with undo/redo

## 💡 Common Page Object Methods

```typescript
const editorPage = new ThemeEditorPage(page);

// Navigation
await editorPage.goToEditor('store-slug');
await editorPage.waitForEditorLoad();

// Inspector
await editorPage.toggleInspector();
await editorPage.clickSectionInPreview('hero');
const isActive = await editorPage.isInspectorActive();

// Editing
await editorPage.selectSection('Hero Section');
await editorPage.changeHeroTitle('New Title');
await editorPage.changeHeroSubtitle('New Subtitle');

// Undo/Redo
await editorPage.clickUndo();
await editorPage.clickRedo();
await editorPage.testUndoShortcut(); // Ctrl+Z

// Autosave
await editorPage.clickSave();
await editorPage.waitForAutosave();
const hasUnsaved = await editorPage.hasUnsavedChanges();

// Viewport
await editorPage.selectViewport('mobile'); // or 'tablet', 'desktop'
const width = await editorPage.getPreviewWidth();

// Preview Verification
const title = await editorPage.getHeroTitleFromPreview();
const isVisible = await editorPage.isSectionVisibleInPreview('hero');
await editorPage.waitForPreviewUpdate(); // 350ms (300ms + buffer)
```

## 🔑 Key Test Patterns

### Pattern 1: Edit and Verify in Preview
```typescript
const newTitle = 'Test Title';
await editorPage.changeHeroTitle(newTitle);
await editorPage.waitForPreviewUpdate();

const previewTitle = await editorPage.getHeroTitleFromPreview();
expect(previewTitle).toBe(newTitle);
```

### Pattern 2: Test Undo/Redo
```typescript
const original = await editorPage.getHeroTitleFromPreview();

await editorPage.changeHeroTitle('New');
await editorPage.waitForPreviewUpdate();

await editorPage.clickUndo();
await editorPage.waitForPreviewUpdate();

const restored = await editorPage.getHeroTitleFromPreview();
expect(restored).toBe(original);
```

### Pattern 3: Verify Autosave
```typescript
await editorPage.changeHeroTitle('Test');

// Shows unsaved immediately
await expect(page.locator('text=Unsaved')).toBeVisible();

// Wait for autosave (3s + buffer)
await page.waitForTimeout(3500);

// Shows saved
await expect(page.locator('text=Saved')).toBeVisible();
```

### Pattern 4: Inspector Selection
```typescript
await editorPage.toggleInspector();
await editorPage.clickSectionInPreview('hero');

// Settings panel opens
await expect(editorPage.backButton).toBeVisible();
await expect(page.getByText(/hero section/i)).toBeVisible();
```

### Pattern 5: Viewport Switching
```typescript
await editorPage.selectViewport('mobile');

const width = await editorPage.getPreviewWidth();
expect(width).toBeCloseTo(375, 10); // 10px tolerance

// Content persists
const title = await editorPage.getHeroTitleFromPreview();
expect(title).toBeTruthy();
```

## ⏱️ Timing Requirements

| Operation | Debounce | Notes |
|-----------|----------|-------|
| Preview updates | 300ms | Prevents excessive postMessage |
| Autosave | 3000ms | Saves after inactivity |
| Wait buffer | 50-100ms | Added to debounce times |

## 🏷️ Data Attributes

```html
<!-- Sections -->
<section data-section-id="hero">...</section>
<section data-section-id="trust-badges">...</section>
<section data-section-id="categories">...</section>

<!-- Hero Elements -->
<h1 data-hero-title>Title</h1>
<p data-hero-subtitle>Subtitle</p>
<a data-hero-primary-button href="#">CTA</a>
<a data-hero-secondary-button href="#">Secondary</a>

<!-- Preview -->
<iframe title="Store Preview" src="...">
```

## 📡 PostMessage Types

```typescript
// Editor → Iframe
'STORMCOM_UPDATE_CONFIG'    // Config updates (debounced 300ms)
'STORMCOM_SET_INSPECTOR'    // Enable/disable inspector

// Iframe → Editor
'STORMCOM_SELECT_SECTION'   // Section clicked in inspector mode
```

## 🐛 Troubleshooting

### Tests Timeout
```bash
# Increase timeout in playwright.config.ts
timeout: 90000 // 90 seconds
```

### Inspector Tests Fail
```typescript
// Ensure inspector is enabled
await editorPage.toggleInspector();
await page.waitForTimeout(300); // Wait for iframe update

// Check body class
const hasClass = await editorPage.getPreviewIframe()
  .locator('body')
  .evaluate((el) => el.classList.contains('stormcom-inspector-active'));
```

### Preview Not Updating
```typescript
// Always wait after changes
await editorPage.changeHeroTitle('New');
await editorPage.waitForPreviewUpdate(); // Don't forget this!

// Check for errors in console
page.on('console', msg => console.log('PAGE LOG:', msg.text()));
```

### Flaky Tests
```typescript
// ❌ Bad: Arbitrary timeout
await page.waitForTimeout(1000);

// ✅ Good: Wait for specific state
await expect(element).toBeVisible();
await editorPage.waitForPreviewUpdate();
```

## 📊 Test Execution Times

| Suite | Tests | Est. Time |
|-------|-------|-----------|
| Core functionality | 32 | 5-7 min |
| Inspector mode | 26 | 3-5 min |
| **Total** | **58** | **8-12 min** |

## 🎭 Browser Support

- ✅ Chromium (Desktop)
- ✅ Firefox (Desktop)
- ✅ WebKit (Safari)
- ✅ Mobile Chrome
- ✅ Mobile Safari

## 📝 Test Data

```typescript
// From fixtures.ts
TEST_USERS.storeOwner.email // 'owner@example.com'
TEST_DATA.store.slug         // 'test-store'

// Editor URL
`/dashboard/stores/${TEST_DATA.store.slug}/appearance/editor`
```

## 🔗 Useful Commands

```bash
# Run specific test by name
npm run test:e2e -- theme-editor -g "should update hero title"

# Run in specific browser
npm run test:e2e -- theme-editor --project=chromium

# Generate HTML report
npm run test:e2e -- theme-editor --reporter=html

# Show trace viewer (after failed test)
npx playwright show-trace test-results/.../trace.zip
```

## 📖 Full Documentation

For complete documentation, see: `e2e/README-THEME-EDITOR-TESTS.md`

---

**Need Help?**
1. Check the full README for detailed troubleshooting
2. Review test output and HTML report
3. Use `--debug` flag to step through tests
4. Check browser console for errors
