declare global {
  namespace MannistoAstroI18n {
    /**
     * The integration fills this interface in the generated types of the project
     * (`astro sync`, `astro dev` or `astro build`): the locale codes, the translation keys,
     * the strict option of the translations, and with that option the placeholder values.
     */
    interface Register {}
  }
}

type Registered<Name extends string> =
  MannistoAstroI18n.Register extends Record<Name, infer Value> ? Value : string

type StrictKeys = MannistoAstroI18n.Register extends { strictKeys: true } ? true : false

/**
 * The known keys and all other strings. The editor completes the known keys, and a
 * string that is not a known key is not an error.
 */
type WithAnyString<Known extends string> = string extends Known
  ? string
  : Known | (string & Record<never, never>)

/**
 * A locale code of the site, as a union of the codes, for example "en" | "fi".
 * Without generated types, a string.
 */
export type LocaleCode = Registered<"localeCode">

/**
 * A key of the default locale translations, for example "nav.home". With the strict
 * option of the translations (the default), only the known keys. With strict: false, any
 * string, and the editor completes the known keys. Without generated types or without
 * translations, a string.
 */
export type TranslationKey = StrictKeys extends true
  ? Registered<"translationKey">
  : WithAnyString<Registered<"translationKey">>

/**
 * The values of the {{name}} placeholders in a translation, for example { user: "World" }.
 */
export type TranslationValues = Record<string, string | number>

/**
 * The values argument of t() for one key: optional for a key without placeholders, and
 * required for a key with placeholders.
 */
type ValuesArgument<Values> = [keyof Values] extends [never]
  ? [values?: Record<string, never>]
  : [values: Values]

/**
 * The t() function of a locale. With the strict option of the translations (the default), the
 * values must have each placeholder of the key and no other names, and a plural group needs a
 * count. With strict: false, or without generated types, t() accepts any values.
 */
type Translate = MannistoAstroI18n.Register extends { translationValues: infer Values }
  ? <Key extends keyof Values & string>(key: Key, ...values: ValuesArgument<Values[Key]>) => string
  : (key: TranslationKey, values?: TranslationValues) => string

/**
 * The text direction of a locale.
 */
export type LocaleDirection = "ltr" | "rtl"

/**
 * One locale of the site in the locales option.
 */
export type LocaleConfig = {
  /**
   * The code of the locale, which is also the prefix of its URLs, for example "en" or "pt-BR".
   * Use letters, numbers and hyphens. When the code is not a valid language tag, set lang.
   */
  code: string
  /**
   * The name of the language in English, for example "Finnish".
   */
  name?: string
  /**
   * The name of the language in the language itself, for example "Suomi".
   */
  endonym?: string
  /**
   * A short text in the language for a language switcher, for example "Suomeksi".
   */
  phrase?: string
  /**
   * The text direction of the language. The default is "ltr".
   */
  direction?: LocaleDirection
  /**
   * The language tag for the hreflang links, the lang attribute, the plural forms and the
   * formatters, for example "en-GB" for the code "en". The default is the code.
   */
  lang?: string
}

/**
 * A source of the locale for a visitor on a path without a locale prefix:
 * "cookie" reads the locale cookie, and "header" reads the languages of the browser.
 */
export type DetectionMethod = "cookie" | "header"

/**
 * The options of the i18n() integration.
 */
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
   * The translations folder as a string, or an object with the folder and the strict option.
   * A string is the same as { directory: string }.
   *
   * @example "./translations"
   * @example { directory: "./translations", strict: false }
   */
  translations?: string | TranslationsConfig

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
   * The cookie that stores the locale of the visitor. The site sets it only when it has an
   * effect: with prefixDefaultLocale: true and "cookie" in the detection option.
   *
   * @example { name: "language", maxAge: 60 * 60 * 24 * 30 }
   */
  cookie?: CookieConfig
}

/**
 * The options of the locale cookie.
 */
