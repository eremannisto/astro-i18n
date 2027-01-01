import { describe, expect, it } from "vitest"

import { Fixtures } from "../lib/fixtures"
import { Html, Site } from "../lib/http"

describe("base with prefixDefaultLocale: true", () => {
  const FIXTURE = "base/server-prefixed"

  it.each([
    ["/docs/", undefined, "/docs/en/"],
    ["/docs/about", undefined, "/docs/en/about"],
    ["/docs/about", "fi", "/docs/fi/about"],
  ])("redirects %s with the cookie locale %s to %s", async (path, locale, target) => {
    const { status, location } = await Site.get(FIXTURE, "build", path, locale)
    expect(status).toBe(302)
    expect(location).toBe(target)
  })

  it.each([
    ["/docs/en/", "Home"],
    ["/docs/fi/about", "Tietoa"],
    ["/docs/privacy", "Privacy"],
  ])("renders %s", async (path, title) => {
    const { status, html } = await Site.get(FIXTURE, "build", path)
    expect(status).toBe(200)
    expect(Html.text(html, "title")).toBe(title)
  })

  it("renders the 404 page for a locale path without a page", async () => {
    const { status, html } = await Site.get(FIXTURE, "build", "/docs/fi/banana")
    expect(status).toBe(404)
    expect(Html.text(html, "not-found")).toBe("404")
  })

  it("adds the base to links and hreflang links", async () => {
    const { html } = await Site.get(FIXTURE, "build", "/docs/fi/")
    expect(Html.attribute(html, "about", "href")).toBe("/docs/fi/about")
    expect(Html.hreflang(html)).toEqual([
      "en https://example.com/docs/en/",
      "fi https://example.com/docs/fi/",
      "x-default https://example.com/docs/en/",
    ])
  })

  it("adds the base to the links of a static build", () => {
    const html = Fixtures.read("base/static-prefixed", "fi/index.html")
    expect(Html.attribute(html, "about", "href")).toBe("/docs/fi/about")
    expect(Html.hreflang(html)).toEqual([
      "en https://example.com/docs/en/",
      "fi https://example.com/docs/fi/",
      "x-default https://example.com/docs/en/",
    ])
  })
})

describe("base with prefixDefaultLocale: false", () => {
  const FIXTURE = "base/hybrid-unprefixed"

  it.each([
    ["/docs/", "Home"],
    ["/docs/about", "About"],
    ["/docs/fi/about", "Tietoa"],
    ["/docs/privacy", "Privacy"],
  ])("renders %s", async (path, title) => {
    const { status, html } = await Site.get(FIXTURE, "build", path)
    expect(status).toBe(200)
    expect(Html.text(html, "title")).toBe(title)
  })

  it.each(["/docs/en/about", "/docs/banana", "/docs/fi/banana"])(
    "renders the 404 page for %s",
    async (path) => {
      const { status, html } = await Site.get(FIXTURE, "build", path)
      expect(status).toBe(404)
      expect(Html.text(html, "not-found")).toBe("404")
    }
  )

  it.each([
    ["/docs/", "/docs/about"],
    ["/docs/fi/", "/docs/fi/about"],
  ])("adds the base to the links of %s", async (path, about) => {
    const { html } = await Site.get(FIXTURE, "build", path)
    expect(Html.attribute(html, "about", "href")).toBe(about)
  })
})
