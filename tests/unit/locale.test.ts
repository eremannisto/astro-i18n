import { beforeEach, describe, expect, it, vi } from "vitest"

import { Mock } from "../lib/utils"

const resolvedConfig = {
  locales: [
    { code: "en", name: "English", endonym: "English" },
    { code: "fi", name: "Finnish", endonym: "Suomi", phrase: "Suomeksi", direction: "rtl" },
  ],
  defaultLocale: "en",
  prefixDefaultLocale: true,
  base: "",
  translations: "./src/translations",
}

vi.mock("virtual:astro-i18n/config", () => ({
  config: resolvedConfig,
  translations: Mock.translations,
}))

const { Locale } = await import("../../src/lib/locale")

describe("Locale.supported", () => {
  it("returns all locale codes", () => {
    expect(Locale.supported).toEqual(["en", "fi"])
  })
})

describe("Locale.defaultLocale", () => {
  it("returns the default locale code", () => {
    expect(Locale.defaultLocale).toBe("en")
  })
})

describe("Locale.fromURL", () => {
  it("returns the locale from a URL", () => {
    expect(Locale.fromURL(new URL("https://example.com/fi/about"))).toBe("fi")
    expect(Locale.fromURL(new URL("https://example.com/en/"))).toBe("en")
  })

  it("returns defaultLocale when no locale found in URL", () => {
    expect(Locale.fromURL(new URL("https://example.com/about"))).toBe("en")
    expect(Locale.fromURL(new URL("https://example.com/"))).toBe("en")
  })

  it("returns defaultLocale for unknown locale in URL", () => {
    expect(Locale.fromURL(new URL("https://example.com/de/about"))).toBe("en")
  })
})

describe("Locale.get", () => {
  it("returns all locale configs when called without a code", () => {
    expect(Locale.get()).toEqual(resolvedConfig.locales)
  })

  it("returns a single locale config by code", () => {
    expect(Locale.get("fi")).toEqual({
      code: "fi",
      name: "Finnish",
      endonym: "Suomi",
      phrase: "Suomeksi",
      direction: "rtl",
    })
  })

  it("throws for an unknown locale code", () => {
    expect(() => Locale.get("de")).toThrow('Locale "de" not found.')
  })
})

describe("Locale.url", () => {
  it("returns locale root when no path provided", () => {
    expect(Locale.url("fi")).toBe("/fi/")
    expect(Locale.url("en")).toBe("/en/")
  })

  it("returns locale root when path is /", () => {
    expect(Locale.url("fi", "/")).toBe("/fi/")
  })

  it("builds a locale-prefixed URL from a plain path", () => {
    expect(Locale.url("fi", "/about")).toBe("/fi/about")
    expect(Locale.url("en", "/about")).toBe("/en/about")
  })

  it("strips existing locale prefix before building URL", () => {
    expect(Locale.url("fi", "/en/about")).toBe("/fi/about")
    expect(Locale.url("en", "/fi/about")).toBe("/en/about")
  })
})

describe("Locale.switch", () => {
  it("warns when called on the server", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    Locale.switch("fi")
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("can only be called in the browser"))
    warn.mockRestore()
  })
})

describe("Locale.use — instance", () => {
  it("returns locale fields for a prefixed URL", () => {
    const locale = Locale.use(Mock.astro("/fi/about"))
    expect(locale.code).toBe("fi")
    expect(locale.name).toBe("Finnish")
    expect(locale.endonym).toBe("Suomi")
    expect(locale.phrase).toBe("Suomeksi")
    expect(locale.direction).toBe("rtl")
  })

  it("falls back to defaultLocale when URL has no locale prefix", () => {
    const locale = Locale.use(Mock.astro("/about"))
    expect(locale.code).toBe("en")
    expect(locale.name).toBe("English")
    expect(locale.endonym).toBe("English")
    expect(locale.phrase).toBeUndefined()
    expect(locale.direction).toBe("ltr")
  })

  it("defaults direction to ltr when not configured", () => {
    expect(Locale.use(Mock.astro("/en/about")).direction).toBe("ltr")
  })

  it("all members are safe to destructure", () => {
    const { code, name, endonym, phrase, direction, t } = Locale.use(Mock.astro("/fi/about"))
    expect(code).toBe("fi")
    expect(name).toBe("Finnish")
    expect(endonym).toBe("Suomi")
    expect(phrase).toBe("Suomeksi")
    expect(direction).toBe("rtl")
    expect(t("nav.home")).toBe("Etusivu")
  })
})

