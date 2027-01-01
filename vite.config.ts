import cloudflare from "@cloudflare/oxlint-config/vite-plus";
import { defineConfig } from "vite-plus";

// `vp pack` runs in the packages that export `src/api` as `./api`. Dependencies
// are bundled. Wrangler builds the `functions` folders.
const api = {
  entry: { "api/index": "src/api/index.ts" },
  format: "esm",
  platform: "neutral",
  target: "esnext",
  sourcemap: true,
  clean: false,
} as const;

export default defineConfig({
  pack: [
    {
      ...api,
      outDir: "dist/src",
      dts: false,
      deps: {
        alwaysBundle: [/./],
        // vercel-og copies these next to the output.
        neverBundle: [/\.(bin|wasm)(\?module)?$/],
        onlyBundle: false,
      },
      inputOptions: {
        makeAbsoluteExternalsRelative: false,
        resolve: {
          mainFields: ["module", "browser", "main"],
          conditionNames: ["workerd", "import", "module", "default"],
        },
      },
    },
    {
      ...api,
      outDir: "dist/types",
      dts: { dtsOnly: true, sourcemap: true },
      deps: { neverBundle: true },
    },
  ],
  fmt: {
    printWidth: 80,
    ignorePatterns: [
      // Reformatting it would conflict with #73.
      ".github/workflows/semgrep.yml",
      // `changeset version` writes code blocks that Oxfmt formats differently.
      "**/CHANGELOG.md",
    ],
    sortImports: { newlinesBetween: false },
    // The Oxfmt key order would rewrite every published package.json.
    sortPackageJson: false,
  },
  lint: {
    extends: [cloudflare],
    env: cloudflare.env,
    // Oxlint reserves the name `unicorn` for its own version of the plugin,
    // which does not have `expiring-todo-comments`.
    jsPlugins: [
      { name: "unicorn-js", specifier: "eslint-plugin-unicorn" },
      { name: "vite-plus", specifier: "vite-plus/oxlint-plugin" },
    ],
    ignorePatterns: [
      ...cloudflare.ignorePatterns,
      "**/_worker.js/**",
      "**/dist/**",
    ],
    options: { typeAware: true, typeCheck: true },
    rules: {
      "vite-plus/prefer-vite-plus-imports": "error",

      // Style only.
      "eslint/curly": "off",
      "quality/no-conditional-empty-object-spread": "off",
      "typescript/array-type": "off",
      "unicorn/catch-error-name": "off",
      "unicorn/no-useless-spread": "off",
      "unicorn/prefer-string-raw": "off",
      "unicorn/prefer-string-replace-all": "off",

      // Plugin types mirror `PagesPluginFunction`, which uses
      // `Record<string, unknown>` data.
      "quality/no-unsafe-dictionary-type": "off",

      // JSON responses, tokens and bindings are untyped.
      "typescript/no-unsafe-argument": "off",
      "typescript/no-unsafe-assignment": "off",
      "typescript/no-unsafe-call": "off",
      "typescript/no-unsafe-member-access": "off",
      "typescript/no-unsafe-return": "off",
      "typescript/no-unsafe-type-assertion": "off",

      // `json<T>()` takes its type from the assertion, so it is needed.
      "typescript/no-unnecessary-type-assertion": "off",

      // Rules this project already enforced that are not in the preset.
      "eslint/no-constant-condition": ["error", { checkLoops: "all" }],
      "eslint/no-inner-declarations": "error",
      "eslint/no-template-curly-in-string": "error",
      "eslint/prefer-rest-params": "error",
      "eslint/prefer-spread": "error",
      "typescript/no-namespace": "error",
      // `ban-types` also reported `{}` inside intersections such as `T & {}`.
      "typescript/no-restricted-types": [
        "error",
        {
          types: {
            "{}": "Use `object`, `unknown` or `Record<string, never>`.",
          },
        },
      ],
      "typescript/no-this-alias": "error",
      "typescript/no-var-requires": "error",
      "unicorn-js/expiring-todo-comments": "error",
    },
    overrides: [
      {
        // Rules this project already enforced that the preset turns off or
        // loosens for TypeScript files or tests.
        files: ["**/*"],
        rules: {
          "eslint/no-class-assign": "error",
          "eslint/no-unused-vars": [
            "error",
            // Oxlint ignores names that start with `_` unless these are set.
            { argsIgnorePattern: "^$", varsIgnorePattern: "^$" },
          ],
          "typescript/no-explicit-any": "error",
        },
      },
      {
        // Errors from later handlers must not turn into a login redirect, so
        // `next()` is returned from the `try` block without `await`.
        files: ["packages/cloudflare-access/functions/_middleware.ts"],
        rules: { "typescript/return-await": "off" },
      },
      {
        // Bindings are traced through proxies.
        files: ["packages/honeycomb/functions/_middleware.ts"],
        rules: {
          "quality/no-reflect-apply": "off",
          "quality/no-reflect-get": "off",
        },
      },
    ],
  },
});
