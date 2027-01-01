import path from "node:path"
import { pathToFileURL } from "node:url"
import { beforeEach, describe, expect, it, type MockInstance, vi } from "vitest"

import { Translations } from "../../src/lib/translations"
import { Files, Mock, Virtual } from "../lib/unit"

const Locale = await Virtual.locale()

const PLURALS = {
  en: { "items.one": "{{count}} item", "items.other": "{{count}} items" },
  fi: { "items.one": "{{count}} kohde", "items.other": "{{count}} kohdetta" },
}

const locales = [{ code: "en" }, { code: "fi" }]

const sourceDirectory = (root: string, folder = "src") => pathToFileURL(`${root}/${folder}/`)

describe("Translations.directory", () => {
  it("resolves a relative path from the project root", () => {
    const root = Files.folder({ "src/translations/en.json": "{}" })
    expect(
      Translations.directory("./src/translations", pathToFileURL(`${root}/`), sourceDirectory(root))
    ).toBe(path.join(root, "src/translations"))
  })

  it("resolves a relative path from the project root with another srcDir", () => {
    const root = Files.folder({ "translations/en.json": "{}" })
    expect(
      Translations.directory(
        "./translations",
        pathToFileURL(`${root}/`),
        sourceDirectory(root, "app")
      )
    ).toBe(path.join(root, "translations"))
  })

  it("keeps an absolute path", () => {
    const folder = Files.folder({ "en.json": "{}" })
    expect(
      Translations.directory(
        folder,
        pathToFileURL("/projects/site/"),
        sourceDirectory("/projects/site")
      )
    ).toBe(folder)
  })

  it("reads the folder from the object form of the option", () => {
    const root = Files.folder({ "locales/en.json": "{}" })
    expect(
      Translations.directory(
        { directory: "./locales", strict: false },
        pathToFileURL(`${root}/`),
        sourceDirectory(root)
      )
    ).toBe(path.join(root, "locales"))
  })

  it("uses the translations folder in srcDir when the object form has no folder", () => {
    const root = Files.folder({ "src/translations/en.json": "{}" })
    expect(
      Translations.directory({ strict: false }, pathToFileURL(`${root}/`), sourceDirectory(root))
    ).toBe(path.join(root, "src/translations"))
  })

  it("uses the translations folder in srcDir without the translations option", () => {
    const root = Files.folder({ "src/translations/en.json": "{}" })
    expect(
      Translations.directory(undefined, pathToFileURL(`${root}/`), sourceDirectory(root))
    ).toBe(path.join(root, "src/translations"))
  })

  it("follows another srcDir without the translations option", () => {
    const root = Files.folder({ "app/translations/en.json": "{}" })
    expect(
      Translations.directory(undefined, pathToFileURL(`${root}/`), sourceDirectory(root, "app"))
    ).toBe(path.join(root, "app/translations"))
  })

  it("returns undefined without the option and without the default folder", () => {
    const root = Files.folder({ "src/translations/en.json": "{}" })
    expect(
      Translations.directory(undefined, pathToFileURL(`${root}/`), sourceDirectory(root, "app"))
    ).toBeUndefined()
  })

  it("throws when the folder of the translations option does not exist", () => {
    const root = Files.folder()
    expect(() =>
      Translations.directory("./locales", pathToFileURL(`${root}/`), sourceDirectory(root))
    ).toThrow(
      `@mannisto/astro-i18n The translations folder ${path.join(root, "locales")} does not exist. ` +
        "Create the folder, or change the translations option."
    )
  })
})

describe("Translations.load", () => {
  it("loads one JSON file per locale", () => {
    const folder = Files.folder({ "en.json": '{"title":"A"}', "fi.json": '{"title":"Ä"}' })
    expect(Translations.load(folder, locales)).toEqual({ en: { title: "A" }, fi: { title: "Ä" } })
  })

  it("throws for a missing translation file", () => {
    const folder = Files.folder({ "en.json": "{}" })
    expect(() => Translations.load(folder, locales)).toThrow(
      `@mannisto/astro-i18n Missing translation file: ${folder}/fi.json`
    )
  })

  it("throws with the file name for invalid JSON", () => {
    const folder = Files.folder({ "en.json": "{}", "fi.json": "{" })
    expect(() => Translations.load(folder, locales)).toThrow(
      `@mannisto/astro-i18n Invalid JSON in ${folder}/fi.json: `
    )
  })
})

