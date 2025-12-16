# StormComUI Storefront Subsystem - Comprehensive Code-Level Analysis

**Analysis Date**: December 17, 2025  
**Purpose**: Deep technical audit for implementing storefront improvements

---

## 1. DATABASE LAYER ANALYSIS

### 1.1 Store Model Schema
**File**: `prisma/schema.prisma` (Lines 398-484)

```prisma
model Store {
  id             String   @id @default(cuid())
  organizationId String   @unique
  organization   Organization @relation(...)
  
  // Core Fields
  name           String
  slug           String   @unique
  subdomain      String?  @unique
  customDomain   String?  @unique
  description    String?
  
  // Address & Settings
  address, city, state, postalCode, country
  currency, timezone, locale
  
  // Subscription & Limits
  subscriptionPlan, subscriptionStatus
  productLimit, orderLimit
  
  // Relations
  products       Product[]
  categories     Category[]
  orders         Order[]
  customers      Customer[]
  staff          StoreStaff[]
  discountCodes  DiscountCode[]
  
  // 🔑 STOREFRONT CONFIGURATION (JSON)
  storefrontConfig   String?  // JSON field for all storefront settings
  
  // Indexes
  @@index([slug])
  @@index([subdomain])
  @@index([subscriptionPlan])
}
```

**Key Findings**:
- ✅ `storefrontConfig` field exists (String type, nullable)
- ✅ Stores JSON serialized configuration
- ❌ **Missing**: `configVersion` field for versioning
- ❌ **Missing**: `sectionOrder` field (stored in JSON instead)
- ✅ Multi-tenant isolation via `organizationId` relationship
- ✅ Indexes on slug, subdomain for fast lookups

### 1.2 Related Models

#### Product Model (Lines 594-665)
```prisma
model Product {
  id          String   @id @default(cuid())
  storeId     String   // Multi-tenant key
  name, slug, description
  price, compareAtPrice, costPrice
  sku, barcode, trackInventory
  inventoryQty, lowStockThreshold
  images      String   // JSON array
  status      ProductStatus
  isFeatured  Boolean  @default(false)
  
  @@unique([storeId, sku])
  @@unique([storeId, slug])
  @@index([storeId, status])
  @@index([storeId, categoryId, status])
}
```
- ✅ Featured flag for hero/featured product sections
- ✅ Proper multi-tenant indexes

#### Category Model (Lines 714-750)
```prisma
model Category {
  id          String   @id @default(cuid())
  storeId     String
  name, slug, description, image
  parentId    String?  // Hierarchical support
  isPublished Boolean  @default(true)
  sortOrder   Int      @default(0)
  
  @@unique([storeId, slug])
  @@index([storeId, parentId])
  @@index([parentId, sortOrder])
}
```
- ✅ Built-in ordering with `sortOrder`
- ✅ Hierarchical categories
- ✅ Publication control

#### StoreStaff Model (Lines 486-511)
```prisma
model StoreStaff {
  id        String   @id @default(cuid())
  userId    String
  storeId   String
  role      Role?    // STORE_ADMIN, CONTENT_MANAGER, etc.
  isActive  Boolean  @default(true)
  
  @@unique([userId, storeId])
  @@index([storeId, role])
}
```
- ✅ Supports CONTENT_MANAGER role for storefront editing
- ✅ Used in permission checks

#### AuditLog Model (Lines 1093-1119)
```prisma
model AuditLog {
  id        String   @id @default(cuid())
  storeId   String?
  userId    String?
  action    String   // CREATE, UPDATE, DELETE
  entityType String  // Product, Order, Store
  entityId  String
  permission String? // Permission checked
  role       String? // User's role
  allowed    Int?    // 1=allowed, 0=denied
  changes   String?  // JSON of changes
  endpoint  String?  // API endpoint
  
  @@index([storeId, createdAt])
  @@index([permission, allowed, createdAt])
}
```
- ✅ Comprehensive audit support
- ✅ Permission tracking
- ❌ **NOT USED** in storefront API currently

#### RateLimit Model (Lines 1121-1139)
```prisma
model RateLimit {
  id         String   @id @default(cuid())
  identifier String   // userId or IP
  endpoint   String   // API pattern
  role       String?  // User's role
  requestCount Int    @default(1)
  windowStart  DateTime @default(now())
  
  @@unique([identifier, endpoint, windowStart])
  @@index([windowStart])
}
```
- ✅ Role-based rate limiting structure
- ✅ Used by middleware

### 1.3 Missing Database Components

