import { describe, expectTypeOf, it } from "vitest"

import type {
  DetectionMethod,
  I18nConfig,
  LocaleCode,
  LocaleConfig,
  LocaleDirection,
  LocaleFormat,
  LocaleInstance,
  TranslationValues,
} from "../../src/index"
import { Locale } from "../../src/lib/locale"

describe("Locale.get", () => {
  it("returns all locales without a code", () => {
    expectTypeOf(Locale.get()).toEqualTypeOf<LocaleConfig[]>()
  })

  it("returns one locale with a code", () => {
    expectTypeOf(Locale.get("en")).toEqualTypeOf<LocaleConfig>()
  })

  it("accepts only a string code", () => {
    // @ts-expect-error A locale code is a string
    Locale.get(1)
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
      hreflang: string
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
      defaultLocale?: LocaleCode
      prefixDefaultLocale?: boolean
      translations?: string
      detection?: DetectionMethod[]
      cookieName?: string
      strictTypes?: boolean
    }>()
  })

  it("accepts only ltr and rtl as the direction", () => {
    expectTypeOf<LocaleDirection>().toEqualTypeOf<"ltr" | "rtl">()
    // @ts-expect-error The direction must be ltr or rtl
    const config: I18nConfig = { locales: [{ code: "en", direction: "btt" }] }
    expectTypeOf(config).toEqualTypeOf<I18nConfig>()
  })
})
