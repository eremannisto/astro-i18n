import { describe, expectTypeOf, it } from "vitest"

import type { LocaleCode, TranslationKey } from "../../../src/index"
import { Locale } from "../../../src/lib/locale"

// register.d.ts is the file that the integration generates for the locales en and fi,
// with strict keys, the default

const { t } = Locale.use({ url: new URL("https://example.com/fi/") })

describe("generated types with strict keys", () => {
  it("makes LocaleCode a union of the locale codes", () => {
    expectTypeOf<LocaleCode>().toEqualTypeOf<"en" | "fi">()
    expectTypeOf(Locale.supported).toEqualTypeOf<("en" | "fi")[]>()
    expectTypeOf<ReturnType<typeof Locale.fromURL>>().toEqualTypeOf<"en" | "fi">()
  })

  it("narrows a string to LocaleCode with Locale.has", () => {
    const value = String(Date.now())
    if (Locale.has(value)) expectTypeOf(value).toEqualTypeOf<"en" | "fi">()
    else expectTypeOf(value).toEqualTypeOf<string>()
  })

  it("narrows a string with the Locale.has of the client entry", async () => {
    const { Locale: Client } = await import("../../../src/lib/client")
    const value = String(Date.now())
    if (Client.has(value)) expectTypeOf(value).toEqualTypeOf<"en" | "fi">()
  })

  it("makes TranslationKey a union of the keys and the plural groups", () => {
    expectTypeOf<TranslationKey>().toEqualTypeOf<
      "hello" | "items" | "items.one" | "items.other" | "nav.home"
    >()
  })

  it("accepts a known key in t()", () => {
    expectTypeOf(t("nav.home")).toEqualTypeOf<string>()
    expectTypeOf(t("items", { count: 2, place: "Helsinki" })).toEqualTypeOf<string>()
  })

  it("gives a type error for an unknown key in t()", () => {
    // @ts-expect-error The key is not in the translations
    t("nav.homer")
  })

  it("needs each placeholder of the key in the values", () => {
    expectTypeOf(t("hello", { name: "Ada" })).toEqualTypeOf<string>()
    expectTypeOf(t("hello", { name: 3 })).toEqualTypeOf<string>()
    // @ts-expect-error The key has the placeholder {{name}}
    t("hello")
    // @ts-expect-error The values have no name
    t("hello", {})
  })

  it("gives a type error for a value that is not a placeholder of the key", () => {
    // @ts-expect-error The key has no placeholder {{user}}
    t("hello", { name: "Ada", user: "Ada" })
    // @ts-expect-error The key has no placeholders
    t("nav.home", { name: "Ada" })
  })

  it("accepts empty values for a key without placeholders", () => {
    expectTypeOf(t("nav.home", {})).toEqualTypeOf<string>()
  })

  it("accepts only a string or a number as a value", () => {
    // @ts-expect-error A value must be a string or a number
    t("hello", { name: true })
  })

  it("needs a count that is a number for a plural group", () => {
    // @ts-expect-error A plural group needs a count
    t("items", { place: "Helsinki" })
    // @ts-expect-error The count selects the plural form, so it must be a number
    t("items", { count: "2", place: "Helsinki" })
    expectTypeOf(t("items.one", { count: "1" })).toEqualTypeOf<string>()
  })

  it("still accepts a string as the locale of Locale.url, so dynamic codes work", () => {
    expectTypeOf<Parameters<typeof Locale.url>[0]>().toEqualTypeOf<string>()
  })
})