export type CookieConfig = {
  /**
   * The name of the cookie. Use letters, numbers, hyphens and underscores. The default is "locale".
   */
  name?: string
  /**
   * The lifetime of the cookie in seconds. The default is one year, 31536000.
   */
  maxAge?: number
}

/**
 * The object form of the translations option.
 */
export type TranslationsConfig = {
  /**
   * The path of the translations folder, relative to the project root.
   * Each locale must have a JSON file in it, for example en.json and fi.json.
   * The default is the "translations" folder in the Astro srcDir, usually "./src/translations".
   * Without that folder, t() is not available.
   * When you set the option, the folder must exist.
   */
  directory?: string

  /**
   * When true, t() accepts only the known translation keys. When false, t() accepts any
   * string, and the editor still completes the known keys. The default is true.
   */
  strict?: boolean
}

/**
 * The part of the Astro context that Locale.use() reads.
 */
export type AstroContext = {
  url: URL
  originPathname?: string
  request?: Request
  isPrerendered?: boolean
}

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
   * The language tag of the locale: the lang of the configuration, or the code.
   * Use it in the lang attribute, for example `<html lang={lang}>`.
   */
  lang: string
  /**
   * The public path of the page, with the Astro base, for example "/about/". A page of the
   * default locale without a prefix has no prefix here, also when a static build renders it
   * at /en/about/. The value is the same in dev and in the build. "always" adds the slash
   * at the end and "never" removes it. With "ignore", a prerendered page gets the form of
   * its build output, and a page that renders on demand keeps the form of the request.
   * Use it for a canonical link: `new URL(path, Astro.site)`.
   */
  path: string
  t: Translate
  format: LocaleFormat
}

/**
 * One page route of the site.
 */
export type PageRoute = {
  /**
   * The regular expression of the route without the Astro base, for example "^\\/([^/]+?)\\/about\\/?$".
   */
  pattern: string
  /**
   * True when the page renders at build time.
   */
  prerendered: boolean
  /**
   * True for an index page, for example src/pages/[locale]/about/index.astro. With build.format
   * "preserve", Astro writes an index page as about/index.html and another page as about.html.
   */
  index: boolean
  /**
   * True for a page outside the [locale] folder, for example /privacy. Such a page has one URL
   * for all locales, so it gets no hreflang links.
   */
  shared: boolean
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
  /**
   * The path prefixes of the internal Astro routes that serve a part of a page at their own URL,
   * without the base: the server islands and the Actions that a script calls.
   */
  internalRoutes: string[]
  /**
   * The regular expressions of the endpoint routes whose pattern ends in a file extension,
   * for example "^\\/rss\\.xml$". A path that matches one is a file, the same as in the Astro router.
   * The integration sets them in the astro:routes:resolved hook.
   */
  fileRoutes: string[]
  /**
   * The page routes of the site, in the order of the Astro router. The integration sets them in
   * the astro:routes:resolved hook. Only the server code uses them, so the browser does not get them.
   */
  pageRoutes: PageRoute[]
  /**
   * The path of the translations folder from the project root, or undefined when the site
   * has no translations.
   */
  translations: string | undefined
  detection: DetectionMethod[]
  cookie: {
    name: string
    maxAge: number
    /**
     * True when the cookie has an effect: each locale has a prefix, and the detection reads
     * the cookie. Only then does the site set the cookie.
     */
    enabled: boolean
  }
  /**
   * The Astro site option, for example "https://example.com", or undefined.
   */
  site: string | undefined
  /**
   * The Astro build.format option. It gives the form of the URL of a prerendered page.
   */
  format: "directory" | "file" | "preserve"
  /**
   * True in `astro dev`. The integration sets it from the Astro command, so an environment
   * variable such as DEV cannot change it.
   */
  dev: boolean
  strictKeys: boolean
  /**
   * True when the integration owns the root page /: the site has prefixDefaultLocale
   * true and no own root page.
   */
  detectRoot: boolean
}
