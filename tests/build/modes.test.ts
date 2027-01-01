import { describe, expect, it } from "vitest"

import { COOKIE_AGE } from "../../src/constants"
import type { Fixture } from "../lib/fixtures"
import { Html, Site } from "../lib/http"
import { KINDS } from "../lib/modes"
import type { ServerKind } from "../lib/servers"

// These checks run on each output (static, hybrid and server) in dev and in the build.
// Each output uses a different code path, and most bugs occurred where two of them meet.

/**
 * Returns each fixture with each server kind, as rows for `describe.each`.
 */
function servers(fixtures: Fixture[]): [Fixture, ServerKind][] {
  return fixtures.flatMap((fixture) => KINDS.map((kind): [Fixture, ServerKind] => [fixture, kind]))
}

/**
 * The marker of the client redirect, in the root page and the 404 page of a static build.
 */
const CLIENT_REDIRECT = "window.location.replace("

describe.each(servers(["static/unprefixed", "hybrid/unprefixed", "server/unprefixed"]))(
  "prefixDefaultLocale: false, %s %s",
  (fixture, kind) => {
    it.each([
      ["/", undefined, "title", "Home"],
      ["/", "fi", "title", "Home"],
      ["/?id=12", undefined, "title", "Home"],
      ["/about", undefined, "title", "About"],
      ["/about", "fi", "title", "About"],
      ["/about", undefined, "copyright", "All rights reserved"],
      ["/fi/", undefined, "title", "Etusivu"],
      ["/fi/about", undefined, "title", "Tietoa"],
      ["/fi/about", undefined, "copyright", "Kaikki oikeudet pidätetään"],
      ["/info/contact", undefined, "contact", "Contact"],
      ["/fi/info/contact", undefined, "contact", "Contact"],
      ["/privacy", undefined, "title", "Privacy"],
      ["/privacy", undefined, "hreflang", "0"],
    ])("renders %s with the cookie %s and the %s %s", async (path, locale, testId, text) => {
      const { status, location, html } = await Site.get(fixture, kind, path, locale)
      expect(status).toBe(200)
      expect(location).toBeNull()
      expect(Html.text(html, testId)).toBe(text)
    })

    it.each([
      ["/about", "/about"],
      ["/fi/about", "/fi/about"],
    ])(
      "gives %s the public path %s, with a slash for a prerendered page",
      async (path, publicPath) => {
        const { html } = await Site.get(fixture, kind, path)
        const slash = fixture === "static/unprefixed" ? "/" : ""
        expect(Html.text(html, "path")).toBe(publicPath + slash)
      }
    )

    it.each(["/about", "/about/", "/fi/about", "/fi/about/"])(
      "renders on %s the hreflang links in the form of the public path",
      async (path) => {
        const { html } = await Site.get(fixture, kind, path)
        const end = fixture === "static/unprefixed" ? "/" : path.endsWith("/") ? "/" : ""
        expect(Html.hreflang(html)).toEqual([
          `en https://example.com/about${end}`,
          `fi https://example.com/fi/about${end}`,
          `x-default https://example.com/about${end}`,
        ])
      }
    )

    it.each(["/en/", "/en/about", "/de/about", "/banana", "/fi/banana"])(
      "renders the 404 page for %s",
      async (path) => {
        const { status, location, html } = await Site.get(fixture, kind, path)
        expect(status).toBe(404)
        expect(location).toBeNull()
        expect(Html.text(html, "not-found")).toBe("404")
      }
    )

    it.each([
      ["/", "/", "/about"],
      ["/fi/", "/fi/", "/fi/about"],
    ])("links from %s to %s and %s", async (path, home, about) => {
      const { html } = await Site.get(fixture, kind, path)
      expect(Html.attribute(html, "home", "href")).toBe(home)
      expect(Html.attribute(html, "about", "href")).toBe(about)
    })

    it.each(["/privacy", "/fi/banana"])(
      "renders no hreflang links on %s, a page outside the [locale] folder or the 404 page",
      async (path) => {
        const { html } = await Site.get(fixture, kind, path)
        expect(Html.hreflang(html)).toEqual([])
      }
    )

    it.each(["/", "/fi/"])("renders hreflang links on %s", async (path) => {
      const { html } = await Site.get(fixture, kind, path)
      expect(Html.hreflang(html)).toEqual([
        "en https://example.com/",
        "fi https://example.com/fi/",
        "x-default https://example.com/",
      ])
    })
  }
)

