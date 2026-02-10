# Theme Editor E2E Test Suite

Comprehensive Playwright test suite for the StormCom Visual Theme Editor feature.

## Overview

This test suite validates the complete functionality of the Shopify-style visual theme editor, including:

- **Live Preview Updates** - Real-time iframe preview with postMessage communication
- **Inspector Mode** - Click-to-select sections with visual hover feedback
- **Undo/Redo** - State management with zundo temporal middleware
- **Autosave** - Debounced 3-second autosave with status display
- **Viewport Switching** - Desktop/Tablet/Mobile preview modes
- **Section Management** - Toggle visibility, drag-and-drop reordering

## Test Files

### 1. `theme-editor.spec.ts` - Core Functionality Tests

**Test Suites:**
- **Core Functionality** (6 tests) - Editor loading, layout, initial state
- **Live Preview Updates** (4 tests) - PostMessage communication, debouncing
- **Undo/Redo Functionality** (6 tests) - Temporal middleware, keyboard shortcuts
- **Autosave** (5 tests) - Debounced saves, status display, timing verification
- **Viewport Switching** (5 tests) - Responsive preview modes
- **Section Management** (4 tests) - Navigation, enable/disable toggles
- **Error Handling** (2 tests) - Graceful failures, state preservation

**Total: 32 tests**

### 2. `theme-editor-inspector.spec.ts` - Inspector Mode Tests

**Test Suites:**
- **Inspector Mode** (3 tests) - Toggle on/off, postMessage communication
- **Inspector Hover Effects** (5 tests) - Visual feedback, outline styles
- **Inspector Click Selection** (6 tests) - Section selection, settings panel
- **Inspector Edge Cases** (5 tests) - State management, rapid toggling
- **Inspector Visual Feedback** (5 tests) - CSS styles, transitions
- **Inspector with Undo/Redo** (2 tests) - Integration with history

**Total: 26 tests**

### 3. `page-objects/theme-editor.page.ts` - Page Object Model

Encapsulates all interactions with the theme editor:

**Key Methods:**
```typescript
// Navigation
goToEditor(storeSlug: string)
waitForEditorLoad()

// Inspector Mode
toggleInspector()
isInspectorActive()
clickSectionInPreview(sectionId: string)

// Section Editing
selectSection(sectionName: string)
changeHeroTitle(title: string)
changeHeroSubtitle(subtitle: string)

// Undo/Redo
clickUndo()
clickRedo()
canUndo() / canRedo()
testUndoShortcut() / testRedoShortcut()

// Autosave
clickSave()
waitForAutosave()
hasUnsavedChanges()
verifyAutosaveTiming()

// Viewport
selectViewport('desktop' | 'tablet' | 'mobile')
getPreviewWidth()

// Preview Verification
getHeroTitleFromPreview()
getHeroSubtitleFromPreview()
isSectionVisibleInPreview(sectionId: string)
waitForPreviewUpdate()

// Section Management
toggleSectionEnabled(sectionName: string, enabled: boolean)
reorderSection(sectionName: string, targetIndex: number)

// Theme Settings
openThemeSettings()
changePrimaryColor(color: string)
```

## Architecture

### PostMessage Communication Flow

```
┌─────────────────┐         postMessage          ┌──────────────────┐
│  Editor Window  │ ──────────────────────────▶ │  Preview Iframe  │
│  (Parent)       │   STORMCOM_UPDATE_CONFIG     │  (Child)         │
│                 │   STORMCOM_SET_INSPECTOR     │                  │
└─────────────────┘                              └──────────────────┘
        ▲                                                  │
        │          postMessage                            │
        │      STORMCOM_SELECT_SECTION                    │
        └──────────────────────────────────────────────────┘
```

**Message Types:**
- `STORMCOM_UPDATE_CONFIG` - Editor → Iframe (config updates)
- `STORMCOM_SET_INSPECTOR` - Editor → Iframe (inspector mode toggle)
- `STORMCOM_SELECT_SECTION` - Iframe → Editor (section clicked in preview)

