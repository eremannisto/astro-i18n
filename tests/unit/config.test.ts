import { describe, expect, it } from "vitest"

import { Config } from "../../src/lib/config"
import type { I18nConfig, LocaleConfig } from "../../src/types"

const english = { code: "en", name: "English", endonym: "English" }
const finnish = { code: "fi", name: "Finnish", endonym: "Suomi" }

describe("Config.validate", () => {
  it.each<[string, I18nConfig, string]>([
    ["no locales", { locales: [] }, "@mannisto/astro-i18n No locales defined."],
    [
      "a locale without a code",
      { locales: [{ ...english, code: "" }] },
      "@mannisto/astro-i18n A locale is missing a code.",
    ],
    [
      "a code with a space",
      { locales: [{ ...english, code: "en US" }] },
      '@mannisto/astro-i18n Locale code "en US" contains invalid characters. Only letters, numbers, and hyphens are allowed.',
    ],
    [
      "a lang that is not a BCP 47 language tag",
      { locales: [{ ...english, lang: "en_GB" }] },
      '@mannisto/astro-i18n Locale "en" has the lang "en_GB", which is not a valid BCP 47 language tag. Use a tag such as "en-GB".',
    ],
    [
      "the hreflang field of version 3",
      { locales: [{ ...english, hreflang: "en-GB" } as LocaleConfig] },
      '@mannisto/astro-i18n Locale "en" has the field "hreflang". Version 4 renamed it to "lang". ' +
        'Change it to { code: "en", lang: "en-GB" }.',
    ],
    [
      "the strictTypes option of version 3",
      { locales: [english], strictTypes: false } as I18nConfig,
      "@mannisto/astro-i18n Version 4 moved the strictTypes option into the translations option. " +
        "Change it to translations: { strict: false }.",
    ],
    [
      "the cookieName option of version 3",
      { locales: [english], cookieName: "language" } as I18nConfig,
      "@mannisto/astro-i18n Version 4 moved the cookieName option into the cookie option. " +
        'Change it to cookie: { name: "language" }.',
    ],
    [
      "a cookie name with a space",
      { locales: [english], cookie: { name: "my locale" } },
      '@mannisto/astro-i18n The cookie name "my locale" is not a valid cookie name. Use letters, numbers, hyphens and underscores.',
    ],
    [
      "an empty cookie name",
      { locales: [english], cookie: { name: "" } },
      '@mannisto/astro-i18n The cookie name "" is not a valid cookie name. Use letters, numbers, hyphens and underscores.',
    ],
    ...[0, -1, 1.5, Number.NaN].map((maxAge): [string, I18nConfig, string] => [
      `the cookie maxAge ${maxAge}`,
      { locales: [english], cookie: { maxAge } },
      `@mannisto/astro-i18n The cookie maxAge "${maxAge}" is not valid. ` +
        "Use a number of seconds that is an integer and more than 0.",
    ]),
    [
      "an unknown detection method",
      { locales: [english], detection: ["browser" as never] },
      '@mannisto/astro-i18n The detection method "browser" is not valid. Use "cookie" or "header".',
    ],
    [
      "a detection method two times",
      { locales: [english], detection: ["cookie", "cookie"] },
      '@mannisto/astro-i18n The detection method "cookie" is in the list two times.',
    ],
    [
      "an invalid direction",
      { locales: [{ ...english, direction: "btt" as never }] },
      '@mannisto/astro-i18n Locale "en" has an invalid direction "btt". Must be "ltr" or "rtl".',
    ],
    [
      "two locales with the same code",
      { locales: [english, { ...english, name: "English (duplicate)" }, finnish] },
      "@mannisto/astro-i18n Duplicate locale codes: en.",
    ],
    [
      "a defaultLocale that is not in the locales",
      { locales: [english], defaultLocale: "fi" },
      '@mannisto/astro-i18n defaultLocale "fi" not found in locales.',
    ],
  ])("throws for %s", (_, config, message) => {
    expect(() => Config.validate(config)).toThrow(message)
  })

  it.each<[string, I18nConfig]>([
    ["only the required fields", { locales: [english] }],
    ["a code with a hyphen", { locales: [{ ...english, code: "en-US" }] }],
    ["a code with a script and a region", { locales: [{ ...english, code: "zh-Hant-TW" }] }],
    ["a lang", { locales: [{ ...english, lang: "en-GB" }] }],
    ["an invalid code with a valid lang", { locales: [{ code: "en-USA", lang: "en-US" }] }],
    ["the direction ltr", { locales: [{ ...english, direction: "ltr" }] }],
    ["the direction rtl", { locales: [{ code: "ar", direction: "rtl" }] }],
    ["a cookie name", { locales: [english], cookie: { name: "site_language-v2" } }],
    ["a cookie maxAge", { locales: [english], cookie: { maxAge: 2_592_000 } }],
    ["header detection", { locales: [english], detection: ["header", "cookie"] }],
    ["no detection", { locales: [english], detection: [] }],
    ["all fields", { locales: [english, finnish], defaultLocale: "fi", prefixDefaultLocale: true }],
  ])("accepts %s", (_, config) => {
    expect(() => Config.validate(config)).not.toThrow()
  })
})

