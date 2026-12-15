declare global {
  namespace MannistoAstroI18n {
    /**
     * The integration fills this interface in the generated types of the project
     * (`astro sync`, `astro dev` or `astro build`): the locale codes, the translation keys
     * and the strictTypes option.
     */
    interface Register {}
  }
}

type Registered<Name extends string> =
  MannistoAstroI18n.Register extends Record<Name, infer Value> ? Value : string

type Strict = MannistoAstroI18n.Register extends { strictTypes: true } ? true : false

/**
 * The known keys and all other strings. The editor completes the known keys, and a
 * string that is not a known key is not an error.
 */
type WithAnyString<Known extends string> = string extends Known
  ? string
  : Known | (string & Record<never, never>)

/**
 * A locale code of the site. With the strictTypes option, a union of the codes,
 * for example "en" | "fi". Without it, a string.
 */
export type LocaleCode = Strict extends true ? Registered<"localeCode"> : string

/**
 * A key of the default locale translations, for example "nav.home". With the strictTypes
 * option, only the known keys. Without it, any string, and the editor completes the
 * known keys. Without generated types or without translations, a string.
 */
export type TranslationKey = Strict extends true
  ? Registered<"translationKey">
  : WithAnyString<Registered<"translationKey">>

/**
 * The text direction of a locale.
 */
export type LocaleDirection = "ltr" | "rtl"

export type LocaleConfig = {
  code: string
  name?: string
  endonym?: string
  phrase?: string
  direction?: LocaleDirection
  /**
   * The language tag for the hreflang links, the lang attribute, the plural forms and the
   * formatters, for example "en-GB" for the code "en". The default is the code.
   */
  hreflang?: string
}

/**
 * The options of the i18n() integration.
 */
/**
 * A source of the locale for a visitor on a path without a locale prefix:
 * "cookie" reads the locale cookie, and "header" reads the languages of the browser.
 */
export type DetectionMethod = "cookie" | "header"

export type I18nConfig = {
  /**
   * The locales of the site, in the order of preference.
   */
  locales: LocaleConfig[]

  /**
   * The locale for a visitor without a stored locale.
   * The default is the first locale in `locales`.
   */
  defaultLocale?: string

  /**
   * When true, the default locale has a prefix the same as the other locales: /en/about.
   * When false, the default locale has no prefix: /about.
   * The default is false, the same as in the built-in i18n of Astro.
   */
  prefixDefaultLocale?: boolean

  /**
   * The path of the translations folder, relative to the project root.
   * Each locale must have a JSON file in it, for example en.json and fi.json.
   * Without this option, t() is not available.
   *
   * @example "./src/translations"
   */
  translations?: string

  /**
   * The sources of the locale for a visitor on a path without a locale prefix, in order.
   * The first source with a known locale wins. Without a match, the visitor gets the
   * default locale. Only sites with prefixDefaultLocale: true use it.
   * The default is ["cookie"].
   *
   * @example ["cookie", "header"]
   */
  detection?: DetectionMethod[]

  /**
   * The name of the cookie that stores the locale of the visitor.
   * The default is "locale".
   */
  cookieName?: string

  /**
   * When true, the generated types allow only the known translation keys in t(), and
   * LocaleCode is a union of the locale codes. When false, both accept any string.
   * The default is false. Version 4 will make true the default.
   */
  strictTypes?: boolean
}

/**
 * The part of the Astro context that Locale.use() reads.
 */
export type AstroContext = {
  url: URL
}

/**
 * The values of the {{name}} placeholders in a translation, for example { user: "World" }.
 */
export type TranslationValues = Record<string, string | number>

/**
 * Formatters for the locale of a request. They are thin wrappers of `Intl`.
 */
export type LocaleFormat = {
  /**
   * Formats a number with `Intl.NumberFormat`, for example 1234.5 as "1 234,5" in Finnish.
   */
  number: (value: number | bigint, options?: Intl.NumberFormatOptions) => string
  /**
   * Formats a date with `Intl.DateTimeFormat`. A number is a timestamp in milliseconds.
   */
  date: (value: Date | number, options?: Intl.DateTimeFormatOptions) => string
}

/**
 * The locale of a request, from Locale.use().
 */
export type LocaleInstance = {
  code: LocaleCode
  name: string | undefined
  endonym: string | undefined
  phrase: string | undefined
  direction: LocaleDirection
  /**
   * The language tag of the locale: the hreflang of the configuration, or the code.
   * Use it in the lang attribute, for example `<html lang={hreflang}>`.
   */
  hreflang: string
  t: (key: TranslationKey, values?: TranslationValues) => string
  format: LocaleFormat
}

/**
 * The configuration of the integration, with the defaults and the Astro options.
 */
export type ResolvedI18nConfig = {
  locales: LocaleConfig[]
  defaultLocale: string
  prefixDefaultLocale: boolean
  /**
   * The Astro base without a slash at the end, for example "/docs". Empty for the root.
   */
  base: string
  trailingSlash: "always" | "never" | "ignore"
  translations: string | undefined
  detection: DetectionMethod[]
  cookieName: string
  strictTypes: boolean
  /**
   * True when the integration owns the root page /: the site has prefixDefaultLocale
   * true and no own root page.
   */
  detectRoot: boolean
}