### Debounce Timings

- **Preview Updates**: 300ms - Prevents excessive postMessage calls
- **Autosave**: 3000ms (3 seconds) - Saves after inactivity

### State Management

```typescript
// Zustand store with zundo temporal middleware
useEditorStore (appearance-editor-store.ts)
  ├── config: StorefrontConfig
  ├── selectedSection: SectionId | null
  ├── viewportMode: 'desktop' | 'tablet' | 'mobile'
  ├── inspectorMode: boolean
  ├── isDirty: boolean
  ├── isSaving: boolean
  └── lastSaved: Date | null

// Temporal history (undo/redo)
temporal.undo() / temporal.redo()
  └── Tracks config changes only (not UI state)
  └── 50 state history limit
```

## Running the Tests

### Run All Theme Editor Tests
```bash
npm run test:e2e -- theme-editor
```

### Run Specific Test Suite
```bash
# Core functionality only
npm run test:e2e -- theme-editor.spec.ts

# Inspector mode only
npm run test:e2e -- theme-editor-inspector.spec.ts
```

### Run in UI Mode (Interactive)
```bash
npm run test:e2e -- --ui theme-editor
```

### Run in Headed Mode (Watch Browser)
```bash
npm run test:e2e -- --headed theme-editor
```

### Run Specific Test
```bash
npm run test:e2e -- theme-editor.spec.ts -g "should update hero title"
```

### Debug Mode
```bash
npm run test:e2e -- --debug theme-editor
```

## Test Data

**Test User:**
```typescript
email: 'owner@example.com'
password: 'Test123!@#'
```

**Test Store:**
```typescript
slug: 'test-store'
name: 'Test Store'
```

**Editor URL:**
```
/dashboard/stores/{slug}/appearance/editor
```

## Key Test Patterns

### 1. Wait for Preview Updates
```typescript
// Always wait for debounce after changes
await editorPage.changeHeroTitle('New Title');
await editorPage.waitForPreviewUpdate(); // 350ms (300ms + buffer)

// Verify in iframe
const title = await editorPage.getHeroTitleFromPreview();
expect(title).toBe('New Title');
```

### 2. Verify Autosave Timing
```typescript
// Make change
await editorPage.changeHeroTitle('Test');

// Should show unsaved immediately
await expect(page.locator('text=Unsaved')).toBeVisible();

// Wait for autosave (3s + buffer)
await page.waitForTimeout(3500);

// Should show saved
await expect(page.locator('text=Saved')).toBeVisible();
```

### 3. Test Undo/Redo
```typescript
// Get original state
const original = await editorPage.getHeroTitleFromPreview();

// Make change
await editorPage.changeHeroTitle('New');
await editorPage.waitForPreviewUpdate();

// Undo
await editorPage.clickUndo();
await editorPage.waitForPreviewUpdate();

// Verify restored
const current = await editorPage.getHeroTitleFromPreview();
expect(current).toBe(original);
```

### 4. Inspector Mode Selection
```typescript
// Enable inspector
await editorPage.toggleInspector();

// Click section in preview
await editorPage.clickSectionInPreview('hero');

// Verify settings panel opened
await expect(editorPage.backButton).toBeVisible();
await expect(page.getByText(/hero section/i)).toBeVisible();
```

### 5. Viewport Switching
```typescript
// Switch to mobile
await editorPage.selectViewport('mobile');

// Verify iframe width
const width = await editorPage.getPreviewWidth();
expect(width).toBeCloseTo(375, 10); // 10px tolerance
```

## Data Attributes Used in Tests

The editor uses specific data attributes for testing:

```html
<!-- Section containers -->
<section data-section-id="hero">...</section>
<section data-section-id="trust-badges">...</section>
<section data-section-id="categories">...</section>

<!-- Hero section elements -->
<h1 data-hero-title>Hero Title</h1>
<p data-hero-subtitle>Hero Subtitle</p>
<a data-hero-primary-button href="#">CTA Button</a>
<a data-hero-secondary-button href="#">Secondary</a>

<!-- Preview iframe -->
<iframe title="Store Preview" src="/store/{slug}?preview=true">
```

## Troubleshooting

### Tests Timing Out

**Issue:** Tests fail with "Timeout waiting for selector"

**Solutions:**
1. Increase `waitForEditorLoad` timeout in beforeEach
2. Check if preview iframe is loading correctly
3. Verify PostMessage communication is working
4. Check network tab for failed requests

### Flaky Tests

**Issue:** Tests pass sometimes, fail other times

**Solutions:**
1. Ensure proper waits after changes (use `waitForPreviewUpdate()`)
2. Avoid hardcoded timeouts except for debounce verification
3. Use `waitFor()` with proper state checks
4. Check for race conditions in postMessage communication

### Inspector Tests Failing

**Issue:** Inspector hover/click tests fail

**Solutions:**
1. Verify `stormcom-inspector-active` class is added to body
2. Check CSS injection for hover styles
3. Ensure sections have `data-section-id` attributes
4. Verify iframe is fully loaded before enabling inspector

### Autosave Tests Failing

**Issue:** Autosave timing tests fail

**Solutions:**
1. Adjust timing expectations (3000ms + reasonable buffer)
2. Verify no rapid changes are resetting the timer
3. Check API endpoint is responding successfully
4. Look for console errors in browser

## CI/CD Integration

### GitHub Actions

Tests run automatically on:
- Pull requests
- Push to main branch
- Manual workflow dispatch

**Configuration:**
```yaml
- name: Run Theme Editor E2E Tests
  run: npm run test:e2e -- theme-editor
  env:
    PLAYWRIGHT_BASE_URL: http://localhost:3000
```

### Test Reports

- **HTML Report**: `playwright-report/index.html`
- **Test Results**: `test-results/`
- **Screenshots**: Captured on failure
- **Videos**: Captured on failure (local only)

## Future Enhancements

### Planned Test Coverage

1. **Visual Regression Testing**
   - Baseline screenshots for each viewport
   - Pixel-perfect comparison
   - Automated visual diff reports

2. **Performance Testing**
   - Preview load time measurements
   - PostMessage latency tracking
   - Memory leak detection

3. **Accessibility Testing**
   - Keyboard navigation
   - Screen reader compatibility
   - Focus management

4. **Cross-Browser Testing**
   - Extended browser matrix
   - Mobile browser testing
   - Safari-specific tests

5. **Advanced Section Management**
   - Drag-and-drop reordering tests
   - Section duplication
   - Custom section creation

## Contributing

### Adding New Tests

1. **Follow Page Object Model Pattern**
   ```typescript
   // Add new method to ThemeEditorPage
   async newFeature(): Promise<void> {
     await this.page.locator('selector').click();
   }
   ```

2. **Use Descriptive Test Names**
   ```typescript
   test('should update hero title in preview via postMessage', async () => {
     // Clear test description
   });
   ```

3. **Include Proper Waits**
   ```typescript
   // Bad: arbitrary timeout
   await page.waitForTimeout(1000);
   
   // Good: wait for specific state
   await editorPage.waitForPreviewUpdate();
   ```

4. **Group Related Tests**
   ```typescript
   test.describe('Feature Name', () => {
     // Related tests
   });
   ```

### Code Style

- Use async/await (not callbacks)
- Prefer Playwright locators over CSS selectors
- Use test fixtures for common setup
- Keep tests independent (no shared state)
- Clean up after each test (automatic with beforeEach)

## Support

For issues or questions:
- Create GitHub issue with `[E2E Tests]` label
- Include test name, error message, and screenshot
- Provide browser and OS information
- Attach HTML test report if available

## License

Same as main project (see root LICENSE file)
