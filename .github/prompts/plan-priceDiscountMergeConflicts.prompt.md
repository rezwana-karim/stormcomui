## Plan: Resolve PR 196 Merge Conflicts

PR #196 (`susmoydiscount-1`) is `mergeable_state: dirty` (non-mergeable) and—based on local analysis against `origin/main` (merge-base `5cb3ce2…`)—the *actual* conflicted files are: [.gitignore](.gitignore), [package-lock.json](package-lock.json), [prisma/schema.prisma](prisma/schema.prisma), and [src/components/storefront/hero-section.tsx](src/components/storefront/hero-section.tsx). Other “overlapped” files (edited on both branches) auto-merged cleanly but still warrant review: [src/app/api/store/[slug]/orders/route.ts](src/app/api/store/[slug]/orders/route.ts) and [src/components/product-edit-form.tsx](src/components/product-edit-form.tsx). The GitHub conflicts page couldn’t be fetched programmatically (GitHub returned 404), so conflict identification was done via git’s merge analysis locally.

**Steps**
1. Sync & create a conflict-resolution commit on the PR branch
   1. Ensure working tree is clean on branch `susmoydiscount-1`.
   2. Fetch latest base: update `origin/main`.
   3. Merge `origin/main` into `susmoydiscount-1` (your chosen strategy), producing conflict markers in the 4 files above.

2. Resolve low-risk conflict: [.gitignore](.gitignore)
   1. Keep the `origin/main` content (it’s semantically identical to the PR’s content).
   2. Ensure the final file ends with a newline (the conflict is effectively caused by EOF/newline differences).

3. Resolve lockfile conflict: [package-lock.json](package-lock.json)
   1. Take `origin/main`’s `package-lock.json` as the baseline (main has a full lockfile regeneration; PR has partial edits like many `"peer": true` flags).
   2. After finishing the merge, run a fresh dependency install so the lockfile is regenerated consistently from the merged `package.json`, then commit the resulting `package-lock.json`.
   3. Avoid hand-merging lockfile hunks—this is the most common way to end up with subtly broken dependency graphs.

4. Resolve highest-risk conflict: [prisma/schema.prisma](prisma/schema.prisma)
   1. Start from `origin/main`’s schema as the baseline (main includes large platform changes like Pathao/shipping additions and other schema refactors).
   2. Re-apply PR #196’s product discount additions into that baseline:
      - In `model Product`: add discount fields (the four fields your PR introduced).
      - In `model ProductVariant`: add the same four discount fields (variant-level discount support).
   3. Reconcile `enum DiscountType` using the agreed compatibility approach:
      - Keep existing main values (`PERCENTAGE`, `FIXED`, `FREE_SHIPPING`)
      - Add PR values (`NONE`, `FIXED_AMOUNT`)
      - Ensure there is exactly one `enum DiscountType` definition after conflict cleanup (the merge will likely create duplicate enum blocks).
   4. Add follow-up implementation notes tied to this schema decision:
      - Update discount calculation logic to accept both `FIXED` and `FIXED_AMOUNT` (treat them equivalently), and keep/restore `FREE_SHIPPING` behavior where used (e.g., discount-code flow), so main functionality doesn’t regress.
   5. Decide migration strategy (recommended approach for correctness):
      - Do not rely on rewriting old “init” migration logic for enum shape if the repo already has migration history.
      - Create a new migration that (a) adds the new columns to Product/ProductVariant and (b) extends the existing Postgres enum with added values, rather than trying to “recreate” the enum.

5. Resolve UI conflict: [src/components/storefront/hero-section.tsx](src/components/storefront/hero-section.tsx)
   1. Keep PR #196’s `HeroSection` animation refactor (removal of the `mounted` state gate and usage of Tailwind `animate-in …` classes).
   2. Preserve `origin/main`’s theme-editor/preview hooks by reintroducing its `data-*` attributes into the PR version:
      - `data-section-id="hero"` on the `<section>`
      - `data-hero-title` on the `<h1>`
      - `data-hero-subtitle` on the subtitle `<p>`
      - Any similar `data-hero-*` hooks on CTA buttons if present in main
   3. Confirm parallax listener behavior remains performant (passive scroll listener, minimal dependencies) and does not reintroduce hydration mismatch patterns.

6. Review auto-merged but overlapped files for correctness (no conflict markers, but behavior changes combined)
   1. [src/app/api/store/[slug]/orders/route.ts](src/app/api/store/[slug]/orders/route.ts):
      - Ensure both sets of changes remain: main’s Pathao shipping-address fields + PR’s discount-aware line item price validation.
   2. [src/components/product-edit-form.tsx](src/components/product-edit-form.tsx):
      - Confirm the merged result includes: PR’s “new product” guard + discount UI/schema fields + main’s effect dependency adjustment, without creating refetch loops.

7. Post-merge stabilization passes (to ensure the conflict resolution didn’t compile but break runtime)
   1. Prisma: generate client and run migrations (using the repo’s current Postgres datasource) to validate the merged schema + migration chain.
   2. App validation: type-check, lint, build.
   3. Manual smoke checks:
      - Admin product edit: can load/save discount fields
      - Storefront: discounted price displays correctly (product + variant), cart totals are consistent
      - Checkout/order API: accepts discounted price and rejects tampered price
      - Hero section still renders + the `data-hero-*` hooks exist for theme tooling

**Verification**
- Run the repo’s standard validation pipeline after the merge commit is created: dependency install, Prisma generate + migrate, then `type-check`, `lint`, and `build` (in that order).
- Confirm PR GitHub mergeability flips from `dirty` to mergeable and that the diff no longer contains conflict markers.

**Decisions**
- Git integration: merge `origin/main` into `susmoydiscount-1` (not rebase).
- Lockfile: take main’s `package-lock.json`, then regenerate via install.
- Prisma `DiscountType`: compatibility union (keep legacy values; add `NONE` + `FIXED_AMOUNT`) to avoid breaking existing data and main-branch discount-code behavior while still supporting PR’s product/variant discount work.