**❌ StorefrontDraft Model** (Planned but not implemented)
```prisma
// PROPOSED SCHEMA (from docs)
model StorefrontDraft {
  id        String   @id @default(cuid())
  storeId   String   @unique
  store     Store    @relation(...)
  configJson String  // Draft configuration
  createdBy String
  updatedAt DateTime @updatedAt
  
  @@index([storeId, updatedAt])
}
```
**Impact**: No draft/publish workflow exists; all edits are immediate

---

## 2. API LAYER ANALYSIS

### 2.1 Storefront Configuration API

#### GET/PATCH/PUT `/api/stores/[id]/storefront`
**File**: `src/app/api/stores/[id]/storefront/route.ts` (434 lines)

**Current Implementation**:

```typescript
// Permission Check Pattern (Lines 90-111)
async function checkStorePermission(userId: string, storeId: string) {
  // Check organization owner
  const ownerMembership = await prisma.membership.findFirst({
    where: { userId, role: 'OWNER', organization: { store: { id: storeId } } }
  });
  if (ownerMembership) return true;
  
  // Check store staff (STORE_ADMIN or CONTENT_MANAGER)
  const storeStaff = await prisma.storeStaff.findFirst({
    where: { userId, storeId, isActive: true, role: { in: ['STORE_ADMIN', 'CONTENT_MANAGER'] } }
  });
  return !!storeStaff;
}
```

**GET Handler** (Lines 114-167):
```typescript
export async function GET(request, props) {
  const session = await getServerSession(authOptions);
  const hasPermission = await checkStorePermission(session.user.id, params.id);
  
  const store = await prisma.store.findUnique({
    where: { id: params.id },
    select: { id, name, storefrontConfig }
  });
  
  const config = parseStorefrontConfig(store.storefrontConfig, store.name);
  return NextResponse.json({ storefront: config });
}
```

**PATCH Handler** (Lines 169-311):
```typescript
export async function PATCH(request, props) {
  // Get current config
  const currentConfig = parseStorefrontConfig(store.storefrontConfig, store.name);
  
  // Validate with Zod
  const validation = storefrontConfigSchema.partial().safeParse(body);
  
  // Deep merge updates
  const updatedConfig = {
    ...currentConfig,
    ...validation.data,
    theme: { ...currentConfig.theme, ...validation.data.theme },
    // ... deep merges for all sections
  };
  
  // Save to database
  await prisma.store.update({
    where: { id: params.id },
    data: { storefrontConfig: stringifyStorefrontConfig(updatedConfig) }
  });
  
  return NextResponse.json({ storefront: updatedConfig });
}
```

**PUT Handler** (Lines 313-432):
```typescript
export async function PUT(request, props) {
  // Check for reset flag
  if (body.reset === true) {
    const defaultConfig = getDefaultStorefrontConfig(store.name);
    await prisma.store.update({
      data: { storefrontConfig: stringifyStorefrontConfig(defaultConfig) }
    });
    return NextResponse.json({ storefront: defaultConfig, message: 'Reset to defaults' });
  }
  
  // Replace entire config (with validation)
  // ... similar merge logic
}
```

**Validation Schema** (Lines 22-178):
- ✅ Comprehensive Zod schemas for all sections
- ✅ Hex color validation with regex
- ✅ Nested object validation
- ✅ String length constraints
- ✅ Enum validation for all types
- **Schemas**: `heroSectionSchema`, `trustBadgeSchema`, `discountBannerSchema`, `storefrontConfigSchema`

**Key Findings**:
- ✅ RBAC implemented (OWNER, STORE_ADMIN, CONTENT_MANAGER)
- ✅ Full CRUD operations (GET, PATCH, PUT)
- ✅ Reset to defaults functionality
- ✅ Deep merge logic for partial updates
- ❌ **NO CACHING** - queries database every request
- ❌ **NO RATE LIMITING** - not wrapped with `withRateLimit`
- ❌ **NO AUDIT LOGGING** - no AuditLog writes
- ❌ **NO DRAFT ENDPOINTS** - missing `/draft`, `/publish`, `/discard`

### 2.2 Theme API

#### GET/PATCH `/api/stores/[id]/theme`
**File**: `src/app/api/stores/[id]/theme/route.ts` (183 lines)

**Purpose**: Simplified theme-only updates (subset of full storefront config)

```typescript
// GET Handler (Lines 50-94)
const config = parseStorefrontConfig(store.storefrontConfig, store.name);
const theme = {
  templateId: config.theme.templateId,
  primaryColor: config.theme.colors.primary,
  secondaryColor: config.theme.colors.secondary,
  // ... simplified response
};
```

```typescript
// PATCH Handler (Lines 96-183)
if (data.templateId) {
  const template = getThemeTemplate(data.templateId);
  currentConfig.theme = { ...template.theme, customCSS: currentConfig.theme.customCSS };
}
// Apply individual color/font overrides
// Save entire storefrontConfig
```

