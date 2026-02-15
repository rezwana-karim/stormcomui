# Copilot Coding Agent Instructions

## Repository Overview
**StormCom** — Next.js 16 multi-tenant SaaS e-commerce platform with full admin dashboard, customer-facing storefronts, checkout, and visual theme editor.

**Tech Stack**: Next.js 16.1+ (Turbopack, React Compiler), React 19.2, TypeScript 5.9, Prisma 6.19 (PostgreSQL), NextAuth 4.24 (JWT + magic link + credentials), shadcn-ui (New York, Tailwind v4), Zod 4, Zustand + zundo, Stripe, SSLCommerz  
**Runtime**: Node.js v20+  
**Path alias**: `@/*` → `./src/*`

## Build & Validation Workflow

```bash
npm install                    # 1. Install deps (postinstall runs scripts/postinstall.js)
# 2. Create .env.local — see .env.example. RESEND_API_KEY="re_dummy" is fine for build.
npm run prisma:generate        # 3. Generate Prisma Client
npm run prisma:migrate:dev     # 4. First-time only (Prisma CLI ignores .env.local — see below)
npm run type-check             # 5. tsc --noEmit --incremental
npm run lint                   # 6. ESLint 9 flat config (warnings OK, zero errors)
npm run build                  # 7. Production build (scripts/build.js auto-loads .env.local)
npm run dev                    # 8. Dev server, port 3000 (Turbopack)
```

**Prisma CLI env workaround** (it ignores `.env.local`):
```bash
export $(cat .env.local | xargs) && npm run prisma:migrate:dev
```

**Expected lint warnings** (non-blocking): `no-unused-vars` in `next-auth.d.ts`, `incompatible-library` in `data-table.tsx` (React Compiler + TanStack Table).

## Architecture

### Directory Layout
```
src/
  app/
    (auth)/               # Public: login, signup, verify-email
    actions/              # Server Actions (auth.ts)
    admin/                # Super admin panel
    api/                  # 40+ REST API route groups (products, orders, customers, brands, etc.)
    checkout/             # Checkout flow (confirmation, success, failure pages)
    dashboard/            # Protected admin UI (products, orders, inventory, analytics, etc.)
    store/[slug]/         # Customer-facing storefront (SSR, subdomain-routed)
    onboarding/           # Onboarding flow
  components/
    ui/                   # shadcn-ui primitives (30+ components)
    dashboard/            # Dashboard-specific components (storefront editor, analytics, etc.)
    storefront/           # Customer-facing storefront components
    cart/, checkout/       # Cart and checkout UI
  lib/
    services/             # 17 domain services (product, order, customer, etc.) — BaseService pattern
    payments/             # Payment orchestrator + providers/ (SSLCommerz)
    storefront/           # Storefront config types, defaults, theme templates, validation
    stores/               # Zustand stores (appearance-editor-store.ts)
    schemas/              # Zod schemas (product.schemas.ts)
    validations/          # Validation utilities
    security/             # Security utilities (CSRF, encryption)
    integrations/         # Third-party integrations
    auth.ts               # NextAuth config (exports authOptions)
    prisma.ts             # Singleton PrismaClient — NEVER instantiate elsewhere
    api-middleware.ts      # apiHandler() wrapper + RouteContext<T> for async params
    api-response.ts       # Standardized success/error response builders
    permissions.ts        # RBAC: 13 roles, resource:action:scope format
    multi-tenancy.ts      # Org/membership helpers (uses getCachedSession)
    get-current-user.ts   # getCurrentUser(), getCurrentStoreId(), verifyStoreAccess()
    get-session.ts        # Canonical session getter (React cache() memoized)
    cached-session.ts     # Thin compat layer re-exporting get-session.ts
    env.ts                # Zod env validation (DATABASE_URL, NEXTAUTH_*, RESEND_API_KEY)
    base-service.ts       # Abstract BaseService with pagination, sort, CRUD
  hooks/                  # use-autosave, use-keyboard-shortcuts, useApiQuery, usePagination, etc.
  middleware/             # Standalone middleware utilities (rate-limit.ts)
  test/                   # Vitest setup, mocks, utils
middleware.ts             # Root: subdomain routing + auth protection + security headers
prisma/schema.prisma      # PostgreSQL schema (35+ models, 13 roles)
e2e/                      # Playwright e2e tests (theme-editor, checkout, products, etc.)
scripts/build.js          # Custom build script (auto-loads .env.local, runs prisma:generate + next build)
```

