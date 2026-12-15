import { describe, expect, it } from "vitest"

import { Command } from "../lib/command"
import { Fixtures } from "../lib/fixtures"

describe("build errors", () => {
  it("stops the build with an error when two pages have the same URL", async () => {
    const { exitCode, output } = await Command.run("node_modules/.bin/astro", ["build"], {
      cwd: Fixtures.path("cli/move-conflict"),
    })
    expect(exitCode).not.toBe(0)
    expect(output).toContain(
      "@mannisto/astro-i18n Cannot move en/about/index.html to about/index.html: " +
        "the file already exists. Two pages have the same URL."
    )
  })
})
