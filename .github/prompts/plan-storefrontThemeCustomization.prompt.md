# Plan: Storefront Theme Customization & Template System Enhancement

**TL;DR**: Enhance StormCom's **existing robust storefront system** (10+ sections, 6 templates) with a **Shopify-inspired unified editor**, **draft/publish workflow**, **drag-and-drop section ordering**, **live preview iframe**, and **template marketplace foundation**. Leverage current [StorefrontConfig](src/types/storefront-config.ts) types, [ThemeTemplates](src/lib/storefront/theme-templates.ts), and [AppearanceEditor](src/app/dashboard/stores/[storeId]/appearance/appearance-editor.tsx) as foundation to avoid rewriting. Build with Next.js 16 Server Actions, shadcn/ui components (Dialog, Drawer, Tabs, Accordion), and @dnd-kit for drag-and-drop.

## Steps

### 1. Add Draft/Publish Infrastructure

Create `StorefrontDraft` model in [schema.prisma](prisma/schema.prisma), add `sectionOrder` field to `StorefrontConfig`, implement draft save/publish Server Actions in new `app/actions/storefront.ts`, and create API routes `POST /api/stores/[id]/storefront/draft` and `POST /api/stores/[id]/storefront/publish` with permission validation (STORE_ADMIN, CONTENT_MANAGER).

**Database Schema Changes**:
```prisma
model StorefrontDraft {
  id         String   @id @default(cuid())
  storeId    String   @unique
  configJson String   // Draft configuration
  updatedAt  DateTime @updatedAt
  createdAt  DateTime @default(now())
  
  store      Store    @relation(fields: [storeId], references: [id], onDelete: Cascade)
}

model Store {
  // ... existing fields
  storefrontConfig String?
  configVersion    Int     @default(1)
  sectionOrder     String? // JSON array: ['hero', 'products', 'testimonials']
  
  drafts StorefrontDraft[]
}
```

**TypeScript Interface Updates**:
```typescript
// src/types/storefront-config.ts
export interface StorefrontConfig {
  version: number;
  sectionOrder?: string[]; // ['hero', 'featuredProducts', 'testimonials', etc.]
  theme: ThemeSettings;
  hero: HeroSection;
  // ... existing sections
}
```

**Server Actions** (new file):
```typescript
// src/app/actions/storefront.ts
'use server'

import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';

export async function saveStorefrontDraft(storeId: string, config: StorefrontConfig) {
  const session = await getServerSession(authOptions);
  // Validate permissions (STORE_ADMIN, CONTENT_MANAGER)
  await prisma.storefrontDraft.upsert({
    where: { storeId },
    update: { configJson: JSON.stringify(config) },
    create: { storeId, configJson: JSON.stringify(config) }
  });
}

export async function publishStorefront(storeId: string) {
  const session = await getServerSession(authOptions);
  // Validate permissions
  const draft = await prisma.storefrontDraft.findUnique({ where: { storeId } });
  await prisma.store.update({
    where: { id: storeId },
    data: { storefrontConfig: draft.configJson }
  });
  await prisma.storefrontDraft.delete({ where: { storeId } });
  revalidatePath(`/store/[slug]`, 'page');
}

export async function discardDraft(storeId: string) {
  await prisma.storefrontDraft.delete({ where: { storeId } });
}
```

**API Routes**:
- `POST /api/stores/[id]/storefront/draft` → Save draft
- `GET /api/stores/[id]/storefront/draft` → Get draft
- `POST /api/stores/[id]/storefront/publish` → Publish draft to live
- `DELETE /api/stores/[id]/storefront/draft` → Discard draft

### 2. Build Unified Editor Layout

Replace tab-based [AppearanceEditor](src/app/dashboard/stores/[storeId]/appearance/appearance-editor.tsx) with 3-column layout: `SectionList` (left sidebar with drag handles), `PreviewFrame` (center iframe with breakpoint switcher), `SettingsPanel` (right sidebar with dynamic forms). Use shadcn/ui Drawer for mobile, @dnd-kit/sortable for reordering, and postMessage API for iframe sync.

