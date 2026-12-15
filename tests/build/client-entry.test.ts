import { gzipSync } from "node:zlib"
import { describe, expect, it } from "vitest"

import { type Fixture, Fixtures } from "../lib/fixtures"

/**
 * The upper limit of the switcher script with gzip, in bytes. In version 3.0, the script
 * was 1345 bytes with `./runtime`. In version 3.1, it is 985 bytes with `./client`.
 */
const LIMIT = 1100

/**
 * Returns the module scripts of a page. Astro puts a small bundled script in the HTML,
 * and a larger one in a file of the _astro folder.
 */
function moduleScript(fixture: Fixture, file: string): string {
  const html = Fixtures.read(fixture, file)
  const inline = [...html.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)].map(
    (match) => match[1]
  )
  const files = [...html.matchAll(/<script type="module" src="[^"]*\/(_astro\/[^"]+)">/g)].map(
    (match) => Fixtures.read(fixture, match[1])
  )
  return [...inline, ...files].join("\n")
}

describe("switcher script with @mannisto/astro-i18n/client", () => {
  const script = moduleScript("static/prefixed", "fi/index.html")

  it(`stays below ${LIMIT} bytes with gzip`, () => {
    expect(script).toContain("Locale.switch()")
    expect(gzipSync(script, { level: 9 }).length).toBeLessThan(LIMIT)
  })

  it.each([
    ["the translations", "Kaikki oikeudet pidätetään"],
    ["the error texts of t()", "translations are not configured"],
    ["the hreflang links", "x-default"],
  ])("does not contain %s", (_, text) => {
    expect(script).not.toContain(text)
  })
})

describe("switcher script with @mannisto/astro-i18n/runtime", () => {
  it("still bundles the full Locale, without the translations", () => {
    const script = moduleScript("base/hybrid-unprefixed", "fi/index.html")
    expect(script).toContain("x-default")
    expect(script).not.toContain("Kaikki oikeudet pidätetään")
  })
})