describe("Translations.load with a value that is not a string", () => {
  it("throws for a nested object, and says that keys are flat", () => {
    const folder = Files.folder({ "en.json": '{"nav":{"home":"Home"}}', "fi.json": "{}" })
    expect(() => Translations.load(folder, locales)).toThrow(
      `@mannisto/astro-i18n The key "nav" in ${folder}/en.json has an object value. ` +
        'Each value must be a string. Nested objects are not supported: use flat keys such as "nav.title".'
    )
  })

  it.each([
    ["3", "a number"],
    ["true", "a boolean"],
    ["null", "null"],
    ['["Home"]', "an array"],
  ])("throws with the file and the key for the value %s", (value, type) => {
    const folder = Files.folder({ "en.json": "{}", "fi.json": `{"nav.home":${value}}` })
    expect(() => Translations.load(folder, locales)).toThrow(
      `@mannisto/astro-i18n The key "nav.home" in ${folder}/fi.json has ${type} value. ` +
        "Each value must be a string."
    )
  })

  it.each([
    ['["Home"]', "an array"],
    ['"Home"', "a string"],
    ["null", "null"],
  ])("throws when the file contains %s and not an object", (content, type) => {
    const folder = Files.folder({ "en.json": content, "fi.json": "{}" })
    expect(() => Translations.load(folder, locales)).toThrow(
      `@mannisto/astro-i18n ${folder}/en.json must contain one JSON object, not ${type}.`
    )
  })
})

describe("Translations.validate", () => {
  it("warns about keys missing in other locales", () => {
    const logger = { warn: vi.fn() }
    Translations.validate(
      { en: { title: "A", description: "B" }, fi: { title: "Ä" } },
      [{ code: "en" }, { code: "fi" }],
      "en",
      logger as any
    )
    expect(logger.warn).toHaveBeenCalledWith('Missing translation key "description" in fi.json')
    expect(logger.warn).toHaveBeenCalledTimes(1)
  })
})

describe("Translations.validate with plural forms", () => {
  const ENGLISH = { "items.one": "{{count}} item", "items.other": "{{count}} items" }

  it.each([
    ["ja", { "items.other": "{{count}} 件" }, []],
    ["ja", { "items.one": "1 件", "items.other": "{{count}} 件" }, []],
    [
      "ja",
      {},
      [
        'The plural "items" has no "items.other" form in ja.json. Each plural needs it: without it, t("items", { count }) shows the key name.',
      ],
    ],
    [
      "fi",
      { "items.one": "{{count}} kohde" },
      [
        'The plural "items" has no "items.other" form in fi.json. Each plural needs it: without it, t("items", { count }) shows the key name.',
      ],
    ],
    [
      "fi",
      { "items.other": "{{count}} kohdetta" },
      [
        'The plural "items" has no "items.one" in fi.json. The language "fi" uses this form, so t() shows "items.other" for those numbers.',
      ],
    ],
    [
      "pl",
      { "items.one": "{{count}} plik", "items.other": "{{count}} pliku" },
      [
        'The plural "items" has no "items.few" and "items.many" in pl.json. The language "pl" uses these forms, so t() shows "items.other" for those numbers.',
      ],
    ],
  ])("in %s with %j, warns %j", (code, record, warnings) => {
    const logger = { warn: vi.fn() }
    Translations.validate(
      { en: ENGLISH, [code]: record },
      [{ code: "en" }, { code }],
      "en",
      logger as any
    )
    expect(logger.warn.mock.calls.flat()).toEqual(warnings)
  })

  it("checks the forms of the default locale too", () => {
    const logger = { warn: vi.fn() }
    Translations.validate(
      { pl: { "items.one": "{{count}} plik", "items.other": "{{count}} pliku" } },
      [{ code: "pl" }],
      "pl",
      logger as any
    )
    expect(logger.warn).toHaveBeenCalledWith(
      'The plural "items" has no "items.few" and "items.many" in pl.json. The language "pl" uses these forms, so t() shows "items.other" for those numbers.'
    )
  })

  it("does not check a key with only an other form, which can be a normal key", () => {
    const logger = { warn: vi.fn() }
    Translations.validate(
      { en: { "category.other": "Other" }, fi: { "category.other": "Muu" } },
      [{ code: "en" }, { code: "fi" }],
      "en",
      logger as any
    )
    expect(logger.warn).not.toHaveBeenCalled()
  })

  it("warns about a missing key with only an other form, as about a normal key", () => {
    const logger = { warn: vi.fn() }
    Translations.validate(
      { en: { "category.other": "Other" }, fi: {} },
      [{ code: "en" }, { code: "fi" }],
      "en",
      logger as any
    )
    expect(logger.warn.mock.calls.flat()).toEqual([
      'Missing translation key "category.other" in fi.json',
    ])
  })

  it("does not warn about a key with a plural name but without an other form", () => {
    const logger = { warn: vi.fn() }
    Translations.validate(
      {
        en: { "steps.one": "Step one", "steps.two": "Step two" },
        fi: { "steps.one": "Vaihe yksi", "steps.two": "Vaihe kaksi" },
      },
      [{ code: "en" }, { code: "fi" }],
      "en",
      logger as any
    )
    expect(logger.warn).not.toHaveBeenCalled()
  })
})

