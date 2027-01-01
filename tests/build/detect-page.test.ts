import { describe, expect, it } from "vitest"

import { Fixtures } from "../lib/fixtures"
import { Html } from "../lib/http"

describe("root detection page of a static build", () => {
  it("has the language of the default locale, a title and links without JavaScript", () => {
    const html = Fixtures.read("static/prefixed", "index.html")
    expect(html).toContain('<html lang="en">')
    expect(html).toContain("<title>English, Suomi</title>")
    expect(html).toContain('<a href="/en/" hreflang="en" lang="en">English</a>')
    expect(html).toContain('<a href="/fi/" hreflang="fi" lang="fi">Suomi</a>')
  })

  it("has hreflang links with the site option, and x-default to the default locale", () => {
    expect(Html.hreflang(Fixtures.read("static/prefixed", "index.html"))).toEqual([
      "en https://example.com/en/",
      "fi https://example.com/fi/",
      "x-default https://example.com/en/",
    ])
  })

  it("has x-default to itself with header detection", () => {
    const html = Fixtures.read("options/static-prefixed", "index.html")
    expect(html).toContain('<html lang="en-GB">')
    expect(Html.hreflang(html)).toEqual([
      "en-GB https://example.com/en/",
      "fi https://example.com/fi/",
      "x-default https://example.com/",
    ])
  })
})
