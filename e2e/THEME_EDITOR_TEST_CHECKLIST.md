# Theme Editor Test Suite - Execution Checklist

## Pre-Flight Checklist ✈️

### 1. Environment Setup
- [ ] Node.js installed (v18 or higher)
- [ ] Dependencies installed (`npm install`)
- [ ] Database running and seeded
- [ ] Development server can start (`npm run dev`)

### 2. Test Store Setup
- [ ] Test store exists with slug: `test-store`
- [ ] Store has owner user: `owner@example.com`
- [ ] Store has initial storefront configuration
- [ ] Store appearance editor is accessible

### 3. Authentication
- [ ] Test user credentials are valid
- [ ] Authentication flow is configured
- [ ] Session handling works in test environment

### 4. Playwright Setup
- [ ] Playwright installed (`npx playwright install`)
- [ ] Browsers downloaded (Chromium, Firefox, WebKit)
- [ ] Playwright config is valid (`playwright.config.ts`)

## Test Execution Steps 🚀

### Step 1: Verify Setup
```bash
# Check if dev server can start
npm run dev

# In another terminal, verify test store is accessible
curl http://localhost:3000/store/test-store
```

### Step 2: Run Smoke Test
```bash
# Run a single test to verify setup
npm run test:e2e -- theme-editor.spec.ts -g "should load editor"
```

### Step 3: Run Core Tests
```bash
# Run all core functionality tests
npm run test:e2e -- theme-editor.spec.ts
```

### Step 4: Run Inspector Tests
```bash
# Run all inspector mode tests
npm run test:e2e -- theme-editor-inspector.spec.ts
```

### Step 5: Run Full Suite
```bash
# Run all theme editor tests
npm run test:e2e -- theme-editor
```

### Step 6: Review Results
- [ ] Check terminal output for pass/fail summary
- [ ] Review HTML report: `playwright-report/index.html`
- [ ] Examine failed test screenshots (if any)
- [ ] Check test video recordings (if any)

## Expected Results 📊

### Passing Criteria
```
✅ 58 tests total
✅ 32 core functionality tests
✅ 26 inspector mode tests
✅ 0 failures
✅ Execution time: 8-12 minutes
```

### Test Report Locations
```
playwright-report/          # HTML report
test-results/              # Screenshots, traces, videos
test-results/screenshots/  # Visual regression baselines
```

## Troubleshooting Common Issues 🔧

### Issue 1: Tests Timeout
**Symptom:** Tests fail with "Timeout exceeded"

**Solutions:**
1. Check if dev server is running
2. Verify store exists and is accessible
3. Increase timeout in `playwright.config.ts`
4. Check for slow network/database

**Verify:**
```bash
# Check if server responds
curl http://localhost:3000/health

# Check database connection
npm run db:status
```

### Issue 2: Editor Not Loading
**Symptom:** "Editor failed to load" or blank page

**Solutions:**
1. Verify store slug is correct: `test-store`
2. Check store has storefront configuration
3. Ensure user has permission to edit
4. Check for JavaScript errors in console

**Verify:**
```bash
# Check store exists
npm run db:seed -- --store=test-store

# Access editor manually
open http://localhost:3000/dashboard/stores/test-store/appearance/editor
```

### Issue 3: Preview Iframe Not Loading
**Symptom:** Preview shows blank or error

**Solutions:**
1. Check iframe src URL is correct
2. Verify preview route exists: `/store/{slug}?preview=true`
3. Check for CORS issues
4. Verify PreviewBridge component is mounted

**Verify:**
```bash
# Access preview directly
curl http://localhost:3000/store/test-store?preview=true
```

### Issue 4: PostMessage Not Working
**Symptom:** Changes don't appear in preview

**Solutions:**
1. Check browser console for errors
2. Verify preview-bridge.tsx is included
3. Check origin validation in postMessage listener
4. Ensure debounce timing is correct (300ms)

**Debug:**
```typescript
// Add to test
page.on('console', msg => console.log('CONSOLE:', msg.text()));
```

### Issue 5: Authentication Failures
**Symptom:** "Not authenticated" or redirect to login

**Solutions:**
1. Add authentication in `beforeEach`
2. Use auth fixtures from `fixtures.ts`
3. Check session cookie handling
4. Verify test user credentials

**Fix:**
```typescript
test.beforeEach(async ({ page }) => {
  // Add authentication
  await page.goto('/login');
  await page.fill('[name="email"]', TEST_USERS.storeOwner.email);
  await page.click('[type="submit"]');
  await page.waitForNavigation();
  
  // Then go to editor
  await editorPage.goToEditor(TEST_DATA.store.slug);
});
```

