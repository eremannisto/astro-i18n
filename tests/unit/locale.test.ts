import { describe, expect, it, vi } from "vitest"

import { COOKIE_AGE } from "../../src/constants"
import { Mock, Virtual } from "../lib/unit"

const Locale = await Virtual.locale()

describe("Locale.supported and Locale.defaultLocale", () => {
  it("returns all locale codes", () => {
    expect(Locale.supported).toEqual(["en", "fi"])
  })

  it("returns the default locale code", () => {
    expect(Locale.defaultLocale).toBe("en")
  })
})

describe("Locale.fromURL", () => {
  it.each([
    ["/fi/about", "fi"],
    ["/en/", "en"],
    ["/about", "en"],
    ["/", "en"],
    ["/de/about", "en"],
  ])("returns the locale of %s", (pathname, expected) => {
    expect(Locale.fromURL(new URL(`https://example.com${pathname}`))).toBe(expected)
  })
})

describe("Locale.has", () => {
  it.each([
    ["en", true],
    ["fi", true],
    ["de", false],
    ["FI", false],
    ["", false],
  ])("returns for %s: %s", (code, expected) => {
    expect(Locale.has(code)).toBe(expected)
  })
})

describe("Locale.all", () => {
  it("returns all locale configurations in the order of the configuration", () => {
    expect(Locale.all).toEqual(Virtual.defaults.locales)
  })
})

describe("Locale.get", () => {
  it("returns the configuration of one locale", () => {
    expect(Locale.get("fi")).toEqual({
      code: "fi",
      name: "Finnish",
      endonym: "Suomi",
      phrase: "Suomeksi",
      direction: "rtl",
    })
  })

  it("throws for an unknown locale code", () => {
    expect(() => Locale.get("de")).toThrow('@mannisto/astro-i18n Locale "de" not found.')
  })
})

describe("Locale.url", () => {
  it.each([
    ["fi", undefined, "/fi/"],
    ["en", undefined, "/en/"],
    ["fi", "/", "/fi/"],
    ["fi", "/about", "/fi/about"],
    ["en", "/about", "/en/about"],
    ["fi", "about", "/fi/about"],
    ["fi", "/en/about", "/fi/about"],
    ["en", "/fi/about", "/en/about"],
  ])("returns the %s path of %s", (locale, path, expected) => {
    expect(Locale.url(locale, path)).toBe(expected)
  })

  it("throws for an unknown locale", () => {
    expect(() => Locale.url("de", "/about")).toThrow('Locale "de" not found.')
  })

  it.each(["runtime", "client"] as const)(
    "never adds a slash to a file endpoint in any locale, in the %s entry",
    async (entry) => {
      const config = {
        prefixDefaultLocale: false,
        trailingSlash: "always" as const,
        fileRoutes: [/^\/([^/]+?)\/rss\.xml$/.source],
      }
      const Entry =
        entry === "runtime" ? await Virtual.locale(config) : await Virtual.client(config)
      expect(Entry.url("en", "/rss.xml")).toBe("/rss.xml")
      expect(Entry.url("fi", "/rss.xml")).toBe("/fi/rss.xml")
      expect(Entry.url("en", "/fi/rss.xml/")).toBe("/rss.xml")
      expect(Entry.url("en", "/about")).toBe("/about/")
    }
  )
})

