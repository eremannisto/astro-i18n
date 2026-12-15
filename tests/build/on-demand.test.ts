import { describe, expect, it } from "vitest"

import { Html, Site } from "../lib/http"
import { KINDS } from "../lib/modes"

const SERVER = "server/unprefixed"

// A page that renders on demand gets the rewrite of the middleware in build and in dev
describe.each(KINDS)("prefixDefaultLocale: false, pages on demand, server %s", (kind) => {
  it("keeps the query when it rewrites a path without a prefix", async () => {
    const { status, html } = await Site.get(SERVER, kind, "/about?id=12")
    expect(status).toBe(200)
    expect(Html.text(html, "query")).toBe("?id=12")
  })

  it.each(["/restricted", "/missing"])(
    "renders the 404 page for %s, a page that answers with a 404",
    async (path) => {
      const { status, html } = await Site.get(SERVER, kind, path)
      expect(status).toBe(404)
      expect(Html.text(html, "not-found")).toBe("404")
    }
  )
})