**Key Findings**:
- ✅ Template switching support
- ✅ Individual property overrides
- ❌ Same issues as storefront API (no cache, rate limit, audit)

### 2.3 Rate Limiting Implementation

**Files**: 
- `src/middleware/rate-limit.ts` (150 lines) - Middleware wrapper
- `src/lib/rate-limit.ts` (91 lines) - Simple in-memory limiter

**Current Usage**:
```typescript
// Used in some APIs
export const GET = withRateLimit(async (request) => { ... });

// NOT used in storefront/theme APIs
```

**Implementation Status**:
- ✅ Middleware exists with role-based limits
- ✅ RateLimit model in database
- ❌ **NOT APPLIED** to storefront endpoints
- ⚠️ Uses in-memory Map (not production-ready for distributed systems)

---

## 3. UI/EDITOR LAYER ANALYSIS

### 3.1 Appearance Editor Structure

#### Main Editor Page
**File**: `src/app/dashboard/stores/[storeId]/appearance/page.tsx` (142 lines)

```tsx
export default async function StoreAppearancePage({ params }) {
  const session = await getServerSession(authOptions);
  
  // Check permissions (OWNER or STORE_ADMIN/CONTENT_MANAGER)
  const ownerMembership = await prisma.membership.findFirst(...);
  const staffAccess = await prisma.storeStaff.findFirst(...);
  
  const store = await prisma.store.findUnique({
    select: { id, name, slug, storefrontConfig }
  });
  
  return (
    <AppearanceEditor 
      storeId={store.id}
      storeName={store.name}
      storeSlug={store.slug}
      initialConfig={store.storefrontConfig}
    />
  );
}
```

#### Client-Side Editor Component
**File**: `src/app/dashboard/stores/[storeId]/appearance/appearance-editor.tsx` (367 lines)

**State Management**:
```tsx
const [config, setConfig] = useState<StorefrontConfig>(() =>
  parseStorefrontConfig(initialConfig, storeName)
);
const [isSaving, setIsSaving] = useState(false);
const [hasChanges, setHasChanges] = useState(false);

const updateConfig = useCallback((updates: Partial<StorefrontConfig>) => {
  setConfig((prev) => ({ ...prev, ...updates }));
  setHasChanges(true);
}, []);
```

**Save Logic**:
```tsx
const saveChanges = async () => {
  setIsSaving(true);
  const response = await fetch(`/api/stores/${storeId}/storefront`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(config),
  });
  // No optimistic updates
  toast.success("Changes saved successfully");
  setHasChanges(false);
};
```

**Reset Logic**:
```tsx
const resetToDefaults = async () => {
  const response = await fetch(`/api/stores/${storeId}/storefront`, {
    method: "PUT",
    body: JSON.stringify({ reset: true }),
  });
  const data = await response.json();
  setConfig(data.storefront); // Replace local state
};
```

**UI Structure** (Lines 130-367):
- ✅ Tabbed interface (8 tabs)
- ✅ Unsaved changes indicator
- ✅ Save/reset buttons
- ❌ **NO AUTO-SAVE** (manual save only)
- ❌ **NO DEBOUNCING** on field changes
- ❌ **NO DRAFT INDICATOR**
- ❌ **NO PUBLISH BUTTON** (saves are immediate)

**Tabs**:
1. **Theme**: Template selector + color picker + typography
2. **Hero**: Hero section editor
3. **Sections**: Featured products + categories
4. **Banners**: Discount banners editor
5. **Badges**: Trust badges editor
6. **Social**: Testimonials + brands
7. **Newsletter**: Newsletter signup
8. **Footer**: Footer configuration

### 3.2 Section Editors

#### Theme Selector
**File**: `src/components/dashboard/storefront/theme-selector.tsx` (296 lines)

```tsx
export function ThemeSelector({ theme, onThemeChange }) {
  const handleTemplateSelect = (templateId: ThemeTemplateId) => {
    const template = getThemeTemplate(templateId);
    onThemeChange({
      ...template.theme,
      customCSS: theme.customCSS, // Preserve custom CSS
    });
  };

  const handleColorChange = (key: keyof ThemeSettings["colors"], value: string) => {
    if (!isValidHexColor(value)) return;
    onThemeChange({
      ...theme,
      colors: { ...theme.colors, [key]: value },
    });
  };
  
  // Radio buttons for template selection (6 templates)
  // Color pickers for 6 colors
  // Selects for font, layout, border radius
}
```

**Features**:
- ✅ Visual template previews with color swatches
- ✅ Live color picker (native HTML input type="color")
- ✅ Tooltips explaining each option
- ✅ Validation (hex colors, enums)
- ❌ **NO LIVE PREVIEW** of changes

