# Theme Import/Export & Custom CSS Editor - User Guide

## Overview

The Theme Editor now includes advanced features for theme portability and customization:
- **Theme Import/Export**: Save and share theme configurations as JSON files
- **Custom CSS Editor**: Monaco-powered CSS editor for advanced styling

## Theme Import/Export

### Exporting a Theme

1. Open the Theme Editor
2. Click the "..." menu button in the toolbar
3. Select "Export Theme"
4. A JSON file will download with the format: `{store-name}-theme-{timestamp}.json`

**What's Included:**
- Complete theme configuration
- All color schemes and typography settings
- All section configurations (hero, products, footer, etc.)
- Custom CSS (if any)
- Section ordering

**File Format:**
```json
{
  "version": 1,
  "theme": {
    "templateId": "modern",
    "colors": { ... },
    "typography": { ... },
    "customCSS": "..."
  },
  "hero": { ... },
  "featuredProducts": { ... },
  ...
}
```

### Importing a Theme

1. Open the Theme Editor
2. Click the "..." menu button in the toolbar
3. Select "Import Theme"
4. Choose a previously exported JSON file
5. The theme will be validated and applied immediately

**Validation:**
- File size is limited to 1 MB
- JSON is validated against the full storefront config schema (Zod)
- Validates color formats, string lengths, section structures, and more
- Section IDs are auto-generated for imported configs to prevent collisions
- Actionable error messages describe which fields are invalid

**⚠️ Important Notes:**
- Importing **replaces** the entire current config (it does not merge)
- You must save the draft after importing
- Invalid files show detailed validation error toasts

### Use Cases

**Backup & Version Control**
- Export themes before making major changes
- Keep a library of theme variations
- Version control your designs

**Multi-Store Deployment**
- Export from a staging store
- Import to production store
- Ensure consistency across stores

**Template Sharing**
- Export your best themes
- Share with team members
- Import pre-designed templates

## Custom CSS Editor

### Accessing the Editor

**Option 1: Theme Settings Panel (Inline)**
1. Open Theme Settings in the left sidebar
2. Scroll to "Custom CSS" section
3. Edit CSS directly in the 300px Monaco editor

**Option 2: Full Dialog**
1. Click the "Custom CSS" button in Theme Settings
2. Opens a full-screen Monaco editor with:
   - Save/Reset buttons
   - Character counter (limit: 10,000 characters)
   - Unsaved changes warning via accessible dialog
   - Keyboard-navigable controls

### Editor Features

**Syntax Highlighting**
- Full CSS syntax highlighting
- Dark theme (vs-dark)
- Color-coded selectors, properties, values

**Auto-Formatting**
- Format on paste
- Format on type
- Automatic indentation

**Code Intelligence**
- Line numbers
- Word wrap
- Bracket matching
- Automatic layout adjustment

### CSS Best Practices

**Scoping**
```css
/* Good: Scope to storefront */
.hero-section {
  padding: 4rem 0;
}

/* Avoid: Global resets */
* {
  margin: 0; /* Too broad */
}
```

**Responsive Design**
```css
/* Mobile-first approach */
.hero-title {
  font-size: 2rem;
}

@media (min-width: 768px) {
  .hero-title {
    font-size: 3rem;
  }
}
```

**CSS Variables**
```css
/* Use theme variables */
.custom-button {
  background-color: var(--primary);
  color: var(--foreground);
}
```

### Common CSS Overrides

**Hero Section Spacing**
```css
.hero-section {
  padding: 6rem 2rem;
  min-height: 600px;
}
```

**Product Card Hover Effects**
```css
.product-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 24px rgba(0, 0, 0, 0.15);
  transition: all 0.3s ease;
}
```

**Custom Fonts**
```css
@import url('https://fonts.googleapis.com/css2?family=Raleway:wght@400;700&display=swap');

h1, h2, h3 {
  font-family: 'Raleway', sans-serif;
}
```

**Footer Customization**
```css
footer {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 4rem 0;
}
```

### Safety & Testing

**⚠️ Warnings:**
- Invalid CSS may break your storefront design
- Test changes in preview mode before publishing
- Keep backups of working CSS
- Limit CSS to 10,000 characters

**Testing Workflow:**
1. Add CSS in the editor
2. View changes in live preview
3. Test across different viewports
4. Save draft when satisfied
5. Publish to live store

## Keyboard Shortcuts

| Action | Shortcut |
|--------|----------|
| Save Draft | `Ctrl+S` (handled by editor) |
| Undo | `Ctrl+Z` |
| Redo | `Ctrl+Shift+Z` |
| Format CSS | `Shift+Alt+F` (Monaco) |

## Troubleshooting

### Import Issues

**"Invalid theme file: Must be a JSON object"**
- Ensure the file is valid JSON
- Check for syntax errors in the file

**"Invalid theme file: Missing required fields"**
- The JSON must include `version`, `theme`, and `hero` fields
- Use an exported theme as a template

### CSS Issues

**Changes not appearing**
- Ensure you've saved the draft
- Check browser console for CSS errors
- Verify CSS selectors match your storefront HTML

**Editor not loading**
- Check browser console for errors
- Ensure JavaScript is enabled
- Try refreshing the page

## Planned Features

- **CSS Linting**: Real-time validation and suggestions
- **CSS Minification**: Automatic optimization for production
- **Theme Marketplace**: Browse and import community themes
- **Version Comparison**: Compare different theme versions side-by-side

## Support

For issues or questions:
- Check the [Theme Editor Documentation](/docs/theme-editor)
- Visit [StormCom Support](https://support.stormcom.example)
- File an issue on [GitHub](https://github.com/CodeStorm-Hub/stormcomui/issues)