describe("Locale.use", () => {
  it("returns the locale of a URL with a prefix", () => {
    const locale = Locale.use(Mock.astro("/fi/about"))
    expect(locale).toEqual({
      code: "fi",
      name: "Finnish",
      endonym: "Suomi",
      phrase: "Suomeksi",
      direction: "rtl",
      lang: "fi",
      path: "/fi/about",
      t: expect.any(Function),
      format: { number: expect.any(Function), date: expect.any(Function) },
    })
  })

  it("returns the default locale and the direction ltr for a URL without a prefix", () => {
    const locale = Locale.use(Mock.astro("/about"))
    expect(locale).toEqual({
      code: "en",
      name: "English",
      endonym: "English",
      phrase: undefined,
      direction: "ltr",
      lang: "en",
      path: "/about",
      t: expect.any(Function),
      format: { number: expect.any(Function), date: expect.any(Function) },
    })
  })

  it("reads the locale of the path before a rewrite when the URL has no prefix", () => {
    expect(Locale.use(Mock.astro("/404", "/fi/old-page")).code).toBe("fi")
  })

  it("prefers the locale prefix of the URL to the path before a rewrite", () => {
    expect(Locale.use(Mock.astro("/en/about", "/fi/promo")).code).toBe("en")
  })

  it("returns the default locale when the URL and the path before a rewrite have no prefix", () => {
    expect(Locale.use(Mock.astro("/404", "/old-page")).code).toBe("en")
  })

  it.each([
    ["/_server-islands/Island", "https://example.com/fi/about", "fi"],
    ["/_actions/subscribe", "https://example.com/fi/", "fi"],
    ["/_server-islands/Island", "https://example.org/fi/about", "en"],
    ["/_server-islands/Island", "not a URL", "en"],
    ["/_server-islands/Island", undefined, "en"],
    ["/privacy", "https://example.com/fi/about", "en"],
  ])("for %s with the Referer %s, returns the locale %s", (pathname, referer, code) => {
    const headers: Record<string, string> = referer ? { referer } : {}
    const astro = {
      ...Mock.astro(pathname, pathname),
      request: new Request(`https://example.com${pathname}`, { headers }),
    }
    expect(Locale.use(astro).code).toBe(code)
  })

  it("reads the Referer for the server island prefix of the configuration, after the base", async () => {
    const Custom = await Virtual.locale({ base: "/docs", internalRoutes: ["/islands/"] })
    const request = new Request("https://example.com/docs/islands/Island", {
      headers: { referer: "https://example.com/docs/fi/" },
    })
    expect(Custom.use({ url: new URL(request.url), request }).code).toBe("fi")
  })

  it.each([
    [{}, "/fi/about", undefined, "/fi/about"],
    [{ prefixDefaultLocale: false }, "/en/about/", undefined, "/about/"],
    [{ prefixDefaultLocale: false }, "/about", undefined, "/about"],
    [{ prefixDefaultLocale: false, base: "/docs" }, "/docs/en/about", undefined, "/docs/about"],
    [{ trailingSlash: "always" as const }, "/fi/about", undefined, "/fi/about/"],
    [{ trailingSlash: "never" as const }, "/fi/about/", undefined, "/fi/about"],
    [{}, "/404", "/fi/old-page", "/fi/old-page"],
    [{}, "/404", undefined, "/404"],
  ])(
    "with the options %o, gives %s (before a rewrite %s) on demand the path %s",
    async (options, pathname, origin, path) => {
      const Custom = await Virtual.locale(options)
      expect(Custom.use(Mock.astro(pathname, origin)).path).toBe(path)
    }
  )

  it.each([
    ["directory", "/fi/about", "/fi/about/"],
    ["directory", "/fi/about/", "/fi/about/"],
    ["file", "/fi/about", "/fi/about"],
    ["file", "/fi/about.html", "/fi/about"],
    ["file", "/en.html", "/"],
    ["file", "/fi.html", "/fi"],
  ] as const)(
    "with ignore and the format %s, gives the prerendered page %s the path %s",
    async (format, pathname, path) => {
      const Custom = await Virtual.locale({ prefixDefaultLocale: false, format })
      const astro = { ...Mock.astro(pathname), isPrerendered: true }
      expect(Custom.use(astro).path).toBe(path)
    }
  )

  it.each([
    ["/fi/about", "/fi/about"],
    ["/fi/about.html", "/fi/about"],
    ["/fi/team", "/fi/team/"],
    ["/fi/team/", "/fi/team/"],
    ["/fi", "/fi/"],
    ["/en/about", "/about"],
    ["/en/team/", "/team/"],
  ])(
    "with ignore and the format preserve, gives the prerendered page %s the path %s",
    async (pathname, path) => {
      const Custom = await Virtual.locale({
        prefixDefaultLocale: false,
        format: "preserve",
        pageRoutes: PRESERVE_ROUTES,
      })
      expect(Custom.use({ ...Mock.astro(pathname), isPrerendered: true }).path).toBe(path)
    }
  )

  it.each(["/fi.html", "/fi/about.html"])(
    "reads the locale fi of the build URL %s with the format file",
    async (pathname) => {
      const Custom = await Virtual.locale({ format: "file" })
      expect(Custom.use({ ...Mock.astro(pathname), isPrerendered: true }).code).toBe("fi")
      expect(Custom.fromURL(new URL(`https://example.com${pathname}`))).toBe("fi")
    }
  )

  it("gives a server island the path of the page in the Referer header", () => {
    const request = new Request("https://example.com/_server-islands/Island", {
      headers: { referer: "https://example.com/fi/about" },
    })
    expect(Locale.use({ url: new URL(request.url), request }).path).toBe("/fi/about")
  })

  it("gives members that work after destructuring", () => {
    const { code, t } = Locale.use(Mock.astro("/fi/about"))
    expect(code).toBe("fi")
    expect(t("nav.home")).toBe("Etusivu")
  })

  it("gives a t() that throws when the site has no translations", async () => {
    const WithoutTranslations = await Virtual.locale({ translations: undefined }, {})
    const { t } = WithoutTranslations.use(Mock.astro("/en/about"))
    expect(() => t("nav.home")).toThrow(
      '@mannisto/astro-i18n t("nav.home") was called but translations are not configured. ' +
        "Add a src/translations folder with a JSON file for each locale, or set the translations option. " +
        "In the browser, t() is not available: pass the translated text as a prop."
    )
  })

  it("throws when the translations do not have the locale", async () => {
    const OnlyEnglish = await Virtual.locale({}, { en: Mock.translations.en })
    expect(() => OnlyEnglish.use(Mock.astro("/fi/about"))).toThrow(
      '@mannisto/astro-i18n No translations found for locale "fi".'
    )
  })
})