#### Hero Editor
**File**: `src/components/dashboard/storefront/hero-editor.tsx` (413 lines)

```tsx
export function HeroEditor({ hero, onHeroChange }) {
  const updateHero = (updates: Partial<HeroSection>) => {
    onHeroChange({ ...hero, ...updates });
  };
  
  // Style selector (gradient, image, video, split, minimal)
  // Layout selector (split-left, split-right)
  // Title/subtitle inputs
  // Background media URLs
  // Parallax/typing animation toggles
  // Typing texts array (add/remove)
  // CTA buttons (2 buttons with text/link)
}
```

**Features**:
- ✅ 5 hero styles with conditional fields
- ✅ Video URL support (YouTube/Vimeo)
- ✅ Parallax toggle
- ✅ Typing animation with multiple texts
- ✅ Split layout with image side
- ✅ Overlay opacity slider
- ❌ **NO MEDIA UPLOAD** (URLs only)
- ❌ **NO IMAGE PREVIEW**

#### Sections Editor
**File**: `src/components/dashboard/storefront/sections-editor.tsx` (274 lines)

```tsx
export function SectionsEditor({
  featuredProducts, categories,
  onFeaturedProductsChange, onCategoriesChange
}) {
  // Categories Section
  // - Enable toggle
  // - Title/subtitle inputs
  // - Max categories select (4-12)
  // - Display style (grid/carousel)
  // - Show "View All" toggle
  
  // Featured Products Section
  // - Enable toggle
  // - Title/subtitle inputs
  // - Products count (4-24)
  // - Card style (standard/overlay/minimal/detailed)
  // - Grid columns (mobile/tablet/desktop)
  // - Show "View All" toggle
}
```

**Features**:
- ✅ Two sections in one component
- ✅ Responsive grid column controls
- ✅ Product count selection
- ❌ **NO SECTION ORDERING** UI
- ❌ **NO DRAG-AND-DROP**

#### Other Editors
- **Discount Banners** (Lines 1-268): Array editor with add/remove, position (top/bottom), colors, expiry
- **Trust Badges** (Lines 1-185): Array editor, icon picker, enable/disable toggles
- **Newsletter** (Lines 1-155): Form config (title, placeholder, button text)
- **Testimonials** (Lines 1-241): Array editor with rating, avatar, company
- **Social Proof** (Lines 1-204): Brands carousel config
- **Footer** (Lines 1-318): Social links, custom link groups

### 3.3 Data Flow

**Current Architecture**:
```
User Edit → Local State Update → hasChanges=true → Manual Save Button
  ↓
AppearanceEditor.saveChanges()
  ↓
PATCH /api/stores/{id}/storefront (full config)
  ↓
Database Update (immediate, no draft)
  ↓
Response → toast.success() → hasChanges=false
```

**Issues**:
- ❌ No optimistic updates
- ❌ No auto-save/debouncing
- ❌ No draft state preservation
- ❌ No conflict detection (multi-user)
- ❌ Entire config sent on each save (large payload)

---

## 4. STOREFRONT DISPLAY LAYER

### 4.1 Public Storefront Route

**File**: `src/app/store/[slug]/page.tsx` (485 lines)

**Data Fetching**:
```tsx
export default async function StoreHomePage({ params }) {
  const { slug } = await params;
  const headersList = await headers();
  const storeId = headersList.get("x-store-id");
  
  // Get store with config
  const store = await prisma.store.findFirst({
    where: storeId ? { id: storeId } : { slug },
    select: { id, name, slug, description, storefrontConfig }
  });
  
  // Parse configuration
  const config = parseStorefrontConfig(store.storefrontConfig, store.name);
  
  // Fetch featured products (isFeatured=true)
  // Fetch new arrivals (latest)
  // Fetch best sellers (isFeatured + recent)
  // Fetch categories (top-level, published)
  
  return (
    <div>
      <DiscountBanners banners={config.discountBanners} position="top" />
      <HeroSection config={config.hero} />
      <TrustBadges config={config.trustBadges} />
      {/* Categories section */}
      {/* Featured products section */}
      {/* New arrivals section */}
      {/* Best sellers section */}
      <TestimonialsSection config={config.testimonials} />
      <BrandsCarousel config={config.brands} />
      <NewsletterSection config={config.newsletter} />
      <DiscountBanners banners={config.discountBanners} position="bottom" />
    </div>
  );
}
```

**Key Findings**:
- ✅ Server-side rendering (SSR)
- ✅ Dynamic data fetching
- ✅ Section-based rendering
- ❌ **NO CACHING** (re-fetches on every request)
- ❌ **NO SECTION ORDERING** (hardcoded order)
- ❌ **NO CONDITIONAL RENDERING** based on sectionOrder array