describe("Translations.validate with a lang value", () => {
  it("uses the plural rules of the lang value, as t() does", () => {
    const logger = { warn: vi.fn() }
    Translations.validate(
      {
        en: { "items.one": "{{count}} item", "items.other": "{{count}} items" },
        jp: { "items.other": "{{count}} 件" },
      },
      [{ code: "en" }, { code: "jp", lang: "ja" }],
      "en",
      logger as any
    )
    expect(logger.warn).not.toHaveBeenCalled()
  })
})

describe("t()", () => {
  let error: MockInstance

  beforeEach(() => {
    error = vi.spyOn(console, "error").mockImplementation(() => {})
  })

  it("returns the text of the current locale", () => {
    expect(Locale.use(Mock.astro("/en/about")).t("nav.home")).toBe("Home")
    expect(Locale.use(Mock.astro("/fi/about")).t("nav.home")).toBe("Etusivu")
    expect(error).not.toHaveBeenCalled()
  })

  it("returns the key name and logs an error for a key missing in the locale", () => {
    expect(Locale.use(Mock.astro("/fi/about")).t("nav.contact")).toBe("nav.contact")
    expect(error).toHaveBeenCalledWith(
      '@mannisto/astro-i18n Missing translation key "nav.contact" in fi.json'
    )
  })

  it("returns the key name for inherited object keys", () => {
    expect(Locale.use(Mock.astro("/en/about")).t("constructor")).toBe("constructor")
  })

  it("replaces placeholders with values", () => {
    const { t } = Locale.use(Mock.astro("/fi/about"))
    expect(t("welcome", { user: "Ere", count: 3 })).toBe("Tervetuloa Ere, sinulla on 3 viestiä")
    expect(error).not.toHaveBeenCalled()
  })

  it("keeps a placeholder without a value and logs an error", () => {
    const { t } = Locale.use(Mock.astro("/en/about"))
    expect(t("welcome", { user: "Ere" })).toBe("Welcome Ere, you have {{ count }} messages")
    expect(error).toHaveBeenCalledWith(
      '@mannisto/astro-i18n Missing value "count" for translation key "welcome"'
    )
  })

  it("ignores values without a placeholder", () => {
    const { t } = Locale.use(Mock.astro("/en/about"))
    expect(t("nav.home", { user: "Ere" })).toBe("Home")
    expect(error).not.toHaveBeenCalled()
  })
})