**New Editor Structure**:
```
┌───────────────┬──────────────────────┬─────────────────┐
│  SectionList  │   PreviewFrame       │ SettingsPanel   │
│  (240px)      │   (flex-1)           │ (360px)         │
│               │                      │                 │
│  ☰ Hero       │  ┌────────────────┐ │  Theme Settings │
│  ☰ Products   │  │                │ │                 │
│  ☰ Badges     │  │  [Iframe]      │ │  [Dynamic Form] │
│  ☰ Newsletter │  │                │ │                 │
│               │  │                │ │                 │
│  [+ Add]      │  └────────────────┘ │  [Save Draft]   │
│               │  [Desktop▼] [🔄]    │  [Publish]      │
└───────────────┴──────────────────────┴─────────────────┘
```

**Component Architecture**:
```typescript
// src/components/storefront-editor/unified-editor.tsx
'use client'

export function UnifiedEditor({ storeId, initialConfig }: Props) {
  const [config, setConfig] = useState(initialConfig);
  const [selectedSection, setSelectedSection] = useState('hero');
  const [isDirty, setIsDirty] = useState(false);
  
  return (
    <div className="flex h-screen">
      <SectionList
        sections={config.sectionOrder}
        onReorder={handleReorder}
        onSelect={setSelectedSection}
        selected={selectedSection}
      />
      <PreviewFrame
        storeSlug={storeSlug}
        config={config}
        breakpoint={breakpoint}
      />
      <SettingsPanel
        section={selectedSection}
        config={config}
        onChange={handleConfigChange}
        onSaveDraft={saveDraft}
        onPublish={publishConfig}
      />
    </div>
  );
}
```

**Required shadcn/ui Components**:
- `@dnd-kit/core` + `@dnd-kit/sortable` (drag-and-drop)
- `Sheet` or `Drawer` (mobile responsive panels)
- `Select` (breakpoint switcher)
- `Button` (action buttons)
- `ScrollArea` (scrollable panels)

**Installation**:
```bash
npx shadcn@latest add drawer scroll-area
npm install @dnd-kit/core @dnd-kit/sortable
```

### 3. Enhance Template System

Create `TemplateLibrary` component with visual preview cards for existing 6 templates ([theme-templates.ts](src/lib/storefront/theme-templates.ts)), add "Save as Custom Template" button, implement export/import endpoints (`POST /api/stores/[id]/storefront/export|import`), and build template application wizard with real-time preview using existing `generateThemeCSSVariables` utility.

**Template Library UI**:
```typescript
// src/components/storefront-editor/template-library.tsx
export function TemplateLibrary({ onSelect }: Props) {
  const templates = [
    { id: 'modern', name: 'Modern', preview: '/templates/modern.png' },
    { id: 'classic', name: 'Classic', preview: '/templates/classic.png' },
    { id: 'bold', name: 'Bold', preview: '/templates/bold.png' },
    { id: 'elegant', name: 'Elegant', preview: '/templates/elegant.png' },
    { id: 'minimal', name: 'Minimal', preview: '/templates/minimal.png' },
    { id: 'boutique', name: 'Boutique', preview: '/templates/boutique.png' },
  ];
  
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button>Choose Template</Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl">
        <DialogTitle>Select a Template</DialogTitle>
        <div className="grid grid-cols-3 gap-4">
          {templates.map(template => (
            <Card key={template.id} className="cursor-pointer hover:border-primary">
              <img src={template.preview} alt={template.name} />
              <CardTitle>{template.name}</CardTitle>
              <Button onClick={() => onSelect(template.id)}>Apply</Button>
            </Card>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
```

