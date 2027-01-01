import { defineConfig } from "@playwright/test"

import type { Fixture } from "./tests/lib/fixtures"
import { freePorts } from "./tests/lib/port"
import { type ServerKind, Servers } from "./tests/lib/servers"

type Site = {
  name: string
  fixture: Fixture
  kind: ServerKind
  testMatch: string[]
  use?: Record<string, string>
}

/**
 * The sites of the browser tests. Each project starts only the server of its site.
 */
const SITES: Site[] = [
  {
    name: "static-prefixed",
    fixture: "static/prefixed",
    kind: "build",
    testMatch: [
      "root-detection.test.ts",
      "not-found-redirect.test.ts",
      "cookie-script.test.ts",
      "switcher.test.ts",
    ],
  },
  {
    name: "base-static-prefixed",
    fixture: "base/static-prefixed",
    kind: "build",
    testMatch: ["base-prefixed.test.ts"],
  },
  {
    name: "base-hybrid-unprefixed",
    fixture: "base/hybrid-unprefixed",
    kind: "build",
    testMatch: ["base-unprefixed.test.ts"],
  },
  {
    name: "slash-static-prefixed",
    fixture: "slash/static-prefixed",
    kind: "build",
    testMatch: ["trailing-slash.test.ts"],
  },
  {
    name: "slash-static-always",
    fixture: "slash/static-always",
    kind: "build",
    testMatch: ["dots.test.ts"],
  },
  {
    name: "options-static-prefixed",
    fixture: "options/static-prefixed",
    kind: "build",
    testMatch: ["detection.test.ts"],
  },
  // In dev, the middleware and the injected routes redirect a static site, also at the root
  {
    name: "base-static-prefixed-dev",
    fixture: "base/static-prefixed",
    kind: "dev",
    testMatch: ["dev-redirect.test.ts"],
    use: { root: "/docs/", home: "/docs/en/" },
  },
  {
    name: "slash-static-prefixed-dev",
    fixture: "slash/static-prefixed",
    kind: "dev",
    testMatch: ["dev-redirect.test.ts"],
    use: { root: "/", home: "/en" },
  },
]

const ports = await freePorts("ASTRO_I18N_E2E_PORTS", SITES.length)

export default defineConfig({
  testDir: "./tests/e2e",
  outputDir: "./tests/e2e/results",
  globalSetup: "./tests/lib/e2e-setup.ts",
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : [["list"]],
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  use: { trace: "retain-on-failure" },
  projects: SITES.map((site, index) => {
    const port = ports[index]
    const { command, args, cwd, env } = Servers.command(site.fixture, site.kind, port)
    return {
      name: site.name,
      testMatch: site.testMatch,
      use: { baseURL: `http://localhost:${port}`, ...site.use },
      webServer: {
        command: [command, ...args].join(" "),
        cwd,
        port,
        env,
        timeout: 120_000,
        reuseExistingServer: false,
      },
    }
  }),
})
