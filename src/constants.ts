export const NAME = "@mannisto/astro-i18n"

/**
 * The default lifetime of the locale cookie in seconds: one year.
 */
export const COOKIE_AGE = 60 * 60 * 24 * 365

/**
 * The route pattern of the injected on-demand catch-all route.
 */
export const FALLBACK_PATTERN = "/[...i18nFallback]"

/**
 * The translations folder of a site without the translations option, in the Astro srcDir.
 */
export const DEFAULT_TRANSLATIONS = "translations"

/**
 * A {{name}} placeholder in a translation. The first group is the name of the value.
 */
export const PLACEHOLDER = /\{\{\s*(\w+)\s*\}\}/g

/**
 * The start of the route pattern of each page in the [locale] folder.
 */
export const LOCALE_PATTERN = "/[locale]"

/**
 * A path whose last segment has a file extension, for example /rss.xml or /blog/v4.0.
 */
export const FILE_EXTENSION = /\/[^/]+\.\w+$/

/**
 * The end of a route regex source that has an optional slash, for example `\/?$`. Astro 6
 * adds this slash to the regex of a file route when trailingSlash is "always".
 */
export const END_SLASH_SOURCE = /\\\/\??\$$/