describe("Config.validate with a locale code that is not a BCP 47 language tag", () => {
  it.each(["e", "en-", "en--US", "en-USA", "123", "x-private", "kids", "v2"])(
    "throws for the code %s without a lang",
    (code) => {
      expect(() => Config.validate({ locales: [{ ...english, code }] })).toThrow(
        `@mannisto/astro-i18n Locale code "${code}" is not a valid BCP 47 language tag. ` +
          "The hreflang links and the lang attribute need a valid tag. Use a valid tag as the code, " +
          `for example "en" or "en-US", or add a valid lang, for example { code: "${code}", lang: "en" }.`
      )
    }
  )

  it("accepts the code with a valid lang", () => {
    expect(() => Config.validate({ locales: [{ code: "en-USA", lang: "en-US" }] })).not.toThrow()
  })
})

describe("Config.resolve", () => {
  const locales = [english, finnish]

  it("uses the first locale as the default locale", () => {
    expect(Config.resolve({ locales }).defaultLocale).toBe("en")
  })

  it("keeps a defaultLocale", () => {
    expect(Config.resolve({ locales, defaultLocale: "fi" }).defaultLocale).toBe("fi")
  })

  it.each([
    [undefined, false],
    [false, false],
    [true, true],
  ])("resolves prefixDefaultLocale %s to %s", (prefixDefaultLocale, expected) => {
    expect(Config.resolve({ locales, prefixDefaultLocale }).prefixDefaultLocale).toBe(expected)
  })

  it.each([
    [undefined, ""],
    ["/", ""],
    ["/docs/", "/docs"],
    ["/docs", "/docs"],
  ])("removes the slash at the end of the base %s", (base, expected) => {
    expect(Config.resolve({ locales }, { base }).base).toBe(expected)
  })

  it.each([
    [undefined, "ignore"],
    ["never", "never"],
    ["always", "always"],
  ] as const)("resolves the trailingSlash %s to %s", (trailingSlash, expected) => {
    expect(Config.resolve({ locales }, { trailingSlash }).trailingSlash).toBe(expected)
  })

  it("uses the cookie detection, the cookie name locale and one year as the defaults", () => {
    const resolved = Config.resolve({ locales })
    expect(resolved.detection).toEqual(["cookie"])
    expect(resolved.cookie).toEqual({ name: "locale", maxAge: 31_536_000, enabled: false })
  })

  it("keeps the detection and the cookie options", () => {
    const cookie = { name: "language", maxAge: 60 }
    const resolved = Config.resolve({ locales, detection: ["header"], cookie })
    expect(resolved.detection).toEqual(["header"])
    expect(resolved.cookie).toEqual({ ...cookie, enabled: false })
  })

  it.each([
    [true, undefined, true],
    [true, ["cookie", "header"], true],
    [true, ["header"], false],
    [true, [], false],
    [false, ["cookie"], false],
  ] as const)(
    "with prefixDefaultLocale: %s and the detection %j, sets the cookie: %s",
    (prefixDefaultLocale, detection, enabled) => {
      const resolved = Config.resolve({
        locales,
        prefixDefaultLocale,
        detection: detection && [...detection],
      })
      expect(resolved.cookie.enabled).toBe(enabled)
    }
  )

  it("keeps the Astro site option", () => {
    expect(Config.resolve({ locales }, { site: "https://example.com" }).site).toBe(
      "https://example.com"
    )
  })

  it.each([
    [{}, "directory", false],
    [{ format: "file" as const, dev: true }, "file", true],
  ])("with the project %o, has the format %s and dev %s", (project, format, dev) => {
    const resolved = Config.resolve({ locales }, project)
    expect([resolved.format, resolved.dev]).toEqual([format, dev])
  })

  it.each([
    [undefined, true],
    [true, true],
    [false, false],
  ])("resolves the strict option %s to %s", (strict, expected) => {
    expect(Config.resolve({ locales, translations: { strict } }).strictKeys).toBe(expected)
  })

  it("makes the keys strict without the translations option", () => {
    expect(Config.resolve({ locales }).strictKeys).toBe(true)
  })

  it("makes the keys strict with the translations option as a string", () => {
    expect(Config.resolve({ locales, translations: "./translations" }).strictKeys).toBe(true)
  })

  it("uses the translations folder of the project", () => {
    const resolved = Config.resolve({ locales }, { translations: "src/translations" })
    expect(resolved.translations).toBe("src/translations")
  })

  it("has no translations path when the project has no translations folder", () => {
    expect(Config.resolve({ locales, translations: "./translations" }).translations).toBeUndefined()
  })

  it.each([
    [true, false, true],
    [true, true, false],
    [false, false, false],
  ])(
    "with prefixDefaultLocale: %s and an own root page: %s, owns the root page: %s",
    (prefixDefaultLocale, hasRootPage, expected) => {
      const resolved = Config.resolve({ locales, prefixDefaultLocale }, { hasRootPage })
      expect(resolved.detectRoot).toBe(expected)
    }
  )
})