### 4.2 Storefront Components

**Files** (all in `src/components/storefront/`):

#### HeroSection Component
**File**: `hero-section.tsx` (641 lines)

**Features**:
- ✅ 5 hero styles (gradient, image, video, split, minimal)
- ✅ Parallax scrolling with `useEffect` + scroll listener
- ✅ Typing animation with custom hook (`useTypingEffect`)
- ✅ YouTube/Vimeo video embedding
- ✅ Split layout (left/right image)
- ✅ Responsive with Tailwind breakpoints
- ✅ Animation on mount (staggered fade-ins)
- ✅ Ken Burns effect on background images
- ✅ Floating gradient orbs
- ⚠️ Heavy component (641 lines, many effects)

#### Other Components
- **TrustBadges** (141 lines): Icon grid with animations
- **DiscountBanner** (177 lines): Top/bottom banners with dismissible state
- **NewsletterSection** (127 lines): Email signup form
- **TestimonialsSection** (217 lines): Carousel/grid of testimonials
- **BrandsCarousel** (163 lines): Partner logos carousel
- **ProductGrid** (195 lines): Responsive grid with hover effects

**Common Patterns**:
- ✅ All components accept config props
- ✅ Client-side interactivity with "use client"
- ✅ Lucide icons throughout
- ✅ Tailwind CSS + shadcn/ui primitives
- ❌ No revalidation strategy

---

## 5. STOREFRONT CONFIGURATION TYPES

### 5.1 TypeScript Types

**File**: `src/lib/storefront/types.ts` (289 lines)

**Key Interfaces**:

```typescript
// Core StorefrontConfig (Lines 274-289)
export interface StorefrontConfig {
  version: number;  // Schema version
  theme: ThemeSettings;
  hero: HeroSection;
  featuredProducts: FeaturedProductsSection;
  categories: CategoriesSection;
  discountBanners: DiscountBanner[];
  trustBadges: TrustBadgesSection;
  footer: FooterConfig;
  newsletter?: NewsletterSection;
  testimonials?: TestimonialsSection;
  brands?: BrandsSection;
}

// Theme Settings (Lines 68-77)
export interface ThemeSettings {
  templateId: ThemeTemplateId;
  colors: ThemeColors;
  typography: TypographySettings;
  layout: LayoutVariant;
  borderRadius: 'none' | 'sm' | 'md' | 'lg' | 'xl';
  customCSS?: string;
}

// Hero Section (Lines 85-109)
export interface HeroSection {
  enabled: boolean;
  style: HeroStyle;  // 'gradient' | 'image' | 'minimal' | 'split' | 'video'
  layout?: HeroLayout;  // 'split-left' | 'split-right'
  title: string;
  subtitle?: string;
  backgroundImage?: string;
  backgroundGradient?: string;
  overlayOpacity: number;
  primaryCTA?: CTAButton;
  secondaryCTA?: CTAButton;
  alignment: 'left' | 'center' | 'right';
  minHeight: 'sm' | 'md' | 'lg' | 'xl';
  videoUrl?: string;
  enableParallax?: boolean;
  enableTypingEffect?: boolean;
  typingTexts?: string[];
  splitImage?: string;
}

// Section Configs (Lines 111-289)
export interface FeaturedProductsSection {
  enabled: boolean;
  title: string;
  subtitle?: string;
  showViewAll: boolean;
  productsCount: number;
  cardStyle: ProductCardStyle;
  columns: { mobile: number; tablet: number; desktop: number; };
}

export interface CategoriesSection { /* similar */ }
export interface DiscountBanner { /* array item */ }
export interface TrustBadge { /* array item */ }
export interface FooterConfig { /* complex nested */ }
export interface NewsletterSection { /* optional */ }
export interface TestimonialsSection { /* optional */ }
export interface BrandsSection { /* optional */ }
```

**Key Findings**:
- ✅ Comprehensive type coverage
- ✅ Version field (for migrations)
- ✅ Optional sections (newsletter, testimonials, brands)
- ❌ **NO sectionOrder field** in StorefrontConfig
- ❌ **NO visibility flags** per section

### 5.2 Default Configuration

**File**: `src/lib/storefront/defaults.ts` (304 lines)

**Key Functions**:

```typescript
// Get default config (Lines 134-205)
export function getDefaultStorefrontConfig(storeName: string): StorefrontConfig {
  const template = getThemeTemplate('modern');
  return {
    version: 1,
    theme: template.theme,
    hero: { /* default hero */ },
    featuredProducts: { /* default featured */ },
    categories: { /* default categories */ },
    discountBanners: [],
    trustBadges: { enabled: true, badges: getDefaultTrustBadges() },
    footer: { /* default footer */ },
    newsletter: getDefaultNewsletterSection(),
    testimonials: getDefaultTestimonialsSection(),
    brands: getDefaultBrandsSection(),
  };
}

// Deep merge with defaults (Lines 207-282)
export function mergeWithDefaults(
  partial: Partial<StorefrontConfig>,
  storeName: string
): StorefrontConfig {
  const defaults = getDefaultStorefrontConfig(storeName);
  // Deep merge all nested objects
  return { /* merged result */ };
}

// Parse from JSON string (Lines 284-297)
export function parseStorefrontConfig(
  jsonString: string | null,
  storeName: string
): StorefrontConfig {
  if (!jsonString) return getDefaultStorefrontConfig(storeName);
  try {
    const parsed = JSON.parse(jsonString);
    return mergeWithDefaults(parsed, storeName);
  } catch {
    return getDefaultStorefrontConfig(storeName);
  }
}

// Stringify for storage (Lines 300-302)
export function stringifyStorefrontConfig(config: StorefrontConfig): string {
  return JSON.stringify(config);
}
```

**Helpers**:
- `getDefaultTrustBadges()`: Returns 3 default badges
- `createDiscountBanner()`: Factory for banner objects
- `getDefaultNewsletterSection()`: Returns newsletter config
- `getDefaultTestimonialsSection()`: Returns empty testimonials
- `getDefaultBrandsSection()`: Returns empty brands
- `createTestimonial()`: Factory for testimonial objects
- `HEX_COLOR_REGEX`: Color validation pattern
- `isValidHexColor()`: Validation function

### 5.3 Theme Templates

**File**: `src/lib/storefront/theme-templates.ts` (244 lines)

**Available Templates**:
1. **Modern** (Lines 11-38): Clean, minimal (Indigo/Emerald/Amber, Geist font)
2. **Classic** (Lines 43-73): Traditional e-commerce (Red/Blue/Orange, Roboto/Playfair)
3. **Bold** (Lines 78-107): Vibrant dark theme (Red/Purple/Yellow, Montserrat)
4. **Elegant** (Lines 112-141): Luxury sophisticated (Gray/Gold/Teal, Inter/Playfair)
5. **Minimal** (Lines 146-174): Ultra-clean Apple-style (Black/White, Geist)
6. **Boutique** (Lines 179-207): Small business (Pink/Purple/Amber, Poppins)

**Functions**:
```typescript
export function getThemeTemplate(id: ThemeTemplateId): ThemeTemplate
export function getAllThemeTemplates(): ThemeTemplate[]
export function generateThemeCSSVariables(theme: ThemeSettings): Record<string, string>
```

---

## 6. MISSING COMPONENTS & GAPS

### 6.1 Database Layer Gaps

❌ **StorefrontDraft Model**
- **Impact**: No draft/publish workflow
- **Required For**: Preview before publish, multi-user editing, version history
- **Documented In**: `docs/storefront-audit-and-remediation-plan.md` (Lines 150-165)

❌ **sectionOrder Field**
- **Impact**: Section order is hardcoded in JSX
- **Required For**: Drag-and-drop section reordering
- **Workaround**: Could be added to JSON config (not in schema yet)

❌ **configVersion Field**
- **Impact**: No version tracking, difficult to migrate configs
- **Required For**: Schema migration safety

### 6.2 API Layer Gaps

❌ **Draft Endpoints**
- Missing: `POST /api/stores/[id]/storefront/draft`
- Missing: `POST /api/stores/[id]/storefront/publish`
- Missing: `DELETE /api/stores/[id]/storefront/draft`
- **Impact**: Cannot save work-in-progress separately from live config

❌ **Caching Strategy**
- No Redis/KV caching
- No `revalidateTag()` calls
- **Impact**: Database query on every storefront page load
- **Performance**: Slow for high-traffic stores

❌ **Rate Limiting**
- Middleware exists but **not applied** to storefront routes
- **Impact**: Vulnerable to abuse (rapid config changes)

❌ **Audit Logging**
- AuditLog model exists but **not used**
- No logging of config changes
- **Impact**: No change history, compliance risk

### 6.3 UI Layer Gaps

❌ **Server Actions**
- All saves use client-side fetch
- **Impact**: No Next.js 16 optimizations (useOptimistic, useFormState)
- **Recommendation**: Migrate to server actions

❌ **Auto-Save/Debouncing**
- Manual save button only
- **Impact**: Risk of losing unsaved work

❌ **Live Preview**
- No preview iframe
- **Impact**: Must open new tab to see changes

❌ **Drag-and-Drop Ordering**
- No section reordering UI
- **Impact**: Cannot customize homepage layout

❌ **Conflict Detection**
- No multi-user editing protection
- **Impact**: Last save wins, potential data loss