**Template Application Wizard**:
```typescript
// src/components/storefront-editor/template-wizard.tsx
export function TemplateWizard({ templateId, onComplete }: Props) {
  const [step, setStep] = useState(1);
  const [customization, setCustomization] = useState({
    primaryColor: '#3b82f6',
    storeName: '',
    logo: '',
  });
  
  return (
    <Dialog>
      <DialogContent>
        {step === 1 && <StepColorPicker onNext={handleNext} />}
        {step === 2 && <StepBranding onNext={handleNext} />}
        {step === 3 && <StepPreview onApply={handleApply} />}
      </DialogContent>
    </Dialog>
  );
}
```

**Export/Import Endpoints**:
```typescript
// GET /api/stores/[id]/storefront/export
export async function GET(req: Request, { params }: { params: { id: string } }) {
  const store = await prisma.store.findUnique({ where: { id: params.id } });
  const config = JSON.parse(store.storefrontConfig || '{}');
  
  return new Response(JSON.stringify(config, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="storefront-${store.slug}.json"`
    }
  });
}

// POST /api/stores/[id]/storefront/import
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const importedConfig = await req.json();
  // Validate against StorefrontConfigSchema
  const validated = storefrontConfigSchema.parse(importedConfig);
  
  await prisma.store.update({
    where: { id: params.id },
    data: { storefrontConfig: JSON.stringify(validated) }
  });
  
  return Response.json({ success: true });
}
```

**Required shadcn/ui Components**:
```bash
npx shadcn@latest add dialog card
```

### 4. Implement Live Preview

Build `PreviewFrame` component rendering iframe at `/store/[slug]?preview=draft`, add responsive breakpoint switcher (Desktop 1920px, Tablet 768px, Mobile 375px), implement Inspector Mode (click storefront sections to highlight in editor), and sync changes via `window.postMessage()` with 300ms debounce.

**PreviewFrame Component**:
```typescript
// src/components/storefront-editor/preview-frame.tsx
'use client'

export function PreviewFrame({ storeSlug, config, breakpoint }: Props) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  
  // Sync config changes to iframe
  useEffect(() => {
    const timer = setTimeout(() => {
      iframeRef.current?.contentWindow?.postMessage({
        type: 'CONFIG_UPDATE',
        config
      }, '*');
    }, 300); // Debounce
    
    return () => clearTimeout(timer);
  }, [config]);
  
  const breakpoints = {
    desktop: '1920px',
    tablet: '768px',
    mobile: '375px'
  };
  
  return (
    <div className="relative flex-1 bg-muted/50">
      <div className="absolute top-4 right-4 z-10 flex gap-2">
        <Select value={breakpoint} onValueChange={setBreakpoint}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="desktop">Desktop</SelectItem>
            <SelectItem value="tablet">Tablet</SelectItem>
            <SelectItem value="mobile">Mobile</SelectItem>
          </SelectContent>
        </Select>
        <Button onClick={refreshPreview}>🔄</Button>
      </div>
      
      <div className="flex items-center justify-center h-full p-8">
        <iframe
          ref={iframeRef}
          src={`/store/${storeSlug}?preview=draft`}
          className="bg-white shadow-2xl rounded-lg transition-all"
          style={{
            width: breakpoints[breakpoint],
            height: '100%',
            maxWidth: '100%'
          }}
        />
      </div>
    </div>
  );
}
```

**Preview Page Modifications**:
```typescript
// src/app/store/[slug]/page.tsx
export default async function StorePage({ params, searchParams }: Props) {
  const isDraftPreview = searchParams.preview === 'draft';
  
  let config: StorefrontConfig;
  if (isDraftPreview) {
    // Fetch from StorefrontDraft table
    const draft = await prisma.storefrontDraft.findUnique({
      where: { storeId: store.id }
    });
    config = JSON.parse(draft?.configJson || store.storefrontConfig);
  } else {
    config = JSON.parse(store.storefrontConfig);
  }
  
  return (
    <>
      {isDraftPreview && <DraftModeScript />}
      <StorefrontRenderer config={config} />
    </>
  );
}
```

**Inspector Mode Script**:
```typescript
// src/components/storefront-editor/draft-mode-script.tsx
export function DraftModeScript() {
  return (
    <script dangerouslySetInnerHTML={{
      __html: `
        window.addEventListener('message', (event) => {
          if (event.data.type === 'CONFIG_UPDATE') {
            // Update CSS variables or trigger re-render
            const { config } = event.data;
            document.documentElement.style.setProperty('--primary', config.theme.colors.primary);
          }
        });
        
        // Inspector mode: click to highlight
        document.addEventListener('click', (e) => {
          const section = e.target.closest('[data-section]');
          if (section) {
            e.preventDefault();
            window.parent.postMessage({
              type: 'SECTION_SELECTED',
              sectionId: section.dataset.section
            }, '*');
          }
        });
      `
    }} />
  );
}
```

**Required shadcn/ui Components**:
```bash
npx shadcn@latest add select
```

### 5. Add Global Theme Controls

Extend [ThemeSettings](src/types/storefront-config.ts#ThemeSettings) interface with `spacing` (4px base scale), `shadows` (sm/md/lg presets), `animations` (duration multipliers), create `GlobalThemePanel` component with color palette manager, typography system (font pairing), and border radius/shadow/spacing controls using shadcn/ui Slider, Select, and custom ColorPicker.

**Extended ThemeSettings Interface**:
```typescript
// src/types/storefront-config.ts
export interface ThemeSettings {
  templateId: ThemeTemplateId;
  colors: ThemeColors;
  typography: TypographySettings;
  layout: 'full-width' | 'boxed' | 'centered';
  borderRadius: 'none' | 'sm' | 'md' | 'lg' | 'xl';
  