/**
 * Returns the expected hreflang links. The x-default link has the English URL.
 */
function links(english: string, finnish: string) {
  return [
    { href: english, hreflang: "en" },
    { href: finnish, hreflang: "fi" },
    { href: english, hreflang: "x-default" },
  ]
}

/**
 * The page routes of a site with build.format "preserve": [locale]/index.astro,
 * [locale]/about.astro, [locale]/team/index.astro and the on-demand [locale]/news.astro.
 */
const PRESERVE_ROUTES = [
  { pattern: /^\/([^/]+?)\/about\/?$/.source, prerendered: true, index: false, shared: false },
  { pattern: /^\/([^/]+?)\/team\/?$/.source, prerendered: true, index: true, shared: false },
  { pattern: /^\/([^/]+?)\/news\/?$/.source, prerendered: false, index: false, shared: false },
  { pattern: /^\/([^/]+?)\/?$/.source, prerendered: true, index: true, shared: false },
]

/**
 * Returns the routes of pages outside the [locale] folder, from their regular expressions.
 */
function shared(...patterns: RegExp[]) {
  return patterns.map((pattern) => ({
    pattern: pattern.source,
    prerendered: true,
    index: false,
    shared: true,
  }))
}

describe("Locale.hreflang", () => {
  it.each([
    ["/en/about", "https://example.com/en/about", "https://example.com/fi/about"],
    ["/fi/about", "https://example.com/en/about", "https://example.com/fi/about"],
    ["/en/", "https://example.com/en/", "https://example.com/fi/"],
  ])("returns a link for each locale and x-default for %s", (pathname, english, finnish) => {
    const result = Locale.hreflang(new URL(`https://example.com${pathname}`), "https://example.com")
    expect(result).toEqual(links(english, finnish))
  })

  it.each([
    ["/privacy", []],
    ["/privacy/", []],
    ["/privacy.html", []],
    ["/docs/privacy", []],
    ["/about", ["https://example.com/about", "https://example.com/fi/about"]],
    ["/en/about", ["https://example.com/about", "https://example.com/fi/about"]],
    ["/fi/privacy", ["https://example.com/privacy", "https://example.com/fi/privacy"]],
  ])(
    "without a default locale prefix, gives %s with the shared page /privacy the links %j",
    async (pathname, expected) => {
      const Unprefixed = await Virtual.locale({
        prefixDefaultLocale: false,
        pageRoutes: shared(/^\/privacy\/?$/, /^\/docs\/([^/]+?)$/),
      })
      const hrefs = Unprefixed.hreflang(new URL(`https://example.com${pathname}`)).map(
        (link) => link.href
      )
      expect(hrefs.slice(0, 2)).toEqual(expected)
    }
  )

  it("tests the shared pages without the base, with the slash form of the route", async () => {
    const Unprefixed = await Virtual.locale({
      prefixDefaultLocale: false,
      base: "/docs",
      pageRoutes: shared(/^\/privacy\/$/),
    })
    expect(Unprefixed.hreflang(new URL("https://example.com/docs/privacy"))).toEqual([])
    expect(Unprefixed.hreflang(new URL("https://example.com/docs/about"))).toHaveLength(3)
  })

  it.each([
    ["directory", "/fi/about", "/about/", "/fi/about/"],
    ["directory", "/fi/about/", "/about/", "/fi/about/"],
    ["directory", "/fi/news", "/news", "/fi/news"],
    ["directory", "/fi/news/", "/news/", "/fi/news/"],
    ["file", "/fi/team/", "/team", "/fi/team"],
    ["preserve", "/fi/about/", "/about", "/fi/about"],
    ["preserve", "/fi/about.html", "/about", "/fi/about"],
    ["preserve", "/fi/team", "/team/", "/fi/team/"],
    ["preserve", "/fi", "/", "/fi/"],
  ] as const)(
    "with ignore and the format %s, gives %s the links of the build output %s and %s",
    async (format, pathname, english, finnish) => {
      const Custom = await Virtual.locale({
        prefixDefaultLocale: false,
        format,
        pageRoutes: PRESERVE_ROUTES,
      })
      const result = Custom.hreflang(new URL(`https://example.com${pathname}`))
      expect(result).toEqual(
        links(`https://example.com${english}`, `https://example.com${finnish}`)
      )
    }
  )

  it("gives the links without the .html of a build with the format file", () => {
    const result = Locale.hreflang(new URL("https://example.com/fi/about.html"))
    expect(result).toEqual(links("https://example.com/en/about", "https://example.com/fi/about"))
  })

  it("uses the Astro site option when the site is undefined", () => {
    const result = Locale.hreflang(new URL("https://example.com/en/about"), undefined)
    expect(result).toEqual(links("https://example.com/en/about", "https://example.com/fi/about"))
  })

  it("throws when the page needs links and there is no site", async () => {
    const WithoutSite = await Virtual.locale({ site: undefined })
    expect(() => WithoutSite.hreflang(new URL("https://example.com/en/about"))).toThrow(
      "@mannisto/astro-i18n Locale.hreflang() needs the Astro site option"
    )
  })

  it("returns no links and does not throw without a site for a page without links", async () => {
    const WithoutSite = await Virtual.locale({ site: undefined })
    expect(WithoutSite.hreflang(new URL("https://example.com/404"))).toEqual([])
  })

  it("accepts the site as a URL", () => {
    const result = Locale.hreflang(
      new URL("https://example.com/en/about"),
      new URL("https://example.com")
    )
    expect(result).toEqual(links("https://example.com/en/about", "https://example.com/fi/about"))
  })
})

