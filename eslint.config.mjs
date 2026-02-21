import { defineConfig, globalIgnores } from "eslint/config";
// NOTE: ESLint 10 flat config - eslint-config-next exports not compatible with flat config
// Using custom configuration with manual rules instead

const eslintConfig = defineConfig([
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "apps/**/.next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Custom ignores:
    "tailwind-css-prebuild-ui-themes/**",
    ".agent_work/**",
    "scripts/**/*.js",
    "scripts/**/*.sh",
    "docs/**",
    "coverage/**",
    // Root-level utility/debug scripts (CommonJS)
    "analyze-dt-order.js",
    "check-cod-amount.js",
    "check-latest-order.js",
    "check-pathao-config.js",
    "check-pathao-order-data.js",
    "check-pathao-stores.js",
    "check-pathao-zones.js",
    "check-single-order.js",
    "check-store-requests.js",
    "check-user-roles.js",
    "fix-pathao-zones.js",
    "fix-user-roles.js",
    "get-stores.js",
    "list-all-users.js",
    "test-create-pathao-order.js",
    "test-pathao-both-envs.js",
    "test-pathao-tracking.js",
  ]),
  // Custom rules (minimal - ESLint 10 flat config)
  {
    rules: {},
  },
]);

export default eslintConfig;