  // NEW: Global design tokens
  spacing?: {
    base: number; // 4px default
    scale: number; // 1.5 default (4px → 6px → 9px → 13.5px)
  };
  shadows?: {
    level: 'subtle' | 'medium' | 'strong';
    colorOpacity: number; // 0.1 - 0.3
  };
  animations?: {
    duration: 'slow' | 'normal' | 'fast'; // 300ms, 200ms, 150ms
    easing: 'linear' | 'ease-in-out' | 'spring';
  };
  customCSS?: string;
}

export interface ThemeColors {
  primary: string;
  secondary: string;
  accent: string;
  
  // NEW: Extended palette
  background: string;
  foreground: string;
  muted: string;
  mutedForeground: string;
  border: string;
}
```

**Global Theme Panel Component**:
```typescript
// src/components/storefront-editor/global-theme-panel.tsx
export function GlobalThemePanel({ theme, onChange }: Props) {
  return (
    <ScrollArea className="h-full">
      <div className="space-y-6 p-6">
        {/* Color Palette */}
        <Card>
          <CardHeader>
            <CardTitle>Color Palette</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <ColorPicker
              label="Primary"
              value={theme.colors.primary}
              onChange={(color) => onChange({ colors: { ...theme.colors, primary: color } })}
            />
            <ColorPicker label="Secondary" value={theme.colors.secondary} />
            <ColorPicker label="Accent" value={theme.colors.accent} />
          </CardContent>
        </Card>
        
        {/* Typography */}
        <Card>
          <CardHeader>
            <CardTitle>Typography</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Select value={theme.typography.fontFamily}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Inter">Inter</SelectItem>
                <SelectItem value="Geist">Geist</SelectItem>
                <SelectItem value="Roboto">Roboto</SelectItem>
              </SelectContent>
            </Select>
            
            <div>
              <Label>Font Size: {theme.typography.baseFontSize}px</Label>
              <Slider
                min={12}
                max={20}
                step={1}
                value={[theme.typography.baseFontSize]}
                onValueChange={([size]) => onChange({ typography: { ...theme.typography, baseFontSize: size } })}
              />
            </div>
          </CardContent>
        </Card>
        
        {/* Spacing */}
        <Card>
          <CardHeader>
            <CardTitle>Spacing</CardTitle>
          </CardHeader>
          <CardContent>
            <div>
              <Label>Base Unit: {theme.spacing.base}px</Label>
              <Slider min={2} max={8} value={[theme.spacing.base]} />
            </div>
            <div>
              <Label>Scale Factor: {theme.spacing.scale}x</Label>
              <Slider min={1.2} max={2} step={0.1} value={[theme.spacing.scale]} />
            </div>
          </CardContent>
        </Card>
        
        {/* Shadows */}
        <Card>
          <CardHeader>
            <CardTitle>Shadows</CardTitle>
          </CardHeader>
          <CardContent>
            <RadioGroup value={theme.shadows.level}>
              <RadioGroupItem value="subtle">Subtle</RadioGroupItem>
              <RadioGroupItem value="medium">Medium</RadioGroupItem>
              <RadioGroupItem value="strong">Strong</RadioGroupItem>
            </RadioGroup>
          </CardContent>
        </Card>
        
        {/* Border Radius */}
        <Card>
          <CardHeader>
            <CardTitle>Border Radius</CardTitle>
          </CardHeader>
          <CardContent>
            <Select value={theme.borderRadius}>
              <SelectContent>
                <SelectItem value="none">None (0px)</SelectItem>
                <SelectItem value="sm">Small (4px)</SelectItem>
                <SelectItem value="md">Medium (8px)</SelectItem>
                <SelectItem value="lg">Large (12px)</SelectItem>
                <SelectItem value="xl">Extra Large (16px)</SelectItem>
              </SelectContent>
            </Select>
          </CardContent>
        </Card>
      </div>
    </ScrollArea>
  );
}
```

**Color Picker Component** (custom):
```typescript
// src/components/storefront-editor/color-picker.tsx
'use client'

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function ColorPicker({ label, value, onChange }: Props) {
  return (
    <div className="flex items-center gap-3">
      <Label className="w-24">{label}</Label>
      <Popover>
        <PopoverTrigger asChild>
          <button
            className="w-10 h-10 rounded border-2 border-input"
            style={{ backgroundColor: value }}
          />
        </PopoverTrigger>
        <PopoverContent>
          <input
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-full h-32"
          />
          <Input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="#000000"
          />
        </PopoverContent>
      </Popover>
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="flex-1 font-mono text-sm"
      />
    </div>
  );
}
```

**Required shadcn/ui Components**:
```bash
npx shadcn@latest add slider radio-group popover label
```

### 6. Optimize Performance & Security

Add Redis caching in new `lib/cache.ts` (`storefront:{storeId}:config` with 1hr TTL), implement rate limiting (100 req/min per user) using existing `RateLimit` table in [schema.prisma](prisma/schema.prisma), add audit logging to `AuditLog` table for all config changes, use `revalidatePath()` and `revalidateTag()` for cache invalidation, and test with `#mcp_next-devtools_browser_eval` for console errors.

