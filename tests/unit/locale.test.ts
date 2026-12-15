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

describe("Locale.get", () => {
  it("returns all locale configurations without a code", () => {
    expect(Locale.get()).toEqual(Virtual.defaults.locales)
  })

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
      hreflang: "fi",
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
      hreflang: "en",
      t: expect.any(Function),
      format: { number: expect.any(Function), date: expect.any(Function) },
    })
  })

  it("gives members that work after destructuring", () => {
    const { code, t } = Locale.use(Mock.astro("/fi/about"))
    expect(code).toBe("fi")
    expect(t("nav.home")).toBe("Etusivu")
  })

  it("gives a t() that throws when the translations path is not set", async () => {
    const WithoutTranslations = await Virtual.locale({ translations: undefined }, {})
    const { t } = WithoutTranslations.use(Mock.astro("/en/about"))
    expect(() => t("nav.home")).toThrow(
      '@mannisto/astro-i18n t("nav.home") was called but translations are not configured. ' +
        "Add a translations path to your i18n config to enable translations. " +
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

describe("Locale.hreflang", () => {
  it.each([
    ["/en/about", "https://example.com/en/about", "https://example.com/fi/about"],
    ["/fi/about", "https://example.com/en/about", "https://example.com/fi/about"],
    ["/en/", "https://example.com/en/", "https://example.com/fi/"],
  ])("returns a link for each locale and x-default for %s", (pathname, english, finnish) => {
    const result = Locale.hreflang(new URL(`https://example.com${pathname}`), "https://example.com")
    expect(result).toEqual(links(english, finnish))
  })

  it("accepts the site as a URL", () => {
    const result = Locale.hreflang(
      new URL("https://example.com/en/about"),
      new URL("https://example.com")
    )
    expect(result).toEqual(links("https://example.com/en/about", "https://example.com/fi/about"))
  })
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

describe("the hreflang of a locale", () => {
  const config = {
    locales: [{ code: "en", hreflang: "en-GB" }, { code: "fi" }],
  }

  it("is the language of the hreflang links", async () => {
    const WithHreflang = await Virtual.locale(config)
    const result = WithHreflang.hreflang(new URL("https://example.com/en/"), "https://example.com")
    expect(result.map((link) => link.hreflang)).toEqual(["en-GB", "fi", "x-default"])
  })

  it("is the hreflang of Locale.use, and the code is the default", async () => {
    const WithHreflang = await Virtual.locale(config)
    expect(WithHreflang.use(Mock.astro("/en/")).hreflang).toBe("en-GB")
    expect(WithHreflang.use(Mock.astro("/fi/")).hreflang).toBe("fi")
  })

  it("is the language of the formatters", async () => {
    const WithHreflang = await Virtual.locale({ locales: [{ code: "en", hreflang: "en-IN" }] })
    expect(WithHreflang.use(Mock.astro("/en/")).format.number(1234567)).toBe("12,34,567")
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
    expect(Always.url("fi", "/rss.xml")).toBe("/fi/rss.xml")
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
 * Gives the test a browser window and document, with or without the Cookie Store API.
 */
function browser(cookieStore?: { set: () => Promise<void> }) {
  const assign = vi.fn()
  const document = { cookie: "" }
  vi.stubGlobal("window", {
    location: { assign, pathname: "/en/about" },
    ...(cookieStore && { cookieStore }),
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

  it("logs an error and does nothing for an unknown locale", () => {
    const { assign, document } = browser()
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    Locale.switch("de")
    expect(error).toHaveBeenCalledWith(
      '@mannisto/astro-i18n Locale.switch() got an unknown locale "de".'
    )
    expect(assign).not.toHaveBeenCalled()
    expect(document.cookie).toBe("")
  })

  it("sets the cookie with document.cookie and opens the current page in the locale", () => {
    const { assign, document } = browser()
    Locale.switch("fi")
    expect(document.cookie).toBe(`locale=fi; path=/; SameSite=Lax; Max-Age=${COOKIE_AGE}`)
    expect(assign).toHaveBeenCalledWith("/fi/about")
  })

  it("sets the cookie with the Cookie Store API when the browser has it", () => {
    vi.spyOn(Date, "now").mockReturnValue(1000)
    const cookieStore = { set: vi.fn(() => Promise.resolve()) }
    const { document } = browser(cookieStore)
    Locale.switch("fi")
    expect(cookieStore.set).toHaveBeenCalledWith({
      name: "locale",
      value: "fi",
      path: "/",
      sameSite: "lax",
      expires: 1000 + COOKIE_AGE * 1000,
    })
    expect(document.cookie).toBe("")
  })

  it("uses the cookieName option", async () => {
    const Named = await Virtual.locale({ cookieName: "language" })
    const { document } = browser()
    Named.switch("fi")
    expect(document.cookie).toBe(`language=fi; path=/; SameSite=Lax; Max-Age=${COOKIE_AGE}`)
  })

  it("opens the given path in the locale", () => {
    const { assign } = browser()
    Locale.switch("fi", "/contact")
    expect(assign).toHaveBeenCalledWith("/fi/contact")
  })
})