describe.each(servers(["static/prefixed", "hybrid/prefixed", "server/prefixed"]))(
  "prefixDefaultLocale: true, %s %s",
  (fixture, kind) => {
    it.each([
      ["/en/", "Home"],
      ["/fi/", "Etusivu"],
      ["/en/about", "About"],
      ["/fi/about", "Tietoa"],
      ["/privacy", "Privacy"],
    ])("renders %s with the title %s", async (path, title) => {
      const { status, location, html } = await Site.get(fixture, kind, path)
      expect(status).toBe(200)
      expect(location).toBeNull()
      expect(Html.text(html, "title")).toBe(title)
    })

    it.each([
      ["/en/about", "All rights reserved"],
      ["/fi/about", "Kaikki oikeudet pidätetään"],
    ])("renders %s with the translations of its locale", async (path, copyright) => {
      const { html } = await Site.get(fixture, kind, path)
      expect(Html.text(html, "copyright")).toBe(copyright)
    })

    it.each(["/en/banana", "/fi/banana", "/fi/info/contact"])(
      "renders the 404 page for %s",
      async (path) => {
        const { status, html } = await Site.get(fixture, kind, path)
        expect(status).toBe(404)
        expect(Html.text(html, "not-found")).toBe("404")
      }
    )

    it.each([
      ["/en/", "/en/", "/en/about"],
      ["/fi/", "/fi/", "/fi/about"],
    ])("links from %s to %s and %s", async (path, home, about) => {
      const { html } = await Site.get(fixture, kind, path)
      expect(Html.attribute(html, "home", "href")).toBe(home)
      expect(Html.attribute(html, "about", "href")).toBe(about)
    })

    it.each(["/privacy", "/fi/banana"])(
      "renders no hreflang links on %s, a page outside the [locale] folder or the 404 page",
      async (path) => {
        const { html } = await Site.get(fixture, kind, path)
        expect(Html.hreflang(html)).toEqual([])
      }
    )

    it.each(["/en/", "/fi/"])("renders hreflang links on %s", async (path) => {
      const { html } = await Site.get(fixture, kind, path)
      expect(Html.hreflang(html)).toEqual([
        "en https://example.com/en/",
        "fi https://example.com/fi/",
        "x-default https://example.com/en/",
      ])
    })
  }
)

// With an adapter, the server redirects. The browser tests check the client redirect of a
// static site.
describe.each(servers(["hybrid/prefixed", "server/prefixed"]))(
  "prefixDefaultLocale: true, redirects of %s %s",
  (fixture, kind) => {
    it.each([
      ["/", undefined, "/en/", "en"],
      ["/", "fi", "/fi/", "fi"],
      ["/", "de", "/en/", "en"],
      ["/?id=12", undefined, "/en/?id=12", "en"],
    ])(
      "redirects %s with the cookie %s to %s and stores %s",
      async (path, locale, target, stored) => {
        const { status, location, setCookie } = await Site.get(fixture, kind, path, locale)
        expect(status).toBe(302)
        expect(location).toBe(target)
        expect(setCookie).toBe(`locale=${stored}; Max-Age=${COOKIE_AGE}; Path=/; SameSite=Lax`)
      }
    )

    it.each(["/", "/about"])(
      "tells caches not to store or share the redirect of %s",
      async (path) => {
        const { status, vary, cacheControl } = await Site.get(fixture, kind, path)
        expect(status).toBe(302)
        expect(vary).toBe("Cookie")
        expect(cacheControl).toBe("private, no-store")
      }
    )

    it.each([
      ["/about", undefined, "/en/about"],
      ["/about", "fi", "/fi/about"],
      ["/about", "de", "/en/about"],
      ["/about?id=12", undefined, "/en/about?id=12"],
      ["/info/contact", undefined, "/en/info/contact"],
      ["/banana", undefined, "/en/banana"],
    ])("redirects %s with the cookie %s to %s", async (path, locale, target) => {
      const { status, location } = await Site.get(fixture, kind, path, locale)
      expect(status).toBe(302)
      expect(location).toBe(target)
    })
  }
)

describe("prefixDefaultLocale: true, static/prefixed", () => {
  it.each(["/", "/about", "/banana"])(
    "gives the browser the client redirect for %s in the build",
    async (path) => {
      const { location, html } = await Site.get("static/prefixed", "build", path)
      expect(location).toBeNull()
      expect(html).toContain(CLIENT_REDIRECT)
    }
  )

  it.each([
    ["/", "fi", "/fi/"],
    ["/about", "fi", "/fi/about"],
    ["/banana", undefined, "/en/banana"],
  ])("redirects %s with the cookie %s to %s on the dev server", async (path, locale, target) => {
    const { status, location } = await Site.get("static/prefixed", "dev", path, locale)
    expect(status).toBe(302)
    expect(location).toBe(target)
  })
})

/**
 * The marker of the cookie script that the integration adds to each page.
 */
const COOKIE_SCRIPT = "document.cookie = options.name"

describe.each(KINDS)("cookie script, %s", (kind) => {
  it.each([
    ["static/prefixed", "/fi/about", true],
    ["hybrid/prefixed", "/fi/about", true],
    ["static/unprefixed", "/fi/about", false],
    ["server/unprefixed", "/fi/about", false],
  ] as const)("in %s, the page %s has the cookie script: %s", async (fixture, path, added) => {
    const { html } = await Site.get(fixture, kind, path)
    expect(html.includes(COOKIE_SCRIPT)).toBe(added)
  })
})