### Multi-Tenant Data Model
```
User ↔ Membership (unique [userId, orgId]) ↔ Organization → Store (1:1)
Store → Products, Orders, Customers, Categories, Brands, Inventory, StoreStaff, etc.
```
- **13 Roles**: SUPER_ADMIN, OWNER, ADMIN, MEMBER, VIEWER, STORE_ADMIN, SALES_MANAGER, INVENTORY_MANAGER, CUSTOMER_SERVICE, CONTENT_MANAGER, MARKETING_MANAGER, DELIVERY_BOY, CUSTOMER
- **CRITICAL**: ALWAYS filter queries by `storeId` (and/or `organizationId` + `userId`) to prevent data leakage across tenants.

### Authentication
- **Providers**: Email magic link (Resend, lazy-initialized) + CredentialsProvider (email/password with bcryptjs)
- **Session**: JWT strategy. `session.user.id` set in JWT callback — NEVER remove.
- **Server session**: `getCachedSession()` (from `@/lib/cached-session`) or `getSession()` (from `@/lib/get-session`) — both use React `cache()` for request-level dedup.
- **Route protection**: `middleware.ts` checks `protectedPaths` array. To protect a new route, add it there.
- **Store context**: `getCurrentStoreId()` reads `selected_store_id` cookie, falls back to first membership's store.

### API Route Pattern
All API routes use the `apiHandler` wrapper from `@/lib/api-middleware.ts`:
```typescript
// src/app/api/products/route.ts
import { apiHandler, createSuccessResponse } from '@/lib/api-middleware';

export const GET = apiHandler(
  { permission: 'products:read', requireStore: true },
  async (request: NextRequest) => {
    const storeId = new URL(request.url).searchParams.get('storeId')!;
    // ... service call ...
    return createSuccessResponse(result);
  }
);
```
- **Async params** (Next.js 16): Use `RouteContext<T>` — `const params = await context.params;`
- **Responses**: Use `createSuccessResponse()`, `createErrorResponse()`, `createdResponse()` from `api-response.ts`.

### Service Layer
Domain services in `src/lib/services/` extend `BaseService` and use the singleton pattern:
```typescript
const productService = ProductService.getInstance();
const result = await productService.getProducts(storeId, filters, page, perPage);
```
Services handle business logic; API routes handle HTTP concerns (auth, parsing, responses).

### Storefront & Theme Editor
- Customer storefront: `src/app/store/[slug]/` — SSR pages reading `storefrontConfig` from Store model.
- Subdomain routing: `middleware.ts` extracts subdomain → sets `x-store-id` header → rewrites to `/store/[slug]`.
- Theme editor: Zustand store (`appearance-editor-store.ts`) with zundo undo/redo, autosave, inspector mode.
- Storefront config types/defaults: `src/lib/storefront/` (types.ts, defaults.ts, theme-templates.ts).
- Preview: `src/components/storefront/preview-bridge.tsx` applies live CSS vars and content updates.

### UI Patterns
- **shadcn-ui**: Install via `npx shadcn@latest add <component>` (never copy manually). Config: `components.json` (New York style, Tailwind v4).
- **Styling**: Tailwind CSS + `cn()` from `@/lib/utils` + class-variance-authority.
- **Icons**: `lucide-react` + `@tabler/icons-react`.
- **Fonts**: Geist Sans + Geist Mono (root layout).
- **Client Components**: Must have `"use client"` directive.

## Testing

### Unit Tests (Vitest)
```bash
npm test                # Watch mode
npm run test:run        # Single run
npm run test:coverage   # With coverage
```
Setup: `src/test/setup.ts`, mocks in `src/test/mocks/`, utils in `src/test/utils.tsx`.

### E2E Tests (Playwright)
```bash
npm run test:e2e        # Run all
npm run test:e2e:ui     # Interactive UI mode
npm run test:e2e:debug  # Debug mode
```
Tests in `e2e/` with page objects in `e2e/page-objects/`. Auth setup: `e2e/auth.setup.ts`.

## Common Pitfalls

