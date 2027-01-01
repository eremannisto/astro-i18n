import fs from "node:fs"
import { describe, expect, it } from "vitest"

import { Command } from "../lib/command"
import { Fixtures } from "../lib/fixtures"

describe("serialize of @mannisto/astro-i18n/sitemap in a build", () => {
  it("gets the configuration of the integration, and removes the default locale prefix", async () => {
    const fixture = Fixtures.path("cli/sitemap")
    const { exitCode, output } = await Command.run("node_modules/.bin/astro", ["build"], {
      cwd: fixture,
    })
    expect(exitCode, output).toBe(0)
    const urls = JSON.parse(
      fs.readFileSync(Fixtures.path("cli/sitemap", "dist/sitemap-urls.json"), "utf8")
    )
    expect(urls).toEqual([
      "https://example.com/",
      "https://example.com/about/",
      "https://example.com/fi/",
      "https://example.com/fi/about/",
    ])
  })
})