describe("Locale.use — without translations", () => {
  beforeEach(() => {
    vi.resetModules()
  })

  it("throws when t() is called but translations are not configured", async () => {
    vi.doMock("virtual:astro-i18n/config", () => ({
      config: { ...resolvedConfig, translations: undefined },
      translations: {},
    }))
    const { Locale: ReloadedLocale } = await import("../../src/lib/locale")
    const { t } = ReloadedLocale.use(Mock.astro("/en/about"))
    expect(() => t("nav.home")).toThrow("translations are not configured")
  })
})

describe("Locale.hreflang", () => {
  it("returns hreflang entries for all locales plus x-default", () => {
    const result = Locale.hreflang(new URL("https://example.com/en/about"), "https://example.com")
    expect(result).toEqual([
      { href: "https://example.com/en/about", hreflang: "en" },
      { href: "https://example.com/fi/about", hreflang: "fi" },
      { href: "https://example.com/en/about", hreflang: "x-default" },
    ])
  })

  it("strips existing locale prefix when generating alternate URLs", () => {
    const result = Locale.hreflang(new URL("https://example.com/fi/about"), "https://example.com")
    expect(result).toEqual([
      { href: "https://example.com/en/about", hreflang: "en" },
      { href: "https://example.com/fi/about", hreflang: "fi" },
      { href: "https://example.com/en/about", hreflang: "x-default" },
    ])
  })

  it("handles root path", () => {
    const result = Locale.hreflang(new URL("https://example.com/en/"), "https://example.com")
    expect(result).toEqual([
      { href: "https://example.com/en/", hreflang: "en" },
      { href: "https://example.com/fi/", hreflang: "fi" },
      { href: "https://example.com/en/", hreflang: "x-default" },
    ])
  })

  it("accepts site as a URL object", () => {
    const result = Locale.hreflang(
      new URL("https://example.com/en/about"),
      new URL("https://example.com")
    )
    expect(result).toEqual([
      { href: "https://example.com/en/about", hreflang: "en" },
      { href: "https://example.com/fi/about", hreflang: "fi" },
      { href: "https://example.com/en/about", hreflang: "x-default" },
    ])
  })

  it("x-default always points to defaultLocale", () => {
    const result = Locale.hreflang(new URL("https://example.com/fi/about"), "https://example.com")
    const xDefault = result.find((link) => link.hreflang === "x-default")
    expect(xDefault?.href).toBe("https://example.com/en/about")
  })
})

