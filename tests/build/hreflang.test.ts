import { describe, expect, it } from "vitest"

import { Fixtures } from "../lib/fixtures"
import { Html, Site } from "../lib/http"

describe("hreflang of a locale and of a page", () => {
  it("uses the hreflang of the locale in the links and in the lang attribute", async () => {
    const { html } = await Site.get("options/server-prefixed", "build", "/en/about")
    expect(Html.hreflang(html)).toEqual(["en-GB /en/about", "fi /fi/about", "x-default /en/about"])
    expect(html).toContain('<html lang="en-GB">')
  })

  it("links x-default of the home page to the root, which detects the language", async () => {
    const { html } = await Site.get("options/server-prefixed", "build", "/fi/")
    expect(Html.hreflang(html)).toEqual(["en-GB /en/", "fi /fi/", "x-default /"])
  })

  it("links only to the locales of a page that does not exist in all locales", async () => {
    const { html } = await Site.get("options/server-prefixed", "build", "/fi/news")
    expect(Html.hreflang(html)).toEqual(["fi /fi/news"])
  })

  it("links only to the locales of the page in a static build", () => {
    const html = Fixtures.read("options/static-prefixed", "fi/news/index.html")
    expect(Html.hreflang(html)).toEqual(["fi /fi/news/"])
  })
})