### 6.4 Display Layer Gaps

❌ **Section Ordering**
- Hardcoded render order in JSX
- **Impact**: Cannot reorder sections via editor

❌ **Caching/Revalidation**
- No `revalidatePath()` or `revalidateTag()` calls
- **Impact**: Changes not reflected immediately without cache clear

---

## 7. CURRENT IMPLEMENTATION PATTERNS

### 7.1 Multi-Tenant Isolation
✅ **Properly Implemented**:
- All queries filter by `storeId`
- Unique indexes on `[storeId, slug]` pairs
- Permission checks use storeId in joins

### 7.2 Permission Checks
✅ **Current Pattern**:
```typescript
// Check organization owner
const ownerMembership = await prisma.membership.findFirst({
  where: { userId, role: 'OWNER', organization: { store: { id: storeId } } }
});

// Check store staff
const storeStaff = await prisma.storeStaff.findFirst({
  where: { userId, storeId, isActive: true, role: { in: ['STORE_ADMIN', 'CONTENT_MANAGER'] } }
});
```

**Used In**:
- `/api/stores/[id]/storefront` (Lines 90-111)
- `/api/stores/[id]/theme` (Lines 29-48)
- `/dashboard/stores/[storeId]/appearance/page.tsx` (Lines 50-75)

### 7.3 State Management
**Current Pattern**:
```tsx
// Local state in client component
const [config, setConfig] = useState<StorefrontConfig>(() =>
  parseStorefrontConfig(initialConfig, storeName)
);

// Update via callback
const updateConfig = useCallback((updates: Partial<StorefrontConfig>) => {
  setConfig((prev) => ({ ...prev, ...updates }));
  setHasChanges(true);
}, []);

// Manual save
const saveChanges = async () => {
  await fetch(`/api/stores/${storeId}/storefront`, {
    method: "PATCH",
    body: JSON.stringify(config),
  });
};
```

**Issues**:
- Not using useOptimistic
- Not using useFormState
- No optimistic updates
- Large payload on save

### 7.4 Validation Pattern
✅ **Zod Schemas Throughout**:
- API: Validates request bodies
- Editor: Validates hex colors, URLs
- Types: Full TypeScript coverage

### 7.5 Data Serialization
✅ **JSON Storage**:
- `stringifyStorefrontConfig()`: Stores in database
- `parseStorefrontConfig()`: Loads and merges with defaults
- Deep merge logic handles partial configs

---

## 8. DEPENDENCIES & INTEGRATIONS

### 8.1 Key Dependencies
- **Next.js 16.0.3**: App Router, Server Components
- **React 19.2**: Client Components
- **Prisma 6.19.0**: ORM
- **Zod**: Validation
- **NextAuth 4.24**: Authentication
- **shadcn-ui**: UI primitives
- **Lucide React**: Icons
- **Sonner**: Toast notifications

### 8.2 Integration Points
1. **Authentication**: NextAuth session check in all routes
2. **Multi-Tenancy**: Prisma relations via Organization → Store
3. **RBAC**: Role checks in API + pages
4. **Theme System**: 6 templates with CSS variable generation
5. **Media**: URLs only (no upload system)

---

## 9. OPPORTUNITIES FOR IMPROVEMENT

### 9.1 High Priority

**1. Add StorefrontDraft Model**
- **Effort**: 2-3 hours (migration + types + API)
- **Impact**: Enables draft/publish workflow
- **Files**: `schema.prisma`, new API routes

**2. Implement Caching**
- **Effort**: 4-6 hours (Redis/KV + revalidation)
- **Impact**: 10-50x performance improvement
- **Files**: storefront route, API handlers

**3. Add Rate Limiting**
- **Effort**: 1-2 hours (apply existing middleware)
- **Impact**: Prevents abuse
- **Files**: storefront/theme API routes

**4. Add Audit Logging**
- **Effort**: 2-3 hours (log all config changes)
- **Impact**: Compliance, debugging
- **Files**: API handlers

### 9.2 Medium Priority

**5. Add sectionOrder Support**
- **Effort**: 4-6 hours (schema + UI + rendering)
- **Impact**: Customizable section order
- **Files**: types, defaults, storefront page

**6. Migrate to Server Actions**
- **Effort**: 6-8 hours (replace fetch calls)
- **Impact**: Better UX with optimistic updates
- **Files**: All editor components

**7. Add Drag-and-Drop Ordering**
- **Effort**: 8-12 hours (@dnd-kit integration)
- **Impact**: Modern editing UX
- **Files**: appearance-editor, new section list component

**8. Add Live Preview Iframe**
- **Effort**: 6-8 hours (iframe + postMessage)
- **Impact**: See changes without tab switching
- **Files**: appearance-editor