### Issue 6: Inspector Tests Failing
**Symptom:** Hover effects or click selection not working

**Solutions:**
1. Verify `stormcom-inspector-active` class is applied
2. Check CSS injection in PreviewBridge
3. Ensure data-section-id attributes exist
4. Verify click event propagation

**Debug:**
```typescript
// Check body class
const bodyClass = await editorPage.getPreviewIframe()
  .locator('body')
  .getAttribute('class');
console.log('Body class:', bodyClass);

// Check section attributes
const sections = await editorPage.getPreviewIframe()
  .locator('[data-section-id]')
  .count();
console.log('Sections with data-section-id:', sections);
```

## Performance Benchmarks 📈

### Target Metrics
- Editor initial load: < 3 seconds
- Preview iframe load: < 2 seconds
- PostMessage round-trip: < 50ms
- Section selection: < 200ms
- Undo operation: < 100ms
- Autosave trigger: 3000ms ± 100ms

### Measuring Performance
```typescript
// Add to test
const startTime = Date.now();
await editorPage.goToEditor('test-store');
const loadTime = Date.now() - startTime;
console.log('Editor load time:', loadTime, 'ms');
expect(loadTime).toBeLessThan(3000);
```

## Test Coverage Verification ✅

### Feature Coverage
- [x] Editor loading and initialization
- [x] Toolbar (undo/redo/save/inspector)
- [x] Sidebar (sections/theme tabs)
- [x] Preview iframe rendering
- [x] PostMessage communication
- [x] Inspector mode toggle
- [x] Section hover effects
- [x] Click-to-select sections
- [x] Hero title/subtitle editing
- [x] Live preview updates
- [x] Undo/redo operations
- [x] Keyboard shortcuts
- [x] Autosave functionality
- [x] Save status display
- [x] Viewport switching
- [x] Section enable/disable
- [x] Section navigation
- [x] Error handling

### Edge Cases Covered
- [x] Rapid inspector toggling
- [x] Multiple undo/redo operations
- [x] Autosave timer reset
- [x] Viewport switching with content
- [x] Nested element selection
- [x] Disabled section handling
- [x] Save failure recovery

## CI/CD Integration 🔄

### GitHub Actions Setup
```yaml
name: E2E Tests - Theme Editor

on:
  pull_request:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: 18
      - run: npm ci
      - run: npx playwright install --with-deps
      - run: npm run test:e2e -- theme-editor
      - uses: actions/upload-artifact@v3
        if: always()
        with:
          name: playwright-report
          path: playwright-report/
```

### Pre-commit Checks
```bash
# Add to package.json scripts
"test:theme-editor": "playwright test theme-editor",
"test:theme-editor:headed": "playwright test theme-editor --headed",
"test:theme-editor:ui": "playwright test theme-editor --ui"
```

## Sign-Off Checklist 📋

### Before Marking as Complete
- [ ] All 58 tests pass
- [ ] No flaky tests (run 3 times successfully)
- [ ] HTML report is clean
- [ ] No console errors in browser
- [ ] Screenshots look correct
- [ ] Test execution time is acceptable (< 15 min)
- [ ] Documentation is complete
- [ ] Code is committed to version control
- [ ] CI/CD pipeline is configured (if applicable)

### Quality Gates
- [ ] TypeScript: 0 errors
- [ ] ESLint: 0 errors
- [ ] Test coverage: All features covered
- [ ] Performance: All benchmarks met
- [ ] Accessibility: Basic checks pass

### Deliverables
- [ ] Page Object Model (`theme-editor.page.ts`)
- [ ] Core tests (`theme-editor.spec.ts`)
- [ ] Inspector tests (`theme-editor-inspector.spec.ts`)
- [ ] Documentation (`README-THEME-EDITOR-TESTS.md`)
- [ ] Summary (`THEME_EDITOR_TEST_SUITE_SUMMARY.md`)
- [ ] Quick reference (`QUICK_REFERENCE_THEME_EDITOR.md`)
- [ ] This checklist (`THEME_EDITOR_TEST_CHECKLIST.md`)

## Final Verification Command 🎯

```bash
# Run this command for final verification
npm run test:e2e -- theme-editor --reporter=list,html

# Then open report
open playwright-report/index.html
```

## Success Criteria ✨

```
All systems go! ✅

✓ 58 tests passing
✓ 0 failures
✓ < 12 minute execution
✓ Clean HTML report
✓ Documentation complete

Ready for production! 🚀
```

---

**Test Suite Version:** 1.0.0  
**Last Updated:** February 8, 2024  
**Maintained By:** StormCom Development Team
