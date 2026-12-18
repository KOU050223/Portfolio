import { resolve } from "node:path";
import { defineConfig } from "vite-plus";

export default defineConfig({
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "./src"),
    },
  },
  test: {
    environment: "node",
    globals: true,
    coverage: {
      provider: "v8",
      include: ["src/lib/**/*.ts", "src/data/**/*.ts"],
      exclude: ["src/**/__tests__/**", "**/*.d.ts"],
    },
  },
  staged: {
    "*": "env TSRS_LINT_RUN_EXTERNAL_CODE=1 vp check --fix --no-error-on-unmatched-pattern",
  },
  fmt: {
    ignorePatterns: ["node_modules", ".astro", "dist", "public", "coverage", ".wrangler"],
  },
  lint: {
    plugins: ["typescript", "unicorn"],
    categories: {
      correctness: "error",
      suspicious: "warn",
    },
    rules: {
      "no-unused-vars": "error",
      "no-console": "warn",
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-unused-vars": "error",
      "vite-plus/prefer-vite-plus-imports": "error",
    },
    env: {
      builtin: true,
      browser: true,
      es2021: true,
      node: true,
    },
    ignorePatterns: ["node_modules", ".astro", "dist", "public", "coverage", ".wrangler"],
    options: {
      typeAware: true,
      typeCheck: true,
    },
    jsPlugins: [
      {
        name: "vite-plus",
        specifier: "vite-plus/oxlint-plugin",
      },
    ],
  },
});
