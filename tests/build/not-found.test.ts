import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

import { type Fixture, Fixtures } from "../lib/fixtures"
import { Html, Site } from "../lib/http"
import { KINDS } from "../lib/modes"
import type { ServerKind } from "../lib/servers"

const ADAPTER_FIXTURES: Fixture[] = [
  "hybrid/prefixed",
  "hybrid/unprefixed",
  "server/prefixed",
  "server/unprefixed",
]

describe.each([
  ["hybrid/prefixed", false],
  ["hybrid/unprefixed", false],
  ["static/prefixed", true],
  ["static/unprefixed", true],
] as const)("404 page of the %s build", (fixture, prerendered) => {
  it(`has a 404.html file: ${prerendered}`, () => {
    expect(fs.existsSync(path.join(Fixtures.client(fixture), "404.html"))).toBe(prerendered)
  })
})

describe.each(
  ADAPTER_FIXTURES.flatMap((fixture) => KINDS.map((kind): [Fixture, ServerKind] => [fixture, kind]))
)("404 page of %s %s", (fixture, kind) => {
  it.each(["/fi/old-page", "/fi/info/old-page"])(
    "renders %s in the locale of its prefix",
    async (pathname) => {
      const { status, html } = await Site.get(fixture, kind, pathname)
      expect(status).toBe(404)
      expect(Html.text(html, "not-found")).toBe("404")
      expect(Html.lang(html)).toBe("fi")
    }
  )
})