1. **Build fails with missing env**: `src/lib/env.ts` validates `RESEND_API_KEY`, `DATABASE_URL`, etc. at import time. Add dummy values to `.env.local`.
2. **Stale Prisma types**: Re-run `npm run prisma:generate` after any schema change.
3. **Multi-tenancy leaks**: NEVER query without `storeId` or `organizationId` filter.
4. **Singleton Prisma**: NEVER create `new PrismaClient()` outside `src/lib/prisma.ts`.
5. **Session user ID**: NEVER remove `session.user.id` assignment in auth JWT callback.
6. **Next.js 16 async params**: Route handlers receive `context.params` as a `Promise` — always `await` it.

## Pre-Commit Checklist
1. `npm run type-check` (0 errors)
2. `npm run lint` (0 errors; warnings OK)
3. `npm run build` (must succeed)
4. Verify locally with `npm run dev`

## Next.js DevTools MCP Usage

When `next-devtools-mcp` server is available, follow this workflow for Next.js 16 development:

### 1. Start Dev Server First
Always start the dev server before using Next DevTools MCP:
```bash
npm run dev
```
Wait until fully started (no errors, available at dev URL).

### 2. Initialize Once Per Session
After dev server is running, call `init` tool from `next-devtools-mcp` **once** at session start:
- Do NOT call `init` repeatedly while dev server is running and MCP is working
- After `init`, treat older Next.js training data as outdated
- Use `nextjs_docs` tool for ALL Next.js concepts

**When to call `init` again**: Only if dev server was restarted AND MCP appears to be failing.

### 3. Documentation-First with nextjs_docs
For any Next.js question (routing, data fetching, caching, Server/Client Components, auth, config):
- Use `nextjs_docs` to `search` for docs, then `get` full content
- Base all explanations and code changes on returned documentation
- Avoid answering from memory when `nextjs_docs` is available

### 4. Runtime Diagnostics with nextjs_runtime
When dev server is running, use `nextjs_runtime` to inspect actual runtime state:
- `discover_servers` → Find active Next.js dev server
- `list_tools` → See available runtime tools
- `call_tool` → Invoke runtime tools:
  - `get_errors` → Build/runtime/type errors
  - `get_logs` → Dev server logs
  - `get_page_metadata` → Routes and component metadata
  - `get_project_metadata` → Project structure and dev URL
  - `get_server_action_by_id` → Locate Server Actions in codebase

Before major refactors or debugging, inspect routes, errors, and logs with `nextjs_runtime`.

### 5. Browser Verification with browser_eval
If Playwright MCP is available via `next-devtools-mcp`, use `browser_eval` to:
- Open app in real browser at dev URL (`http://localhost:3000`)
- Navigate flows, click buttons, fill forms, capture console messages
- Take screenshots to validate visual changes

Use `nextjs_runtime` for internal diagnostics; `browser_eval` for end-to-end UX verification and visual/hydration checks.

### 6. Upgrades with upgrade_nextjs_16
When planning Next.js 16 upgrade:
- Use `upgrade_nextjs_16` **tool** to run codemods, generate guidance, surface breaking changes
- Use `upgrade-nextjs-16` **prompt** (if available) to structure migration plan
- After changes: verify with `nextjs_docs`, `nextjs_runtime` (`get_errors`, `get_logs`), and tests

### 7. Cache Components with enable_cache_components
When enabling Cache Components:
- Use `enable_cache_components` **tool** for readiness checks, config, automated error detection
- Use `enable-cache-components` **prompt** for phased migration flow
- Use Cache Components **resources** via MCP for deeper understanding:
  - `cache-components://overview`
  - `cache-components://core-mechanics`
  - `cache-components://request-apis`
  - `cache-components://cache-invalidation`
  - `cache-components://error-patterns`

Combine with `nextjs_docs` and `nextjs_runtime` for safe, concrete changes.

### 8. Authoritative Resources
For migration and fundamentals, use MCP resources as authoritative:
- `nextjs16://migration/beta-to-stable` → Breaking changes
- `nextjs16://migration/examples` → Recommended patterns
- `nextjs-fundamentals://use-client` → Client component decisions

Treat these resources plus `nextjs_docs` as **authoritative** for Next.js behavior in this repository.

## Instruction System Overview

This repository uses a comprehensive instruction system to guide Copilot:

### Instruction Files
- **Repository-wide**: This file (`.github/copilot-instructions.md`)
- **Path-specific**: `.github/instructions/*.instructions.md` (18 specialized files)
  - Next.js, React, TypeScript, testing, security, performance, etc.
  - Each applies to specific file patterns via `applyTo` frontmatter
- **Agent instructions**: `AGENT.md` (comprehensive agent guide)

