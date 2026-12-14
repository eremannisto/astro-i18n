import { defineConfig } from "tsdown"

export default defineConfig({
  entry: {
    index: "src/index.ts",
    runtime: "src/lib/locale.ts",
    middleware: "src/middleware.ts",
    "routes/detect": "src/routes/detect.ts",
  },
  format: ["esm"],
  target: "esnext",
  fixedExtension: false,
  dts: true,
  clean: true,
  deps: {
    neverBundle: ["astro", "astro/middleware", "vite", "virtual:astro-i18n/config"],
  },
})