**Redis Cache Layer**:
```typescript
// src/lib/cache.ts
import { Redis } from '@upstash/redis';

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_URL!,
  token: process.env.UPSTASH_REDIS_TOKEN!
});

export async function getCachedStorefrontConfig(storeId: string): Promise<StorefrontConfig | null> {
  const cached = await redis.get(`storefront:${storeId}:config`);
  return cached ? JSON.parse(cached as string) : null;
}

export async function setCachedStorefrontConfig(storeId: string, config: StorefrontConfig) {
  await redis.set(`storefront:${storeId}:config`, JSON.stringify(config), { ex: 3600 }); // 1 hour TTL
}

export async function invalidateStorefrontCache(storeId: string) {
  await redis.del(`storefront:${storeId}:config`);
}
```

**API Route with Caching**:
```typescript
// src/app/api/stores/[id]/storefront/route.ts
export async function GET(req: Request, { params }: { params: { id: string } }) {
  // Check cache first
  let config = await getCachedStorefrontConfig(params.id);
  
  if (!config) {
    const store = await prisma.store.findUnique({ where: { id: params.id } });
    config = JSON.parse(store.storefrontConfig || '{}');
    await setCachedStorefrontConfig(params.id, config);
  }
  
  return Response.json({ storefront: config });
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  
  // Rate limiting check
  const isAllowed = await checkRateLimit(session.user.id, 'storefront_update', 100);
  if (!isAllowed) {
    return Response.json({ error: 'Rate limit exceeded' }, { status: 429 });
  }
  
  const updates = await req.json();
  // ... update config
  
  // Invalidate cache
  await invalidateStorefrontCache(params.id);
  
  // Audit log
  await prisma.auditLog.create({
    data: {
      userId: session.user.id,
      action: 'STOREFRONT_UPDATE',
      resourceType: 'STORE',
      resourceId: params.id,
      metadata: JSON.stringify({ changes: updates })
    }
  });
  
  return Response.json({ storefront: updatedConfig });
}
```