### Custom Agents (25 available)
- **Planning**: Planer, task-planner, task-researcher, implementation-plan
- **Development**: expert-nextjs-developer, expert-react-frontend-engineer, typescript-mcp-expert
- **Testing**: playwright-tester, tdd-red, tdd-green, tdd-refactor
- **Quality**: se-security-reviewer, se-system-architecture-reviewer, web-design-guidelines-agent
- **DevOps**: se-gitops-ci-specialist, github-actions-expert, postgresql-dba

See `.github/agents/` for all available agents.

### Prompt Templates (20+ available)
- Implementation planning, code review, testing, optimization
- See `.github/prompts/` for all available prompts.

### Skills
- copilot-sdk, vercel-composition-patterns, vercel-react-best-practices, web-design-guidelines
- See `.github/skills/` for all available skills.

### MCP Servers (4 configured)
1. **playwright** - Browser automation (`@playwright/mcp@latest`)
2. **next-devtools** - Next.js 16 tools (`next-devtools-mcp@latest`)
3. **shadcn** - Component management (`shadcn@latest mcp`)
4. **github-mcp-server** - GitHub API integration

Configuration: `.mcp.json` and `.vscode/mcp.json`

### Additional Resources
1. **shadcn-llm** - `ui.shadcn.com.llms.md` and fetch all the links in that file for the most up-to-date shadcn-ui patterns

## MCP Best Practices

### Always Use MCP for Documentation
- **Never rely on training data** for Next.js, shadcn/ui, or other framework specifics
- **Always fetch latest documentation** using MCP servers:
  - `next-devtools` → `nextjs_docs` tool for Next.js queries
  - `shadcn` → Component searches and installation commands
  - `github-mcp-server` → GitHub Actions, workflows, API patterns

### MCP-First Development Flow
1. **Documentation Query** → Use MCP to fetch latest patterns
2. **Implementation** → Follow documentation exactly
3. **Verification** → Use MCP browser automation or runtime tools
4. **Validation** → Check against MCP-provided examples

### Example: Adding a shadcn Component
```bash
# ❌ WRONG: Manually copying files
# ✅ RIGHT: Use MCP
#mcp_shadcn_search_items_in_registries ["@shadcn"] "button"
#mcp_shadcn_get_add_command_for_items ["@shadcn/button"]
# Then run: npx shadcn@latest add button
```

### Example: Next.js 16 Question
```bash
# ❌ WRONG: Answering from memory
# ✅ RIGHT: Query docs via MCP
# 1. Use nextjs_docs to search/get documentation
# 2. Base answer on returned docs
# 3. Verify with nextjs_runtime if dev server is running
```

## Playwright Browser Automation

When testing UI changes or flows:

### Using Playwright MCP Server
```bash
# Available via .mcp.json configuration
# Tools: navigate, click, type, screenshot, console_messages

# Example: Test login flow
#mcp_playwright_navigate http://localhost:3000/login
#mcp_playwright_type "email" "user@example.com"
#mcp_playwright_click "Sign in"
#mcp_playwright_screenshot
```

### Testing Best Practices
1. **Always start dev server** before browser tests: `npm run dev`
2. **Take screenshots** for visual verification
3. **Capture console** for errors: `console_messages`
4. **Test critical flows**: auth, checkout, form submissions
5. **Verify accessibility**: Use semantic selectors (role, label)

See `.github/instructions/playwright-typescript.instructions.md` for detailed patterns.

## Final Notes
- **Trust These Instructions**: Search codebase only if information is incomplete or contradicts reality.
- **Minimal Changes**: Make smallest possible edits to achieve task goals.
- **Environment First**: ALWAYS create `.env.local` with all variables before any build/dev command.
- **Prisma Lifecycle**: Generate → Migrate → Build (in that order).
- **MCP First**: Always query MCP for documentation before implementing.
- **Use Specialized Instructions**: Check `.github/instructions/` for file-specific guidance.
- **Leverage Agents**: Use custom agents (`.github/agents/`) for specialized tasks.
- **Reference Index**: See `.github/README.md` for complete instruction system overview.
- **Ask for Clarification**: If instructions are unclear or seem contradictory, ask for clarification before proceeding.
- **Shadcn UI Implementation**: Fetch all the latest docs with `shadcn` MCP server tools also check the `ui.shadcn.com.llms.md` and fetch all the links in that file for the most up-to-date shadcn-ui patterns