describe("t() with plural forms", () => {
  let error: MockInstance

  beforeEach(() => {
    error = vi.spyOn(console, "error").mockImplementation(() => {})
  })

  it.each([
    ["en", 1, "1 item"],
    ["en", 0, "0 items"],
    ["en", 5, "5 items"],
    ["fi", 1, "1 kohde"],
    ["fi", 5, "5 kohdetta"],
  ])("in %s, gives the count %i the text %s", async (locale, count, text) => {
    const Plurals = await Virtual.locale({}, PLURALS)
    expect(Plurals.use(Mock.astro(`/${locale}/`)).t("items", { count })).toBe(text)
    expect(error).not.toHaveBeenCalled()
  })

  it("uses the other form when the form of the count is missing", async () => {
    const Plurals = await Virtual.locale({}, { ...PLURALS, en: { "items.other": "many" } })
    expect(Plurals.use(Mock.astro("/en/")).t("items", { count: 1 })).toBe("many")
  })

  it("uses the plural rules of the language, for example the few form in Polish", async () => {
    const Polish = await Virtual.locale(
      { locales: [{ code: "pl" }], defaultLocale: "pl" },
      {
        pl: {
          "files.one": "plik",
          "files.few": "pliki",
          "files.many": "plików",
          "files.other": "pliku",
        },
      }
    )
    const { t } = Polish.use(Mock.astro("/pl/"))
    expect([1, 3, 5].map((count) => t("files", { count }))).toEqual(["plik", "pliki", "plików"])
  })

  it("prefers a key with the same name to the plural forms", async () => {
    const Plurals = await Virtual.locale({}, { ...PLURALS, en: { ...PLURALS.en, items: "Items" } })
    expect(Plurals.use(Mock.astro("/en/")).t("items", { count: 5 })).toBe("Items")
  })

  it.each([
    ["without a count", {}],
    ["with a count that is not a number", { count: "5" }],
  ])("returns the key name and asks for a number %s", async (_, values) => {
    const Plurals = await Virtual.locale({}, PLURALS)
    expect(Plurals.use(Mock.astro("/en/")).t("items", values)).toBe("items")
    expect(error).toHaveBeenCalledWith(
      '@mannisto/astro-i18n t("items") needs a count that is a number to select a plural form, for example t("items", { count: 3 }).'
    )
  })

  it("returns the key name and tells that the other form is missing", async () => {
    const Plurals = await Virtual.locale({}, { ...PLURALS, en: { "items.one": "one item" } })
    expect(Plurals.use(Mock.astro("/en/")).t("items", { count: 1 })).toBe("items")
    expect(error).toHaveBeenCalledWith(
      '@mannisto/astro-i18n The plural "items" has no "items.other" form in en.json. Each plural needs it, also when the file has "items.one".'
    )
  })

  it("uses a key with a plural name as a normal key", async () => {
    const Steps = await Virtual.locale({}, { ...PLURALS, en: { "steps.one": "Step one" } })
    expect(Steps.use(Mock.astro("/en/")).t("steps.one")).toBe("Step one")
    expect(error).not.toHaveBeenCalled()
  })
})

describe("format", () => {
  it.each([
    ["en", "1,234.5"],
    ["fi", "1\u00a0234,5"],
  ])("formats a number in %s as %s", (locale, text) => {
    expect(Locale.use(Mock.astro(`/${locale}/`)).format.number(1234.5)).toBe(text)
  })

  it("passes the options to Intl.NumberFormat", () => {
    const { format } = Locale.use(Mock.astro("/en/"))
    expect(format.number(0.25, { style: "percent" })).toBe("25%")
  })

  it.each([
    ["en", "January 2, 2026"],
    ["fi", "2. tammikuuta 2026"],
  ])("formats a date in %s as %s", (locale, text) => {
    const date = new Date(Date.UTC(2026, 0, 2, 12))
    const { format } = Locale.use(Mock.astro(`/${locale}/`))
    expect(format.date(date, { dateStyle: "long", timeZone: "UTC" })).toBe(text)
    expect(format.date(date.getTime(), { dateStyle: "long", timeZone: "UTC" })).toBe(text)
  })
})
