import { describe, expect, it } from "vitest"

import { Fixtures } from "../lib/fixtures"
import { Html, Site } from "../lib/http"

describe("plural forms and formatters", () => {
  it.each([
    ["/en/", "3 items", "1,234.5"],
    ["/fi/", "3 kohdetta", "1 234,5"],
  ])("render %s on the server with %s and %s", async (path, items, number) => {
    const { html } = await Site.get("options/server-prefixed", "build", path)
    expect(Html.text(html, "items")).toBe(items)
    expect(Html.text(html, "number")).toBe(number)
  })

  it("render at build time", () => {
    const html = Fixtures.read("options/static-prefixed", "fi/index.html")
    expect(Html.text(html, "items")).toBe("3 kohdetta")
  })
})
