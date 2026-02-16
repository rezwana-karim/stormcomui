import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Custom ignores:
    ".agent_work/**",
    "scripts/**/*.js",
    "scripts/**/*.sh",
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
  // Custom rules
  {
    rules: {
      // Allow unused variables prefixed with underscore
      "@typescript-eslint/no-unused-vars": [
        "warn",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
    },
  },
]);

export default eslintConfig;