**Rate Limiting Utility**:
```typescript
// src/lib/rate-limit.ts
export async function checkRateLimit(
  userId: string,
  action: string,
  maxRequests: number
): Promise<boolean> {
  const windowStart = new Date(Date.now() - 60000); // Last 1 minute
  
  const count = await prisma.rateLimit.count({
    where: {
      userId,
      action,
      createdAt: { gte: windowStart }
    }
  });
  
  if (count >= maxRequests) {
    return false;
  }
  
  await prisma.rateLimit.create({
    data: { userId, action }
  });
  
  return true;
}
```

**Cache Revalidation with Tags**:
```typescript
// Server Action
'use server'

export async function publishStorefront(storeId: string) {
  // ... publish logic
  
  revalidateTag(`storefront-${storeId}`);
  revalidatePath(`/store/[slug]`, 'page');
}
```

**Browser Testing Script**:
```typescript
// Test with Next.js DevTools MCP
// After implementation, run:
// #mcp_next-devtools_browser_eval
// action: start → navigate to /dashboard/stores/[id]/appearance
// action: console_messages (errorsOnly: true)
// action: screenshot (filename: 'editor-test.png')
```

## Further Considerations

### 1. Section Reordering UX

**Question**: Use @dnd-kit with `SortableContext` for drag-and-drop or provide up/down arrow buttons for keyboard accessibility?

**Recommendation**: **Implement both** for WCAG 2.1 AA compliance.

```typescript
// Drag-and-drop for mouse users
<SortableContext items={sectionOrder} strategy={verticalListSortingStrategy}>
  {sectionOrder.map(sectionId => (
    <SortableSection key={sectionId} id={sectionId}>
      <GripVertical className="drag-handle" />
      {/* Section content */}
    </SortableSection>
  ))}
</SortableContext>

// Arrow buttons for keyboard users
<div className="flex gap-1">
  <Button size="icon" onClick={() => moveUp(index)}>
    <ChevronUp />
  </Button>
  <Button size="icon" onClick={() => moveDown(index)}>
    <ChevronDown />
  </Button>
</div>
```

### 2. Template Preview Generation

**Question**: Manually create screenshots for 6 templates or auto-generate with Playwright?

**Recommendation**: **Use Playwright** to capture screenshots at 1200x800px, store in `/public/templates/` for consistency.

