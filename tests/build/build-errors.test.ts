import path from "node:path"
import { describe, expect, it } from "vitest"

import { Command } from "../lib/command"
import { Fixtures } from "../lib/fixtures"
import { Files } from "../lib/unit"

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

  it("stops the build with an error when a locale has the hreflang field of version 3", async () => {
    const { exitCode, output } = await Command.run("node_modules/.bin/astro", ["build"], {
      cwd: Fixtures.path("cli/hreflang-field"),
    })
    expect(exitCode).not.toBe(0)
    expect(output).toContain(
      '@mannisto/astro-i18n Locale "en" has the field "hreflang". Version 4 renamed it to "lang".'
    )
  })

  it("stops the build with an error when LocaleHreflang has no site", async () => {
    const { exitCode, output } = await Command.run("node_modules/.bin/astro", ["build"], {
      cwd: Fixtures.path("cli/hreflang-site"),
    })
    expect(exitCode).not.toBe(0)
    expect(output).toContain(
      "@mannisto/astro-i18n Locale.hreflang() needs the Astro site option, because hreflang " +
        'links must be absolute URLs. Set site in astro.config, for example site: "https://example.com".'
    )
    expect(output).not.toContain("localhost:4321/en/")
  })

  it("stops the build with an error when a locale code is not a BCP 47 language tag", async () => {
    const { exitCode, output } = await Command.run("node_modules/.bin/astro", ["build"], {
      cwd: Fixtures.path("cli/invalid-code"),
    })
    expect(exitCode).not.toBe(0)
    expect(output).toContain(
      '@mannisto/astro-i18n Locale code "kids" is not a valid BCP 47 language tag.'
    )
  })

  it("stops the build with an error when the folder of the translations option does not exist", async () => {
    const folder = path.join(Files.folder(), "missing")
    const { exitCode, output } = await Command.run("node_modules/.bin/astro", ["build"], {
      cwd: Fixtures.path("cli/reload"),
      env: { I18N_TRANSLATIONS: folder },
    })
    expect(exitCode).not.toBe(0)
    expect(output).toContain(
      `@mannisto/astro-i18n The translations folder ${folder} does not exist.`
    )
  })
})
