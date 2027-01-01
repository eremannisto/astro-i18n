import { describe, expect, it } from "vitest"

import { Fixtures } from "../lib/fixtures"
import { Html, Site } from "../lib/http"
import { KINDS } from "../lib/modes"

describe.each(KINDS)(
  "dots in the paths of server/prefixed %s: only an endpoint with a file extension is a file",
  (kind) => {
    const FIXTURE = "server/prefixed"

    it.each([
      ["/blog/v4.0", "/en/blog/v4.0"],
      ["/blog/v4.0/", "/en/blog/v4.0/"],
      ["/ere.pdf", "/en/ere.pdf"],
    ])("redirects %s to %s", async (path, target) => {
      const { status, location } = await Site.get(FIXTURE, kind, path)
      expect(status).toBe(302)
      expect(location).toBe(target)
    })

    it("renders a page with a dot in a locale", async () => {
      const { status, html } = await Site.get(FIXTURE, kind, "/fi/blog/v4.0")
      expect(status).toBe(200)
      expect(Html.text(html, "title")).toBe("v4.0")
    })

    it.each([
      ["/fi/ere.pdf", "ere.pdf fi"],
      ["/rss.xml", "rss.xml"],
    ])("serves the file %s", async (path, body) => {
      const { status, html } = await Site.get(FIXTURE, kind, path)
      expect(status).toBe(200)
      expect(html).toBe(body)
    })

    it("renders the 404 page for /rss.xml/, the path of a file with a slash", async () => {
      const { status, location, html } = await Site.get(FIXTURE, kind, "/rss.xml/")
      expect(status).toBe(404)
      expect(location).toBeNull()
      expect(Html.text(html, "not-found")).toBe("404")
    })
  }
)

describe("dots in the paths of a static build with trailingSlash: always", () => {
  const FIXTURE = "slash/static-always"

  it.each([
    ["about", "/fi/about/"],
    ["post", "/fi/blog/v4.0/"],
    ["file", "/fi/ere.pdf"],
  ])("links to the %s at %s", (testId, href) => {
    expect(Html.attribute(Fixtures.read(FIXTURE, "fi/index.html"), testId, "href")).toBe(href)
  })

  it.each(["fi/blog/v4.0/index.html", "fi/team/j.smith/index.html", "fi/ere.pdf", "rss.xml"])(
    "writes %s",
    (file) => {
      expect(() => Fixtures.read(FIXTURE, file)).not.toThrow()
    }
  )

  it("writes the 404 page of the integration, because the site has none", () => {
    const html = Fixtures.read(FIXTURE, "404.html")
    expect(Html.lang(html)).toBe("en")
    expect(html).toContain("<h1>404</h1>")
    expect(html).toContain("window.location.replace(")
  })

  it("gives the redirect script of the 404 page only the file routes", () => {
    const html = Fixtures.read(FIXTURE, "404.html")
    const options = [...html.matchAll(/const options = (\{.*?\});/g)].map(([, json]) =>
      JSON.parse(json)
    )
    expect(options.find((option) => "fileRoutes" in option)?.fileRoutes).toEqual([
      /^\/rss\.xml$/.source,
      /^\/([^/]+?)\/ere\.pdf$/.source,
    ])
  })
})