describe("Locale.hreflang on a page without locale versions", () => {
  it.each(["/privacy", "/", "//evil.com/x", "/404", "/404.html"])(
    "returns no links for %s when each locale has a prefix",
    (pathname) => {
      const url = new URL(`https://example.com${pathname}`)
      expect(Locale.hreflang(url, "https://example.com")).toEqual([])
    }
  )

  it.each(["/404", "/404/", "/404.html"])(
    "returns no links for the 404 page %s when the default locale has no prefix",
    async (pathname) => {
      const Unprefixed = await Virtual.locale({ prefixDefaultLocale: false })
      const url = new URL(`https://example.com${pathname}`)
      expect(Unprefixed.hreflang(url, "https://example.com")).toEqual([])
    }
  )

  it("reads the path after the Astro base", async () => {
    const WithBase = await Virtual.locale({ base: "/docs" })
    const site = "https://example.com"
    expect(WithBase.hreflang(new URL(`${site}/docs/privacy`), site)).toEqual([])
    expect(WithBase.hreflang(new URL(`${site}/docs/404`), site)).toEqual([])
    expect(WithBase.hreflang(new URL(`${site}/docs/fi/`), site)).toHaveLength(3)
  })
})

describe("Locale.hreflang with a path that has two slashes", () => {
  it.each([true, false])(
    "gives links on the site only, prefixDefaultLocale: %s",
    async (prefixDefaultLocale) => {
      const Configured = await Virtual.locale({ prefixDefaultLocale })
      const url = new URL("https://example.com/fi//evil.com/x")
      const result = Configured.hreflang(url, "https://example.com")
      expect(result.map(({ href }) => new URL(href).origin)).toEqual([
        "https://example.com",
        "https://example.com",
        "https://example.com",
      ])
    }
  )
})

