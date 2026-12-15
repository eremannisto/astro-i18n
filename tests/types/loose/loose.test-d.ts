import { describe, expectTypeOf, it } from "vitest"

import type { LocaleCode, LocaleInstance, TranslationKey } from "../../../src/index"
import { Locale } from "../../../src/lib/locale"

// register.d.ts is the file that the integration generates for the locales en and fi,
// without the strictTypes option. Code that compiles with version 3.0 must compile here.

describe("generated types with strictTypes: false", () => {
  it("keeps LocaleCode a string, so code that adds or compares strings compiles", () => {
    expectTypeOf<LocaleCode>().toEqualTypeOf<string>()
    expectTypeOf(Locale.supported).toEqualTypeOf<string[]>()
    expectTypeOf<ReturnType<typeof Locale.fromURL>>().toEqualTypeOf<string>()
  })

  it("accepts the known keys and the plural groups in t()", () => {
    expectTypeOf<LocaleInstance["t"]>().toBeCallableWith("nav.home")
    expectTypeOf<LocaleInstance["t"]>().toBeCallableWith("items", { count: 2 })
  })

  it("accepts a key of type string, for example a template string", () => {
    expectTypeOf<LocaleInstance["t"]>().toBeCallableWith(`nav.${String(Date.now())}`)
    expectTypeOf<string>().toExtend<TranslationKey>()
  })

  it("keeps the known keys in the type, so the editor can complete them", () => {
    expectTypeOf<"nav.home">().toExtend<TranslationKey>()
    expectTypeOf<TranslationKey>().not.toEqualTypeOf<string>()
  })
})
