import astro from "astro/package.json" with { type: "json" }
import { describe, expect, it } from "vitest"

import { Html, Site } from "../lib/http"

const ASTRO_6 = astro.version.startsWith("6.")

describe.each([
  ["slash/server-always", "build"],
  ["slash/server-always", "dev"],
] as const)(
  "trailingSlash: always in %s %s, with a prefix for each locale: a path with a dot gets the slash",
  (fixture, kind) => {
    it.each([
      ["/fi/blog/v4.0", "/fi/blog/v4.0/"],
      ["/en/blog/v4.0", "/en/blog/v4.0/"],
      ["/fi/posts/v4.0", "/fi/posts/v4.0/"],
      ["/changelog/v1.2", "/changelog/v1.2/"],
      ["/fi/blog/v4.0?page=2", "/fi/blog/v4.0/?page=2"],
    ])("redirects the page %s to %s with a 301", async (path, target) => {
      const { status, location } = await Site.get(fixture, kind, path)
      expect(status).toBe(301)
      expect(new URL(String(location), "http://localhost").pathname).toBe(target.split("?")[0])
      expect(String(location)).toContain(target)
    })

    it("redirects a POST request with a 308", async () => {
      const { status, location } = await Site.request(fixture, kind, "/fi/blog/v4.0", {
        method: "POST",
        headers: { origin: new URL(Site.url(fixture, kind, "/")).origin },
      })
      expect(status).toBe(308)
      expect(String(location)).toContain("/fi/blog/v4.0/")
    })

    it.each([
      ["/fi/blog/v4.0/", "v4.0"],
      ["/fi/posts/v4.0/", "v4.0"],
      ["/changelog/v1.2/", "v1.2"],
    ])("renders %s", async (path, title) => {
      const { status, html } = await Site.get(fixture, kind, path)
      expect(status).toBe(200)
      expect(Html.text(html, "title")).toBe(title)
    })

    it.skipIf(ASTRO_6)("serves the file /fi/ere.pdf without a redirect", async () => {
      const { status, html } = await Site.get(fixture, kind, "/fi/ere.pdf")
      expect(status).toBe(200)
      expect(html).toBe("ere.pdf fi")
    })

    it.each([
      ["/blog/v4.0", "/en/blog/v4.0/"],
      ["/ere.pdf", "/en/ere.pdf"],
    ])("sends %s without a prefix to %s in one redirect", async (path, target) => {
      const { status, location } = await Site.get(fixture, kind, path)
      expect(status).toBe(302)
      expect(location).toBe(target)
    })

    it("renders the 404 page for a path with a dot and no page", async () => {
      const { status, html } = await Site.get(fixture, kind, "/fi/missing.txt")
      expect(status).toBe(404)
      expect(Html.text(html, "not-found")).toBe("404")
    })
  }
)

describe("trailingSlash: always in slash/hybrid-always build, without a default locale prefix", () => {
  const FIXTURE = "slash/hybrid-always"

  it.each([
    ["/fi/live/v4.0", "/fi/live/v4.0/"],
    ["/live/v4.0", "/live/v4.0/"],
    ["/changelog/v1.2", "/changelog/v1.2/"],
  ])("redirects the on-demand page %s to %s with a 301", async (path, target) => {
    const { status, location } = await Site.get(FIXTURE, "build", path)
    expect(status).toBe(301)
    expect(String(location)).toContain(target)
  })

  it("redirects a POST request with a 308", async () => {
    const { status } = await Site.request(FIXTURE, "build", "/live/v4.0", {
      method: "POST",
      headers: { origin: new URL(Site.url(FIXTURE, "build", "/")).origin },
    })
    expect(status).toBe(308)
  })

  it.each([
    ["/live/v4.0/", "live v4.0", "/live/v4.0/"],
    ["/fi/live/v4.0/", "live v4.0", "/fi/live/v4.0/"],
    ["/blog/v4.0/", "v4.0", "/blog/v4.0/"],
    ["/changelog/v1.2/", "v1.2", undefined],
  ])("renders %s", async (path, title, publicPath) => {
    const { status, html } = await Site.get(FIXTURE, "build", path)
    expect(status).toBe(200)
    expect(Html.text(html, "title")).toBe(title)
    if (publicPath) expect(Html.text(html, "path")).toBe(publicPath)
  })

  it.skipIf(ASTRO_6).each(["/ere.pdf", "/fi/ere.pdf"])(
    "serves the file %s without a redirect",
    async (path) => {
      const { status, location } = await Site.get(FIXTURE, "build", path)
      expect(status).toBe(200)
      expect(location).toBeNull()
    }
  )
})