describe("Locale.hreflang with the locales of a page", () => {
  const url = new URL("https://example.com/fi/news")

  it("returns links only for the locales of the page, without x-default", () => {
    expect(Locale.hreflang(url, "https://example.com", ["fi"])).toEqual([
      { href: "https://example.com/fi/news", hreflang: "fi" },
    ])
  })

  it("keeps x-default when the page exists in the default locale", () => {
    expect(Locale.hreflang(url, "https://example.com", ["en", "fi"])).toEqual(
      links("https://example.com/en/news", "https://example.com/fi/news")
    )
  })

  it("keeps the order of the configuration", () => {
    const result = Locale.hreflang(url, "https://example.com", ["fi", "en"])
    expect(result.map((link) => link.hreflang)).toEqual(["en", "fi", "x-default"])
  })

  it("throws for an unknown locale", () => {
    expect(() => Locale.hreflang(url, "https://example.com", ["de"])).toThrow(
      '@mannisto/astro-i18n Locale.hreflang() got an unknown locale "de".'
    )
  })
})

describe("x-default with header detection", () => {
  it.each([
    [{}, "/en/", "https://example.com/"],
    [{}, "/fi/", "https://example.com/"],
    [{}, "/fi/about", "https://example.com/en/about"],
    [{ base: "/docs" }, "/docs/fi/", "https://example.com/docs/"],
    [{ base: "/docs", trailingSlash: "never" as const }, "/docs/fi", "https://example.com/docs"],
    [{ detectRoot: false }, "/fi/", "https://example.com/en/"],
    [{ detection: ["cookie" as const] }, "/fi/", "https://example.com/en/"],
  ])("with %j, links %s to %s", async (config, pathname, xDefault) => {
    const Header = await Virtual.locale({ detection: ["cookie", "header"], ...config })
    const result = Header.hreflang(new URL(`https://example.com${pathname}`), "https://example.com")
    expect(result.at(-1)).toEqual({ href: xDefault, hreflang: "x-default" })
  })
})

describe("the lang of a locale", () => {
  const config = {
    locales: [{ code: "en", lang: "en-GB" }, { code: "fi" }],
  }

  it("is the language of the hreflang links", async () => {
    const WithLang = await Virtual.locale(config)
    const result = WithLang.hreflang(new URL("https://example.com/en/"), "https://example.com")
    expect(result.map((link) => link.hreflang)).toEqual(["en-GB", "fi", "x-default"])
  })

  it("is the lang of Locale.use, and the code is the default", async () => {
    const WithLang = await Virtual.locale(config)
    expect(WithLang.use(Mock.astro("/en/")).lang).toBe("en-GB")
    expect(WithLang.use(Mock.astro("/fi/")).lang).toBe("fi")
  })

  it("is the language of the formatters", async () => {
    const WithLang = await Virtual.locale({ locales: [{ code: "en", lang: "en-IN" }] })
    expect(WithLang.use(Mock.astro("/en/")).format.number(1234567)).toBe("12,34,567")
  })
})

