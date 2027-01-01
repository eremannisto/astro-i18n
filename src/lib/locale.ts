import { config, translations } from "virtual:astro-i18n/config"

import { NAME, PLACEHOLDER } from "../constants"
import type {
  AstroContext,
  LocaleCode,
  LocaleConfig,
  LocaleFormat,
  LocaleInstance,
  TranslationValues,
} from "../types"
import { Locale as BrowserLocale } from "./client"
import { Hreflang, type HreflangLink } from "./hreflang"
import { Paths } from "./paths"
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
 * returns the key name. When the site has no translations, t() throws when it runs.
 */
function buildTranslator(
  code: LocaleCode,
  language: string
): (key: string, values?: TranslationValues) => string {
  if (!config.translations) {
    return (key: string) => {
      throw new Error(
        `${NAME} t("${key}") was called but translations are not configured. ` +
          `Add a src/translations folder with a JSON file for each locale, or set the translations option. ` +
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
function buildFormat(language: string): LocaleFormat {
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
  return text.replace(PLACEHOLDER, (placeholder, name: string) => {
    if (Object.hasOwn(values, name)) return String(values[name])
    console.error(`${NAME} Missing value "${name}" for translation key "${key}"`)
    return placeholder
  })
}

/**
 * Returns the path of the page from the Referer header, for a request to an internal Astro
 * route, for example a server island. Such a request has its own URL, and Astro recommends
 * the Referer header to get the page URL. A Referer from another origin gives undefined.
 */
function refererPathname(astro: AstroContext): string | undefined {
  const path = Paths.strip(astro.url.pathname, config.base)
  if (!config.internalRoutes.some((prefix: string) => path.startsWith(prefix))) return undefined
  const referer = URL.parse(astro.request?.headers.get("referer") ?? "")
  return referer?.origin === astro.url.origin ? referer.pathname : undefined
}

/**
 * Returns the first pathname of a request that has a locale prefix: the URL, the path
 * before a rewrite, or the page in the Referer header of a server island or an Action.
 * The pathname has no ".html" of a build with build.format "file".
 */
function localePathname(astro: AstroContext): string | undefined {
  return [astro.url.pathname, astro.originPathname, refererPathname(astro)]
    .map((pathname) => pathname && Paths.withoutHtml(config, pathname))
    .find((pathname) => pathname !== undefined && Paths.locale(config, pathname) !== undefined)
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
   * The configurations of all locales, in the order of the configuration.
   */
  get all(): LocaleConfig[] {
    return BrowserLocale.all
  },

  /**
   * Returns true when the code is a locale code of the configuration. After a true result,
   * TypeScript treats the code as a `LocaleCode`.
   *
   * @example if (Locale.has(value)) Locale.url(value, "/about")
   */
  has(code: string): code is LocaleCode {
    return BrowserLocale.has(code)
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
   * the Astro trailingSlash option. The query and the hash stay unchanged.
   * Throws for an unknown code.
   */
  url(code: string, path = "/"): string {
    return BrowserLocale.url(code, path)
  },

  /**
   * Opens the page in a locale. Without a path, the function uses the current page with
   * its query and hash. When the locale cookie has an effect, the function first stores
   * the locale in it. Throws for an unknown code. It works only in the browser.
   */
  switch(code: string, path?: string): void {
    BrowserLocale.switch(code, path)
  },

  /**
   * Returns the configuration of one locale. Throws for an unknown code.
   */
  get(code: string): LocaleConfig {
    return BrowserLocale.get(code)
  },

  /**
   * Returns the locale of the current request, with its t() function and its formatters.
   * The locale comes from the prefix of the URL. A URL without a prefix, for example the
   * 404 page, gets the prefix of the path before a rewrite. A server island and an Action
   * that a script calls get the prefix of the page in the Referer header. Without a prefix,
   * the result is the default locale. The `path` is the public path of the page, for a
   * canonical link: it is the same in dev and in the build, and follows trailingSlash.
   * The members do not use `this`, so you can destructure them.
   */
  use(astro: AstroContext): LocaleInstance {
    const pathname = localePathname(astro)
    const code =
      pathname === undefined
        ? config.defaultLocale
        : (Paths.locale(config, pathname) ?? config.defaultLocale)
    const localeConfig = Locale.get(code)
    const lang = localeConfig.lang ?? code
    const [route] = Paths.routes(
      config,
      Paths.strip(pathname ?? Paths.withoutHtml(config, astro.url.pathname), config.base)
    )
    return {
      code,
      name: localeConfig.name,
      endonym: localeConfig.endonym,
      phrase: localeConfig.phrase,
      direction: localeConfig.direction ?? "ltr",
      lang,
      path: Paths.page(
        config,
        pathname === undefined ? astro.url.pathname : Paths.localize(config, code, pathname),
        { prerendered: astro.isPrerendered ?? false, index: route?.index ?? false }
      ),
      t: buildTranslator(code, lang),
      format: buildFormat(lang),
    }
  },

  /**
   * Returns the data of the hreflang links of a page: one link for each locale,
   * and an x-default link to the default locale. With `locales`, only these locales
   * get a link, for a page that does not exist in all locales. The 404 page and a page
   * outside the [locale] folder, for example /privacy, get no links.
   * The links of a prerendered page have the form of its build output, also in dev, the same
   * as the `path` of `Locale.use()`. The links are absolute URLs on `site`. The default `site`
   * is the Astro site option, so `Locale.hreflang(Astro.url, Astro.site)` works. Throws when
   * the page needs links and there is no site.
   */
  hreflang(url: URL, site?: string | URL, locales?: readonly string[]): HreflangLink[] {
    if (!Hreflang.hasLinks(config, url.pathname)) return []
    const origin = site ?? config.site
    if (origin === undefined) {
      throw new Error(
        `${NAME} Locale.hreflang() needs the Astro site option, because hreflang links must be ` +
          'absolute URLs. Set site in astro.config, for example site: "https://example.com".'
      )
    }
    const pathname = Paths.withoutHtml(config, url.pathname)
    const [route] = Paths.routes(config, Paths.strip(pathname, config.base))
    const page = Paths.page(config, pathname, {
      prerendered: route?.prerendered ?? false,
      index: route?.index ?? false,
    })
    return Hreflang.links(config, page, origin.toString(), locales)
  },
}
