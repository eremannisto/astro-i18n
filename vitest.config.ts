import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    environment: "node",
    restoreMocks: true,
    unstubEnvs: true,
    unstubGlobals: true,
    coverage: {
      provider: "v8",
      include: ["src/**"],
      // The build and e2e tests cover the components. The coverage tool cannot parse .astro files.
      exclude: ["src/**/*.astro"],
      thresholds: { statements: 99.5, branches: 98.5, functions: 100, lines: 99.5 },
    },
    projects: [
      { extends: true, test: { name: "unit", include: ["tests/unit/**/*.test.ts"] } },
      {
        extends: true,
        test: {
          name: "types",
          include: [],
          typecheck: { enabled: true, only: true, include: ["tests/types/*.test-d.ts"] },
        },
      },
      {
        extends: true,
        test: {
          name: "types-strict",
          include: [],
          typecheck: {
            enabled: true,
            only: true,
            include: ["tests/types/strict/*.test-d.ts"],
            tsconfig: "tests/types/strict/tsconfig.json",
          },
        },
      },
      {
        extends: true,
        test: {
          name: "types-loose",
          include: [],
          typecheck: {
            enabled: true,
            only: true,
            include: ["tests/types/loose/*.test-d.ts"],
            tsconfig: "tests/types/loose/tsconfig.json",
          },
        },
      },
      {
        extends: true,
        test: {
          name: "build",
          include: ["tests/build/**/*.test.ts"],
          globalSetup: ["tests/lib/build-setup.ts"],
          testTimeout: 30_000,
        },
      },
      {
        extends: true,
        test: { name: "package", include: ["tests/package/**/*.test.ts"], testTimeout: 180_000 },
      },
    ],
  },
})