describe("prefixDefaultLocale: false", () => {
  it("makes default locale paths without a prefix", async () => {
    const Unprefixed = await Virtual.locale({ prefixDefaultLocale: false })
    expect(Unprefixed.url("en")).toBe("/")
    expect(Unprefixed.url("en", "/about")).toBe("/about")
    expect(Unprefixed.url("en", "/fi/about")).toBe("/about")
  })

  it("keeps the prefix of the other locales", async () => {
    const Unprefixed = await Virtual.locale({ prefixDefaultLocale: false })
    expect(Unprefixed.url("fi")).toBe("/fi/")
    expect(Unprefixed.url("fi", "/about")).toBe("/fi/about")
  })

  it("returns hreflang links without a prefix for the default locale", async () => {
    const Unprefixed = await Virtual.locale({ prefixDefaultLocale: false })
    const result = Unprefixed.hreflang(
      new URL("https://example.com/en/about"),
      "https://example.com"
    )
    expect(result).toEqual([
      { href: "https://example.com/about", hreflang: "en" },
      { href: "https://example.com/fi/about", hreflang: "fi" },
      { href: "https://example.com/about", hreflang: "x-default" },
    ])
  })
})

describe("base", () => {
  it("adds the base to locale paths", async () => {
    const WithBase = await Virtual.locale({ base: "/docs" })
    expect(WithBase.url("fi")).toBe("/docs/fi/")
    expect(WithBase.url("fi", "/about")).toBe("/docs/fi/about")
    expect(WithBase.url("fi", "/docs/en/about")).toBe("/docs/fi/about")
  })

  it("reads the locale after the base", async () => {
    const WithBase = await Virtual.locale({ base: "/docs" })
    expect(WithBase.fromURL(new URL("https://example.com/docs/fi/about"))).toBe("fi")
  })

  it("adds the base to hreflang links", async () => {
    const WithBase = await Virtual.locale({ base: "/docs" })
    const result = WithBase.hreflang(new URL("https://example.com/docs/fi/"), "https://example.com")
    expect(result[0]).toEqual({ href: "https://example.com/docs/en/", hreflang: "en" })
  })
})

describe("trailingSlash", () => {
  it("adds the slash with always", async () => {
    const Always = await Virtual.locale({ prefixDefaultLocale: false, trailingSlash: "always" })
    expect(Always.url("fi", "/about")).toBe("/fi/about/")
    expect(Always.url("fi", "/about/")).toBe("/fi/about/")
    expect(Always.url("en", "/fi/about")).toBe("/about/")
    expect(Always.url("fi")).toBe("/fi/")
    expect(Always.url("en")).toBe("/")
    expect(Always.url("fi", "/blog/v4.0")).toBe("/fi/blog/v4.0/")
  })

  it("adds no slash to a file route with always", async () => {
    const fileRoutes = [/^\/([^/]+?)\/ere\.pdf$/.source]
    const Always = await Virtual.locale({ trailingSlash: "always", fileRoutes })
    expect(Always.url("fi", "/ere.pdf")).toBe("/fi/ere.pdf")
    expect(Always.url("fi", "/ere.pdf/")).toBe("/fi/ere.pdf")
  })

  it("adds the slash to hreflang links with always", async () => {
    const Always = await Virtual.locale({ prefixDefaultLocale: false, trailingSlash: "always" })
    const result = Always.hreflang(new URL("https://example.com/about"), "https://example.com")
    expect(result).toEqual([
      { href: "https://example.com/about/", hreflang: "en" },
      { href: "https://example.com/fi/about/", hreflang: "fi" },
      { href: "https://example.com/about/", hreflang: "x-default" },
    ])
  })

  it("removes all slashes at the end with never, and keeps the root", async () => {
    const Never = await Virtual.locale({ prefixDefaultLocale: false, trailingSlash: "never" })
    expect(Never.url("fi", "/about/")).toBe("/fi/about")
    expect(Never.url("fi", "/about///")).toBe("/fi/about")
    expect(Never.url("fi")).toBe("/fi")
    expect(Never.url("en", "/fi/")).toBe("/")
    expect(Never.url("en", "///")).toBe("/")
  })

  it("removes the slash after the base with never", async () => {
    const Never = await Virtual.locale({
      prefixDefaultLocale: false,
      trailingSlash: "never",
      base: "/docs",
    })
    expect(Never.url("en")).toBe("/docs")
    expect(Never.url("fi")).toBe("/docs/fi")
  })
})

