# Extended Implementation Plan: Shopify-Style Theme Editor for StormCom

This plan details the technical roadmap to upgrade the StormCom storefront editor from a tab-based form to a modern, interactive, live-preview theme editor, benchmarked against Shopify's Horizon editor.

## Phase 0: Foundation & Live Preview Bridge (P0)
**Goal**: Establish the communication channel between the dashboard and the storefront.

1.  **Iframe Architecture**: 
    *   Create `src/components/dashboard/storefront/preview-frame.tsx`.
    *   Embed the storefront using `<iframe src="/store/[slug]?preview=true" />`.
    *   Implement a viewport switcher in the dashboard header (Mobile: 375px, Tablet: 768px, Desktop: 100%).
2.  **PostMessage Sync**:
    *   **Dashboard Side**: Use `useEffect` to watch the `storefrontConfig` and `window.postMessage` the entire config object whenever a debounced change occurs.
    *   **Storefront Side**: In `src/app/store/[slug]/layout.tsx`, listen for `message` events. Update local state and apply changes instantly using React state or CSS variables.
3.  **Zustand Store Migration**:
    *   Move `storefrontConfig` from component `useState` to a specialized `useEditorStore` (Zustand).
    *   Implement `undo/redo` using the `zundo` middleware.

## Phase 1: Hierarchical Sidebar & Drilling (P0)
**Goal**: Move away from tabs to a drill-down navigation pattern.

1.  **Panel Navigation Logic**:
    *   **Level 0**: Sections List (Header, Template, Footer).
    *   **Level 1**: Section Settings (e.g., Hero Settings).
    *   **Level 2**: Block Settings (e.g., Hero -> Button Block).
2.  **Breadcrumb Header**: Implement a custom header for the sidebar that shows the current path (e.g., "Home page > Hero") and a back button.
3.  **Section Management**:
    *   Implement "Add Section" with a categorized modal (Featured, Text, Images).
    *   Implement "Hide/Show" (Eye icon) and "Remove" action for each section.

## Phase 2: Drag-and-Drop & Interactions (P1)
**Goal**: Smooth, tactile reordering.

1.  **Dnd-Kit Implementation**:
    *   Use `@dnd-kit/sortable` on the sidebar section list.
    *   **Visual Handle**: Recreate the Shopify "Six-dot" drag handle (`grip-vertical` icon).
    *   **Preview Highlight**: When a section is hovered in the sidebar, send a message to the iframe to add an `outline` or `overlay` to the corresponding DOM element in the storefront.
2.  **Block-Level DnD**:
    *   Allow reordering blocks *within* a section (e.g., move the "Subtitle" above the "Title" in the Hero section).

## Phase 3: Advanced Media & Dynamic Sources (P1)
**Goal**: Professional content management.

1.  **Media Picker UI**:
    *   **Upload Modal**: A shadcn-based dialog with file dropzone.
    *   **Free Image Library**: An explorer view fetching from a stock photo API (e.g., Unsplash/Pexels) – mimicking Shopify's "Burst" integration.
    *   **Image Editor**: Basic cropping and alt-text management within the picker.
2.  **Dynamic Sources**:
    *   Add a "Connect Dynamic Source" icon next to text/image inputs.
    *   Allow binding fields to store metadata (e.g., `store.name`, `store.description`) or product fields.

## Phase 4: Inspector & Contextual Shortcuts (P2)
**Goal**: "Edit what you see" workflow.

1.  **Iframe Inspector**:
    *   Add a `data-section-id` attribute to all storefront sections.
    *   When the "Inspector" is active, handle clicks inside the iframe.
    *   Communicate the clicked `sectionId` back to the dashboard to automatically open the correct settings panel.
2.  **Contextual Toolbar**: Floating "Edit" button that appears over sections in the preview.

## Data Structure Updates (Prisma)
To support this, we need to transition the `storefrontConfig` from a static object to a list-based structure:

```typescript
type StorefrontConfig = {
  sections: {
    id: string; // uuid
    type: 'hero' | 'featured-collection' | 'newsletter' | ...;
    settings: Record<string, any>;
    blocks: {
      id: string;
      type: string;
      settings: Record<string, any>;
    }[];
    disabled?: boolean;
  }[];
  globalSettings: {
    colors: ThemeColors;
    typography: TypographySettings;
  };
};
```

## Next Steps
1.  **Mock the Iframe Bridge**: Start with `postMessage` testing in a dev branch.
2.  **Implement `useEditorStore`**: Centralize the complex state logic.
3.  **Refactor `HeroEditor`**: Use the new hierarchical patterns.