describe("prefixDefaultLocale: false", () => {
  beforeEach(() => {
    vi.resetModules()
    vi.doMock("virtual:astro-i18n/config", () => ({
      config: { ...resolvedConfig, prefixDefaultLocale: false },
      translations: Mock.translations,
    }))
  })

  it("Locale.url returns default locale paths without a prefix", async () => {
    const { Locale: ReloadedLocale } = await import("../../src/lib/locale")
    expect(ReloadedLocale.url("en")).toBe("/")
    expect(ReloadedLocale.url("en", "/about")).toBe("/about")
    expect(ReloadedLocale.url("en", "/fi/about")).toBe("/about")
  })

  it("Locale.url keeps the prefix for other locales", async () => {
    const { Locale: ReloadedLocale } = await import("../../src/lib/locale")
    expect(ReloadedLocale.url("fi")).toBe("/fi/")
    expect(ReloadedLocale.url("fi", "/about")).toBe("/fi/about")
  })

  it("Locale.use reads the default locale from a path without a prefix", async () => {
    const { Locale: ReloadedLocale } = await import("../../src/lib/locale")
    expect(ReloadedLocale.use(Mock.astro("/about")).code).toBe("en")
  })

  it("Locale.hreflang returns default locale URLs without a prefix", async () => {
    const { Locale: ReloadedLocale } = await import("../../src/lib/locale")
    const result = ReloadedLocale.hreflang(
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
  beforeEach(() => {
    vi.resetModules()
    vi.doMock("virtual:astro-i18n/config", () => ({
      config: { ...resolvedConfig, base: "/docs" },
      translations: Mock.translations,
    }))
  })

  it("Locale.url adds the base", async () => {
    const { Locale: ReloadedLocale } = await import("../../src/lib/locale")
    expect(ReloadedLocale.url("fi")).toBe("/docs/fi/")
    expect(ReloadedLocale.url("fi", "/about")).toBe("/docs/fi/about")
  })

  it("Locale.url replaces the locale of a path with the base", async () => {
    const { Locale: ReloadedLocale } = await import("../../src/lib/locale")
    expect(ReloadedLocale.url("fi", "/docs/en/about")).toBe("/docs/fi/about")
  })

  it("Locale.fromURL reads the locale after the base", async () => {
    const { Locale: ReloadedLocale } = await import("../../src/lib/locale")
    expect(ReloadedLocale.fromURL(new URL("https://example.com/docs/fi/about"))).toBe("fi")
  })

  it("Locale.hreflang includes the base", async () => {
    const { Locale: ReloadedLocale } = await import("../../src/lib/locale")
    const result = ReloadedLocale.hreflang(
      new URL("https://example.com/docs/fi/"),
      "https://example.com"
    )
    expect(result[0]).toEqual({ href: "https://example.com/docs/en/", hreflang: "en" })
  })
})

describe("Locale.switch in the browser", () => {
  it("logs an error and does nothing for an unknown locale", () => {
    const assign = vi.fn()
    vi.stubGlobal("window", { location: { assign, pathname: "/en/" } })
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    Locale.switch("de")
    expect(error).toHaveBeenCalledWith(expect.stringContaining('unknown locale "de"'))
    expect(assign).not.toHaveBeenCalled()
    error.mockRestore()
    vi.unstubAllGlobals()
  })
})

describe("trailingSlash: always", () => {
  beforeEach(() => {
    vi.resetModules()
    vi.doMock("virtual:astro-i18n/config", () => ({
      config: { ...resolvedConfig, prefixDefaultLocale: false, trailingSlash: "always" },
      translations: Mock.translations,
    }))
  })

  it("Locale.url adds the slash", async () => {
    const { Locale: ReloadedLocale } = await import("../../src/lib/locale")
    expect(ReloadedLocale.url("fi", "/about")).toBe("/fi/about/")
    expect(ReloadedLocale.url("fi", "/about/")).toBe("/fi/about/")
    expect(ReloadedLocale.url("en", "/fi/about")).toBe("/about/")
    expect(ReloadedLocale.url("fi")).toBe("/fi/")
    expect(ReloadedLocale.url("en")).toBe("/")
  })

  it("Locale.url keeps a file without the slash", async () => {
    const { Locale: ReloadedLocale } = await import("../../src/lib/locale")
    expect(ReloadedLocale.url("fi", "/rss.xml")).toBe("/fi/rss.xml")
  })

  it("Locale.hreflang adds the slash", async () => {
    const { Locale: ReloadedLocale } = await import("../../src/lib/locale")
    const result = ReloadedLocale.hreflang(
      new URL("https://example.com/about"),
      "https://example.com"
    )
    expect(result).toEqual([
      { href: "https://example.com/about/", hreflang: "en" },
      { href: "https://example.com/fi/about/", hreflang: "fi" },
      { href: "https://example.com/about/", hreflang: "x-default" },
    ])
  })
})

describe("trailingSlash: never", () => {
  beforeEach(() => {
    vi.resetModules()
    vi.doMock("virtual:astro-i18n/config", () => ({
      config: { ...resolvedConfig, prefixDefaultLocale: false, trailingSlash: "never" },
      translations: Mock.translations,
    }))
  })

  it("Locale.url removes the slash, also from the locale root", async () => {
    const { Locale: ReloadedLocale } = await import("../../src/lib/locale")
    expect(ReloadedLocale.url("fi", "/about/")).toBe("/fi/about")
    expect(ReloadedLocale.url("fi")).toBe("/fi")
    expect(ReloadedLocale.url("en", "/fi/")).toBe("/")
  })

  it("Locale.url removes the slash after the base", async () => {
    vi.resetModules()
    vi.doMock("virtual:astro-i18n/config", () => ({
      config: {
        ...resolvedConfig,
        prefixDefaultLocale: false,
        trailingSlash: "never",
        base: "/docs",
      },
      translations: Mock.translations,
    }))
    const { Locale: ReloadedLocale } = await import("../../src/lib/locale")
    expect(ReloadedLocale.url("en")).toBe("/docs")
    expect(ReloadedLocale.url("fi")).toBe("/docs/fi")
  })
})

describe("trailingSlash: never with many slashes", () => {
  beforeEach(() => {
    vi.resetModules()
    vi.doMock("virtual:astro-i18n/config", () => ({
      config: { ...resolvedConfig, prefixDefaultLocale: false, trailingSlash: "never" },
      translations: Mock.translations,
    }))
  })

  it("Locale.url removes all slashes at the end, and keeps the root", async () => {
    const { Locale: ReloadedLocale } = await import("../../src/lib/locale")
    expect(ReloadedLocale.url("fi", "/about///")).toBe("/fi/about")
    expect(ReloadedLocale.url("en", "///")).toBe("/")
  })
})