/**
 * Gives the test a browser window and document. The protocol is "https:" when not given.
 */
function browser(
  location: { pathname?: string; search?: string; hash?: string; protocol?: string } = {}
) {
  const assign = vi.fn()
  const document = { cookie: "" }
  vi.stubGlobal("window", {
    location: {
      assign,
      pathname: "/en/about",
      search: "",
      hash: "",
      protocol: "https:",
      ...location,
    },
  })
  vi.stubGlobal("document", document)
  return { assign, document }
}

describe("Locale.switch", () => {
  it("warns and does nothing on the server", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    Locale.switch("fi")
    expect(warn).toHaveBeenCalledWith(
      "@mannisto/astro-i18n Locale.switch() can only be called in the browser."
    )
  })

  it("throws for an unknown locale and does nothing", () => {
    const { assign, document } = browser()
    expect(() => Locale.switch("de")).toThrow('Locale "de" not found.')
    expect(assign).not.toHaveBeenCalled()
    expect(document.cookie).toBe("")
  })

  it("sets a Secure cookie on HTTPS and opens the current page in the locale", () => {
    const { assign, document } = browser()
    Locale.switch("fi")
    expect(document.cookie).toBe(`locale=fi; path=/; SameSite=Lax; Max-Age=${COOKIE_AGE}; Secure`)
    expect(assign).toHaveBeenCalledWith("/fi/about")
  })

  it("sets a cookie without Secure on HTTP", () => {
    const { document } = browser({ protocol: "http:" })
    Locale.switch("fi")
    expect(document.cookie).toBe(`locale=fi; path=/; SameSite=Lax; Max-Age=${COOKIE_AGE}`)
  })

  it("uses the name and the lifetime of the cookie option", async () => {
    const Named = await Virtual.locale({ cookie: { name: "language", maxAge: 60, enabled: true } })
    const { document } = browser()
    Named.switch("fi")
    expect(document.cookie).toBe("language=fi; path=/; SameSite=Lax; Max-Age=60; Secure")
  })

  it("sets no cookie when the cookie has no effect", async () => {
    const Unprefixed = await Virtual.locale({
      cookie: { ...Virtual.defaults.cookie, enabled: false },
    })
    const { assign, document } = browser()
    Unprefixed.switch("fi")
    expect(document.cookie).toBe("")
    expect(assign).toHaveBeenCalledWith("/fi/about")
  })

  it("keeps the query and the hash of the current page", () => {
    const { assign } = browser({ search: "?id=12", hash: "#top" })
    Locale.switch("fi")
    expect(assign).toHaveBeenCalledWith("/fi/about?id=12#top")
  })

  it("does not open another site from a path that starts with two slashes", () => {
    const { assign } = browser({ pathname: "//evil.com/x" })
    Locale.switch("en")
    expect(assign).toHaveBeenCalledWith("/en/evil.com/x")
  })

  it("opens the given path in the locale", () => {
    const { assign } = browser()
    Locale.switch("fi", "/contact")
    expect(assign).toHaveBeenCalledWith("/fi/contact")
  })
})