### 9.3 Low Priority

**9. Auto-Save with Debouncing**
- **Effort**: 3-4 hours
- **Impact**: Prevents data loss
- **Files**: appearance-editor

**10. Conflict Detection**
- **Effort**: 8-12 hours (optimistic locking)
- **Impact**: Multi-user safety
- **Files**: API + editor

---

## 10. RECOMMENDED IMPLEMENTATION APPROACH

### Phase 1: Foundation (Week 1)
1. Add StorefrontDraft model + migration
2. Implement draft save/load endpoints
3. Add audit logging to all config changes
4. Apply rate limiting to storefront APIs

### Phase 2: Performance (Week 2)
5. Implement Redis/KV caching
6. Add revalidateTag() calls on publish
7. Optimize payload size (send only changed sections)

### Phase 3: UX Improvements (Week 3-4)
8. Add sectionOrder field + rendering logic
9. Migrate editor to server actions
10. Add publish/discard buttons
11. Implement auto-save with debouncing

### Phase 4: Advanced Features (Week 5-6)
12. Add drag-and-drop section ordering
13. Implement live preview iframe
14. Add conflict detection

---

## 11. FILE REFERENCE INDEX

### Database
- `prisma/schema.prisma` (Lines 398-484: Store model)
- `prisma/schema.prisma` (Lines 1093-1119: AuditLog)
- `prisma/schema.prisma` (Lines 1121-1139: RateLimit)

### API Routes
- `src/app/api/stores/[id]/storefront/route.ts` (434 lines)
- `src/app/api/stores/[id]/theme/route.ts` (183 lines)

### UI Components - Editor
- `src/app/dashboard/stores/[storeId]/appearance/page.tsx` (142 lines)
- `src/app/dashboard/stores/[storeId]/appearance/appearance-editor.tsx` (367 lines)
- `src/components/dashboard/storefront/theme-selector.tsx` (296 lines)
- `src/components/dashboard/storefront/hero-editor.tsx` (413 lines)
- `src/components/dashboard/storefront/sections-editor.tsx` (274 lines)
- `src/components/dashboard/storefront/discount-banners-editor.tsx` (268 lines)
- `src/components/dashboard/storefront/trust-badges-editor.tsx` (185 lines)
- `src/components/dashboard/storefront/newsletter-editor.tsx` (155 lines)
- `src/components/dashboard/storefront/testimonials-editor.tsx` (241 lines)
- `src/components/dashboard/storefront/social-proof-editor.tsx` (204 lines)
- `src/components/dashboard/storefront/footer-editor.tsx` (318 lines)

### UI Components - Display
- `src/app/store/[slug]/page.tsx` (485 lines)
- `src/components/storefront/hero-section.tsx` (641 lines)
- `src/components/storefront/trust-badges.tsx` (141 lines)
- `src/components/storefront/discount-banner.tsx` (177 lines)
- `src/components/storefront/newsletter-section.tsx` (127 lines)
- `src/components/storefront/testimonials-section.tsx` (217 lines)
- `src/components/storefront/brands-carousel.tsx` (163 lines)
- `src/components/storefront/product-grid.tsx` (195 lines)

### Library
- `src/lib/storefront/types.ts` (289 lines)
- `src/lib/storefront/defaults.ts` (304 lines)
- `src/lib/storefront/theme-templates.ts` (244 lines)
- `src/lib/storefront/index.ts` (8 lines)

### Middleware
- `src/middleware/rate-limit.ts` (150 lines)
- `src/lib/rate-limit.ts` (91 lines)

---

## SUMMARY

**What Exists**:
- ✅ Complete storefront configuration system (JSON storage)
- ✅ 6 theme templates with full customization
- ✅ Comprehensive section editors (hero, products, categories, etc.)
- ✅ Public storefront rendering with SSR
- ✅ RBAC with OWNER/STORE_ADMIN/CONTENT_MANAGER
- ✅ Multi-tenant isolation
- ✅ Validation with Zod
- ✅ TypeScript types throughout

**What's Missing**:
- ❌ StorefrontDraft model (no draft/publish)
- ❌ Caching layer (Redis/KV)
- ❌ Rate limiting on storefront APIs
- ❌ Audit logging of changes
- ❌ Section ordering UI (drag-and-drop)
- ❌ Server actions (using fetch instead)
- ❌ Auto-save/debouncing
- ❌ Live preview iframe
- ❌ Optimistic updates

**Code Quality**: High (well-structured, typed, modular)
**Performance**: Needs caching (database query on every page load)
**Security**: Needs rate limiting + audit logging
**UX**: Functional but missing modern conveniences (auto-save, live preview)

---

*End of Analysis*
