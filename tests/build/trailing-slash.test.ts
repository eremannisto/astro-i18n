import { describe, expect, it } from "vitest"

import { Fixtures } from "../lib/fixtures"
import { Html, Site } from "../lib/http"

describe("trailingSlash: never with prefixDefaultLocale: false", () => {
  const FIXTURE = "slash/server-unprefixed"

  it.each([
    ["/", "Home"],
    ["/fi", "Etusivu"],
    ["/about", "About"],
  ])("renders %s", async (path, title) => {
    const { status, html } = await Site.get(FIXTURE, "build", path)
    expect(status).toBe(200)
    expect(Html.text(html, "title")).toBe(title)
  })

  it("makes links without the slash at the end", async () => {
    const { html } = await Site.get(FIXTURE, "build", "/fi")
    expect(Html.attribute(html, "home", "href")).toBe("/fi")
    expect(Html.attribute(html, "about", "href")).toBe("/fi/about")
  })
})

describe("trailingSlash: never with prefixDefaultLocale: true", () => {
  it("makes links without the slash at the end in a static build", () => {
    const html = Fixtures.read("slash/static-prefixed", "en/index.html")
    expect(Html.attribute(html, "home", "href")).toBe("/en")
    expect(Html.attribute(html, "about", "href")).toBe("/en/about")
  })
})
