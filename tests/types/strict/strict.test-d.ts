import { describe, expectTypeOf, it } from "vitest"

import type { LocaleCode, LocaleInstance, TranslationKey } from "../../../src/index"
import { Locale } from "../../../src/lib/locale"

// register.d.ts is the file that the integration generates for the locales en and fi,
// with the strictTypes option

describe("generated types with strictTypes: true", () => {
  it("makes LocaleCode a union of the locale codes", () => {
    expectTypeOf<LocaleCode>().toEqualTypeOf<"en" | "fi">()
    expectTypeOf(Locale.supported).toEqualTypeOf<("en" | "fi")[]>()
    expectTypeOf<ReturnType<typeof Locale.fromURL>>().toEqualTypeOf<"en" | "fi">()
  })

  it("makes TranslationKey a union of the keys and the plural groups", () => {
    expectTypeOf<TranslationKey>().toEqualTypeOf<
      "items" | "items.one" | "items.other" | "nav.home"
    >()
  })

  it("accepts a known key in t()", () => {
    expectTypeOf<LocaleInstance["t"]>().toBeCallableWith("nav.home")
    expectTypeOf<LocaleInstance["t"]>().toBeCallableWith("items", { count: 2 })
  })

  it("gives a type error for an unknown key in t()", () => {
    // @ts-expect-error The key is not in the translations
    expectTypeOf<LocaleInstance["t"]>().toBeCallableWith("nav.homer")
  })

  it("still accepts a string as the locale of Locale.url, so dynamic codes work", () => {
    expectTypeOf<Parameters<typeof Locale.url>[0]>().toEqualTypeOf<string>()
  })
})
