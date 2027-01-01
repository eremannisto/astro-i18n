import fs from "node:fs"
import { describe, expect, it } from "vitest"

import { Command } from "../lib/command"
import { Fixtures } from "../lib/fixtures"

describe("build with the DEV variable in the environment", () => {
  it("writes the 404 page with the redirect script, not a redirect page", async () => {
    const { exitCode, output } = await Command.run("node_modules/.bin/astro", ["build"], {
      cwd: Fixtures.path("cli/dev-variable"),
      env: { DEV: "1" },
    })
    expect(exitCode, output).toBe(0)
    const page = fs.readFileSync(Fixtures.path("cli/dev-variable", "dist/404.html"), "utf8")
    expect(page).toContain("<h1>404</h1>")
    expect(page).toContain("window.location.replace(")
    expect(page).not.toContain("Redirecting")
  })
})