```typescript
// scripts/generate-template-previews.ts
import { chromium } from 'playwright';

async function generatePreviews() {
  const browser = await chromium.launch();
  const templates = ['modern', 'classic', 'bold', 'elegant', 'minimal', 'boutique'];
  
  for (const templateId of templates) {
    const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
    await page.goto(`http://localhost:3000/templates/${templateId}`);
    await page.screenshot({ path: `public/templates/${templateId}.png` });
  }
  
  await browser.close();
}
```

### 3. Mobile Editor Experience

**Question**: Use full-screen shadcn/ui Drawer for mobile or maintain 3-column layout with horizontal scroll?

**Recommendation**: **Drawer with tabs** (Sections → Preview → Settings) for <768px viewports.

```typescript
// Mobile layout (<768px)
<Drawer>
  <DrawerTrigger>⚙️ Edit</DrawerTrigger>
  <DrawerContent>
    <Tabs defaultValue="sections">
      <TabsList>
        <TabsTrigger value="sections">Sections</TabsTrigger>
        <TabsTrigger value="preview">Preview</TabsTrigger>
        <TabsTrigger value="settings">Settings</TabsTrigger>
      </TabsList>
      <TabsContent value="sections"><SectionList /></TabsContent>
      <TabsContent value="preview"><PreviewFrame /></TabsContent>
      <TabsContent value="settings"><SettingsPanel /></TabsContent>
    </Tabs>
  </DrawerContent>
</Drawer>
```

### 4. Custom CSS Safety

**Question**: Allow arbitrary CSS in `ThemeSettings.customCSS` field or sanitize/validate against XSS?

**Recommendation**: **Use PostCSS parser** to validate, block `<script>`, `javascript:`, and external URLs.

```typescript
// src/lib/sanitize-css.ts
import postcss from 'postcss';

