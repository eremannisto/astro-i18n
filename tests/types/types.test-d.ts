import { describe, expectTypeOf, it } from "vitest"

import type {
  CookieConfig,
  DetectionMethod,
  HreflangLink,
  I18nConfig,
  LocaleCode,
  LocaleConfig,
  LocaleDirection,
  LocaleFormat,
  LocaleInstance,
  TranslationsConfig,
  TranslationValues,
} from "../../src/index"
import { Locale } from "../../src/lib/locale"

describe("Locale.all", () => {
  it("is the list of all locales", () => {
    expectTypeOf(Locale.all).toEqualTypeOf<LocaleConfig[]>()
  })
})

describe("Locale.hreflang", () => {
  it("returns the exported HreflangLink type", () => {
    expectTypeOf<typeof Locale.hreflang>().returns.toEqualTypeOf<HreflangLink[]>()
    expectTypeOf<HreflangLink>().toEqualTypeOf<{ href: string; hreflang: string }>()
  })
})

describe("Locale.get", () => {
  it("returns one locale with a code", () => {
    expectTypeOf(Locale.get("en")).toEqualTypeOf<LocaleConfig>()
  })

  it("needs a code", () => {
    // @ts-expect-error Use Locale.all for all locales
    Locale.get()
  })

  it("accepts only a string code", () => {
    // @ts-expect-error A locale code is a string
    Locale.get(1)
  })
})

describe("LocaleConfig", () => {
  it("has the lang field, not the hreflang field of version 3", () => {
    expectTypeOf({ code: "en", lang: "en-GB" }).toExtend<LocaleConfig>()
    // @ts-expect-error Version 4 renamed hreflang to lang
    const locale: LocaleConfig = { code: "en", hreflang: "en-GB" }
    expectTypeOf(locale).toEqualTypeOf<LocaleConfig>()
  })
})

describe("LocaleInstance", () => {
  it("is the return type of Locale.use", () => {
    expectTypeOf<typeof Locale.use>().returns.toEqualTypeOf<LocaleInstance>()
  })

  it("has the locale fields, t() and the formatters", () => {
    expectTypeOf<LocaleInstance>().toEqualTypeOf<{
      code: LocaleCode
      name: string | undefined
      endonym: string | undefined
      phrase: string | undefined
      direction: LocaleDirection
      lang: string
      path: string
      t: (key: string, values?: TranslationValues) => string
      format: LocaleFormat
    }>()
  })

  it("accepts strings and numbers as placeholder values", () => {
    expectTypeOf<LocaleInstance["t"]>().toBeCallableWith("welcome", { user: "Ere", count: 3 })
    // @ts-expect-error A placeholder value is a string or a number
    expectTypeOf<LocaleInstance["t"]>().toBeCallableWith("welcome", { user: true })
  })
})

describe("LocaleFormat", () => {
  it("takes the options of Intl", () => {
    expectTypeOf<LocaleFormat["number"]>().toBeCallableWith(3, { style: "percent" })
    expectTypeOf<LocaleFormat["date"]>().toBeCallableWith(new Date(), { dateStyle: "long" })
    // @ts-expect-error A date is a Date or a timestamp
    expectTypeOf<LocaleFormat["date"]>().toBeCallableWith("2026-01-01")
  })
})

describe("I18nConfig", () => {
  it("needs only the locales", () => {
    expectTypeOf({ locales: [{ code: "en" }] }).toExtend<I18nConfig>()
  })

  it("has optional fields", () => {
    expectTypeOf<I18nConfig>().toEqualTypeOf<{
      locales: LocaleConfig[]
      defaultLocale?: string
      prefixDefaultLocale?: boolean
      translations?: string | TranslationsConfig
      detection?: DetectionMethod[]
      cookie?: CookieConfig
    }>()
  })

  it("has the cookie options in one object", () => {
    expectTypeOf<CookieConfig>().toEqualTypeOf<{ name?: string; maxAge?: number }>()
  })

  it("accepts the translations folder as a string or in an object", () => {
    expectTypeOf({ locales: [{ code: "en" }], translations: "./locales" }).toExtend<I18nConfig>()
    expectTypeOf({
      locales: [{ code: "en" }],
      translations: { directory: "./locales", strict: false },
    }).toExtend<I18nConfig>()
  })

  it("accepts only ltr and rtl as the direction", () => {
    expectTypeOf<LocaleDirection>().toEqualTypeOf<"ltr" | "rtl">()
    // @ts-expect-error The direction must be ltr or rtl
    const config: I18nConfig = { locales: [{ code: "en", direction: "btt" }] }
    expectTypeOf(config).toEqualTypeOf<I18nConfig>()
  })
})
