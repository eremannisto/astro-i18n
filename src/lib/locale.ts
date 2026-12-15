import { config, translations } from "virtual:astro-i18n/config"

import { NAME } from "../constants"
import type {
  AstroContext,
  LocaleCode,
  LocaleFormat,
  LocaleInstance,
  TranslationValues,
} from "../types"
import { Locale as BrowserLocale } from "./client"
import { Hreflang, type HreflangLink } from "./hreflang"
import { Language } from "./language"
import { Plurals } from "./plurals"

/**
 * Returns the text of a key. Without the key, a `count` value selects a plural form:
 * "items.one" or "items.other" for the key "items", with the rules of `Intl.PluralRules`.
 * A missing form uses the "other" form. The result is undefined for a missing key.
 */
function lookup(
  record: Record<string, string>,
  key: string,
  values: TranslationValues,
  plurals: Intl.PluralRules
): string | undefined {
  if (Object.hasOwn(record, key)) return record[key]
  const { count } = values
  if (typeof count !== "number" || !Object.hasOwn(record, `${key}.other`)) return undefined
  const form = `${key}.${plurals.select(count)}`
  return Object.hasOwn(record, form) ? record[form] : record[`${key}.other`]
}

/**
 * Returns the error message for a key that t() did not find. When the file has plural
 * forms of the key, the message tells what is wrong with the plural.
 */
function missingMessage(
  record: Record<string, string>,
  key: string,
  values: TranslationValues,
  file: string
): string {
  const forms = Plurals.formsOf(record, key)
  if (forms.length === 0) return `Missing translation key "${key}" in ${file}`
  if (!forms.includes("other")) {
    return (
      `The plural "${key}" has no "${key}.other" form in ${file}. ` +
      `Each plural needs it, also when the file has "${key}.${forms[0]}".`
    )
  }
  return `t("${key}") needs a count that is a number to select a plural form, for example t("${key}", { count: 3 }).`
}

/**
 * Returns the t() function of a locale. For a missing key, t() logs an error and
 * returns the key name. Without a translations path, t() throws when it runs.
 */
function buildTranslator(code: LocaleCode, language: string | undefined): LocaleInstance["t"] {
  if (!config.translations) {
    return (key: string) => {
      throw new Error(
        `${NAME} t("${key}") was called but translations are not configured. ` +
          `Add a translations path to your i18n config to enable translations. ` +
          `In the browser, t() is not available: pass the translated text as a prop.`
      )
    }
  }
  const record = translations[code]
  if (!record) throw new Error(`${NAME} No translations found for locale "${code}".`)
  const plurals = new Intl.PluralRules(language)
  return (key: string, values: TranslationValues = {}): string => {
    const text = lookup(record, key, values, plurals)
    if (text === undefined) {
      console.error(`${NAME} ${missingMessage(record, key, values, `${code}.json`)}`)
      return key
    }
    return interpolate(text, values, key)
  }
}

/**
 * Returns the formatters of a language.
 */
function buildFormat(language: string | undefined): LocaleFormat {
  return {
    number: (value, options) => new Intl.NumberFormat(language, options).format(value),
    date: (value, options) => new Intl.DateTimeFormat(language, options).format(value),
  }
}

/**
 * Replaces the {{name}} placeholders with values.
 * A placeholder without a value stays in the text, and an error goes to the console.
 */
function interpolate(text: string, values: TranslationValues, key: string): string {
  return text.replace(/\{\{\s*(\w+)\s*\}\}/g, (placeholder, name: string) => {
    if (Object.hasOwn(values, name)) return String(values[name])
    console.error(`${NAME} Missing value "${name}" for translation key "${key}"`)
    return placeholder
  })
}

/**
 * Reads the locale of a URL, makes locale URLs, switches the locale, and gives the
 * locale of a request with its translations. The configuration comes from the
 * virtual module of the integration. For browser scripts, use the smaller
 * `@mannisto/astro-i18n/client`.
 */
export const Locale = {
  /**
   * The codes of all locales, in the order of the configuration.
   */
  get supported(): LocaleCode[] {
    return BrowserLocale.supported
  },

  /**
   * The code of the default locale.
   */
  get defaultLocale(): LocaleCode {
    return BrowserLocale.defaultLocale
  },

  /**
   * Returns the locale code of a URL. A URL without a known locale prefix
   * gets the default locale.
   */
  fromURL(url: URL): LocaleCode {
    return BrowserLocale.fromURL(url)
  },

  /**
   * Returns the path of a page in a locale, with the Astro base. The path can have
   * a base and a locale prefix: the function replaces them. The default locale has
   * no prefix when prefixDefaultLocale is false. The slash at the end follows
   * the Astro trailingSlash option.
   */
  url(locale: string, path = "/"): string {
    return BrowserLocale.url(locale, path)
  },

  /**
   * Stores the locale in the locale cookie and opens the page in that locale.
   * Without a path, the function uses the current page. It works only in the browser.
   */
  switch(locale: string, path?: string): void {
    BrowserLocale.switch(locale, path)
  },

  /**
   * Returns the configuration of one locale, or of all locales without a code.
   * Throws for an unknown code.
   */
  get: BrowserLocale.get,

  /**
   * Returns the locale of the current request, with its t() function and its formatters.
   * The members do not use `this`, so you can destructure them.
   */
  use(astro: AstroContext): LocaleInstance {
    const code = Locale.fromURL(astro.url)
    const localeConfig = Locale.get(code)
    const hreflang = localeConfig.hreflang ?? code
    return {
      code,
      name: localeConfig.name,
      endonym: localeConfig.endonym,
      phrase: localeConfig.phrase,
      direction: localeConfig.direction ?? "ltr",
      hreflang,
      t: buildTranslator(code, Language.forIntl(hreflang)),
      format: buildFormat(Language.forIntl(hreflang)),
    }
  },

  /**
   * Returns the data of the hreflang links of a page: one link for each locale,
   * and an x-default link to the default locale. With `locales`, only these locales
   * get a link, for a page that does not exist in all locales.
   */
  hreflang(url: URL, site: string | URL, locales?: readonly string[]): HreflangLink[] {
    return Hreflang.links(config, url.pathname, site.toString(), locales)
  },
}