export function sanitizeCustomCSS(css: string): { valid: boolean; sanitized: string; errors: string[] } {
  const errors: string[] = [];
  
  // Block dangerous patterns
  const dangerousPatterns = [
    /<script/i,
    /javascript:/i,
    /expression\(/i,
    /import\s+url/i,
    /@import/i
  ];
  
  for (const pattern of dangerousPatterns) {
    if (pattern.test(css)) {
      errors.push(`Blocked dangerous pattern: ${pattern}`);
      return { valid: false, sanitized: '', errors };
    }
  }
  
  // Parse with PostCSS
  try {
    const result = postcss.parse(css);
    const sanitized = result.toString();
    return { valid: true, sanitized, errors: [] };
  } catch (error) {
    errors.push(error.message);
    return { valid: false, sanitized: '', errors };
  }
}
```

## Implementation Checklist

### Phase 1: Foundation (Weeks 1-2)
- [ ] Add `StorefrontDraft` table to [schema.prisma](prisma/schema.prisma)
- [ ] Run migration: `npm run prisma:migrate:dev`
- [ ] Add `sectionOrder` field to `StorefrontConfig` interface
- [ ] Create `src/app/actions/storefront.ts` with draft/publish Server Actions
- [ ] Build draft API routes: `/api/stores/[id]/storefront/draft`
- [ ] Add publish API route: `/api/stores/[id]/storefront/publish`
- [ ] Update existing [route.ts](src/app/api/stores/[id]/storefront/route.ts) to respect `sectionOrder`
- [ ] Test with `#mcp_next-devtools_browser_eval`

### Phase 2: UI Overhaul (Weeks 3-4)
- [ ] Install dependencies: `npm install @dnd-kit/core @dnd-kit/sortable`
- [ ] Add shadcn components: `npx shadcn@latest add drawer scroll-area select slider radio-group popover label`
- [ ] Create `src/components/storefront-editor/unified-editor.tsx`
- [ ] Build `SectionList` component with drag handles
- [ ] Build `PreviewFrame` component with iframe
- [ ] Build `SettingsPanel` component with dynamic forms
- [ ] Create `GlobalThemePanel` component
- [ ] Build `ColorPicker` custom component
- [ ] Add responsive mobile layout (Drawer + Tabs)
- [ ] Update [appearance-editor.tsx](src/app/dashboard/stores/[storeId]/appearance/appearance-editor.tsx) to use `UnifiedEditor`
- [ ] Test with multiple breakpoints using `#mcp_next-devtools_browser_eval`

### Phase 3: Templates & Export (Weeks 5-6)
- [ ] Generate template screenshots: `scripts/generate-template-previews.ts`
- [ ] Create `TemplateLibrary` component
- [ ] Build `TemplateWizard` component
- [ ] Add export endpoint: `GET /api/stores/[id]/storefront/export`
- [ ] Add import endpoint: `POST /api/stores/[id]/storefront/import`
- [ ] Implement "Save as Custom Template" feature
- [ ] Add template metadata to database (extend schema if needed)
- [ ] Test import/export with sample configs

### Phase 4: Performance & Security (Week 7)
- [ ] Install Redis client: `npm install @upstash/redis`
- [ ] Create `src/lib/cache.ts` with Redis utilities
- [ ] Create `src/lib/rate-limit.ts` with rate limiting logic
- [ ] Create `src/lib/sanitize-css.ts` for CSS validation
- [ ] Update all storefront API routes with caching
- [ ] Add rate limiting to PATCH/PUT endpoints
- [ ] Add audit logging to all config mutations
- [ ] Implement `revalidatePath()` and `revalidateTag()` in Server Actions
- [ ] Test performance with browser DevTools
- [ ] Run security audit with `#mcp_next-devtools_browser_eval` console errors

### Phase 5: Polish & Documentation (Week 8)
- [ ] Add tooltips to all editor fields
- [ ] Create onboarding wizard for new stores
- [ ] Write user guide: `docs/STOREFRONT_EDITOR_GUIDE.md`
- [ ] Update API documentation in [API_DOCUMENTATION_INDEX.md](docs/API_DOCUMENTATION_INDEX.md)
- [ ] Create video tutorials (Loom or similar)
- [ ] Performance optimization (lazy load components, optimize images)
- [ ] Final testing with `#mcp_next-devtools_browser_eval`
- [ ] Create PR with comprehensive description

## Success Metrics

### User Experience
- **Editing Speed**: 50% faster workflow with live preview (baseline: 2 minutes per section)
- **Error Rate**: <5% invalid configurations (Zod validation prevents most errors)
- **Onboarding Time**: New users can customize storefront in <10 minutes

### Technical Performance
- **Cache Hit Rate**: >80% for storefront config requests
- **API Latency**: P95 <500ms for PATCH requests
- **Preview Load Time**: <2s for iframe refresh
- **Bundle Size**: <50KB additional JS for editor (code splitting)

### Business Impact
- **Adoption**: >60% of stores customize beyond default template
- **Template Usage**: Even distribution across 6 templates (no template >30%)
- **Custom Templates**: >20% of stores create custom templates
- **Support Tickets**: <10 per month related to theme editor

## Technical Dependencies

### NPM Packages
```json
{
  "dependencies": {
    "@dnd-kit/core": "^6.1.0",
    "@dnd-kit/sortable": "^8.0.0",
    "@upstash/redis": "^1.28.0",
    "postcss": "^8.4.32"
  }
}
```

### shadcn/ui Components
```bash
npx shadcn@latest add drawer scroll-area select slider radio-group popover label dialog card accordion
```

### Environment Variables
```env
# Add to .env.local
UPSTASH_REDIS_URL=https://your-redis-url.upstash.io
UPSTASH_REDIS_TOKEN=your_token_here
```

## Related Documentation

- [Storefront Implementation Review](Storefront implementation review.md)
- [Comprehensive Implementation Plan](docs/COMPREHENSIVE_IMPLEMENTATION_PLAN.md)
- [Database Schema Reference](docs/DATABASE_SCHEMA_QUICK_REFERENCE.md)
- [API Documentation](docs/API_DOCUMENTATION_INDEX.md)

## Next Steps

1. **Review & Refine**: Validate plan with stakeholders
2. **Spike Work**: Test @dnd-kit integration with existing components
3. **Database Migration**: Create and test StorefrontDraft schema
4. **Prototype**: Build minimal UnifiedEditor with one section
5. **Iterate**: Add sections incrementally with testing at each step
