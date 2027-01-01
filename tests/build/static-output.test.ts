import fs from "node:fs"
import { describe, expect, it } from "vitest"

import { Fixtures } from "../lib/fixtures"
import { Html } from "../lib/http"

describe("static build with prefixDefaultLocale: false", () => {
  const FIXTURE = "static/unprefixed"

  it.each([
    ["index.html", "title", "Home"],
    ["about/index.html", "title", "About"],
    ["info/contact/index.html", "contact", "Contact"],
    ["fi/index.html", "title", "Etusivu"],
    ["fi/about/index.html", "title", "Tietoa"],
    ["privacy/index.html", "title", "Privacy"],
  ])("writes %s with the %s %s", (file, testId, text) => {
    expect(Html.text(Fixtures.read(FIXTURE, file), testId)).toBe(text)
  })

  it("moves the pages of the default locale out of the en folder", () => {
    expect(fs.existsSync(Fixtures.path(FIXTURE, "dist/en"))).toBe(false)
  })
})

describe("static build with prefixDefaultLocale: true", () => {
  const FIXTURE = "static/prefixed"

  it.each([
    ["en/index.html", "Home"],
    ["en/about/index.html", "About"],
    ["fi/about/index.html", "Tietoa"],
    ["privacy/index.html", "Privacy"],
  ])("writes %s with the title %s", (file, title) => {
    expect(Html.text(Fixtures.read(FIXTURE, file), "title")).toBe(title)
  })

  it("renders the links and the hreflang links at build time", () => {
    const html = Fixtures.read(FIXTURE, "fi/index.html")
    expect(Html.attribute(html, "about", "href")).toBe("/fi/about")
    expect(Html.hreflang(html)).toEqual([
      "en https://example.com/en/",
      "fi https://example.com/fi/",
      "x-default https://example.com/en/",
    ])
  })
})
