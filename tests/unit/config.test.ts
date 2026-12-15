import { describe, expect, it } from "vitest"

import { Config } from "../../src/lib/config"
import type { I18nConfig } from "../../src/types"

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
      "an hreflang that is not a BCP 47 language tag",
      { locales: [{ ...english, hreflang: "en_GB" }] },
      '@mannisto/astro-i18n Locale "en" has the hreflang "en_GB", which is not a valid BCP 47 language tag. Use a tag such as "en-GB".',
    ],
    [
      "a cookieName with a space",
      { locales: [english], cookieName: "my locale" },
      '@mannisto/astro-i18n The cookieName "my locale" is not a valid cookie name. Use letters, numbers, hyphens and underscores.',
    ],
    [
      "an empty cookieName",
      { locales: [english], cookieName: "" },
      '@mannisto/astro-i18n The cookieName "" is not a valid cookie name. Use letters, numbers, hyphens and underscores.',
    ],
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
    ["an hreflang", { locales: [{ ...english, hreflang: "en-GB" }] }],
    ["an invalid code with a valid hreflang", { locales: [{ code: "en-USA", hreflang: "en-US" }] }],
    ["the direction ltr", { locales: [{ ...english, direction: "ltr" }] }],
    ["the direction rtl", { locales: [{ code: "ar", direction: "rtl" }] }],
    ["a cookieName", { locales: [english], cookieName: "site_language-v2" }],
    ["header detection", { locales: [english], detection: ["header", "cookie"] }],
    ["no detection", { locales: [english], detection: [] }],
    ["all fields", { locales: [english, finnish], defaultLocale: "fi", prefixDefaultLocale: true }],
  ])("accepts %s", (_, config) => {
    expect(() => Config.validate(config)).not.toThrow()
  })
})

describe("Config.warnings", () => {
  it.each(["e", "en-", "en--US", "en-USA", "123", "x-private", "kids", "v2"])(
    "warns about the code %s, which is not a BCP 47 language tag",
    (code) => {
      const config = { locales: [{ ...english, code }] }
      expect(() => Config.validate(config)).not.toThrow()
      expect(Config.warnings(config)).toEqual([
        `Locale code "${code}" is not a valid BCP 47 language tag, so its hreflang links are not valid. ` +
          'Use a code such as "en", "fi" or "en-US". To keep the code in the URLs, ' +
          `add a valid hreflang, for example { code: "${code}", hreflang: "en" }.`,
      ])
    }
  )

  it.each([
    ["a valid code", { locales: [english] }],
    ["an invalid code with a valid hreflang", { locales: [{ code: "en-USA", hreflang: "en-US" }] }],
  ])("does not warn about %s", (_, config) => {
    expect(Config.warnings(config)).toEqual([])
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
    expect(Config.resolve({ locales }, base).base).toBe(expected)
  })

  it.each([
    [undefined, "ignore"],
    ["never", "never"],
    ["always", "always"],
  ] as const)("resolves the trailingSlash %s to %s", (trailingSlash, expected) => {
    expect(Config.resolve({ locales }, "/", trailingSlash).trailingSlash).toBe(expected)
  })

  it("uses the cookie detection and the cookie name locale as the defaults", () => {
    const resolved = Config.resolve({ locales })
    expect(resolved.detection).toEqual(["cookie"])
    expect(resolved.cookieName).toBe("locale")
  })

  it("keeps the detection and the cookie name", () => {
    const resolved = Config.resolve({ locales, detection: ["header"], cookieName: "language" })
    expect(resolved.detection).toEqual(["header"])
    expect(resolved.cookieName).toBe("language")
  })

  it.each([
    [undefined, false],
    [true, true],
  ])("resolves strictTypes %s to %s", (strictTypes, expected) => {
    expect(Config.resolve({ locales, strictTypes }).strictTypes).toBe(expected)
  })

  it("keeps the translations path", () => {
    expect(Config.resolve({ locales, translations: "./src/translations" }).translations).toBe(
      "./src/translations"
    )
  })
})
