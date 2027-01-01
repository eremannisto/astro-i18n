import { describe, expectTypeOf, it } from "vitest"

import type { LocaleCode, LocaleInstance, TranslationKey } from "../../../src/index"
import { Locale } from "../../../src/lib/locale"

// register.d.ts is the file that the integration generates for the locales en and fi,
// with translations: { strict: false }.

describe("generated types with translations: { strict: false }", () => {
  it("still makes LocaleCode a union of the locale codes", () => {
    expectTypeOf<LocaleCode>().toEqualTypeOf<"en" | "fi">()
    expectTypeOf(Locale.supported).toEqualTypeOf<("en" | "fi")[]>()
    expectTypeOf<ReturnType<typeof Locale.fromURL>>().toEqualTypeOf<"en" | "fi">()
  })

  it("accepts the known keys and the plural groups in t()", () => {
    expectTypeOf<LocaleInstance["t"]>().toBeCallableWith("nav.home")
    expectTypeOf<LocaleInstance["t"]>().toBeCallableWith("items", { count: 2 })
  })

  it("accepts a key of type string, for example a template string", () => {
    expectTypeOf<LocaleInstance["t"]>().toBeCallableWith(`nav.${String(Date.now())}`)
    expectTypeOf<string>().toExtend<TranslationKey>()
  })

  it("does not check the placeholder values", () => {
    expectTypeOf<LocaleInstance["t"]>().toBeCallableWith("hello")
    expectTypeOf<LocaleInstance["t"]>().toBeCallableWith("hello", { user: "Ada" })
  })

  it("keeps the known keys in the type, so the editor can complete them", () => {
    expectTypeOf<"nav.home">().toExtend<TranslationKey>()
    expectTypeOf<TranslationKey>().not.toEqualTypeOf<string>()
  })
})
