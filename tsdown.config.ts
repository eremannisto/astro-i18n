import { defineConfig } from "tsdown"

export default defineConfig({
  entry: {
    index: "src/index.ts",
    runtime: "src/lib/locale.ts",
    client: "src/lib/client.ts",
    sitemap: "src/sitemap.ts",
    "internal/middleware": "src/middleware.ts",
    "internal/detect": "src/routes/detect.ts",
  },
  format: ["esm"],
  target: "esnext",
  fixedExtension: false,
  dts: true,
  clean: true,
  publint: true,
  attw: {
    profile: "esm-only",
    // attw cannot resolve .astro files: the fallback route and the components
    ignoreRules: ["no-resolution", "internal-resolution-error"],
  },
  deps: {
    neverBundle: ["astro", "astro/middleware", "vite", "virtual:astro-i18n/config"],
  },
})
