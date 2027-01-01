import { AstroContext, LocaleCode, LocaleConfig, LocaleInstance } from "./types-23c7d6d0.js";
import { HreflangLink } from "./hreflang-0db8639a.js";
/**
 * Reads the locale of a URL, makes locale URLs, switches the locale, and gives the
 * locale of a request with its translations. The configuration comes from the
 * virtual module of the integration. For browser scripts, use the smaller
 * `@mannisto/astro-i18n/client`.
 */
export declare const Locale: {
  /**
   * The codes of all locales, in the order of the configuration.
   */
  readonly supported: LocaleCode[];
  /**
   * The code of the default locale.
   */
  readonly defaultLocale: LocaleCode;
  /**
   * The configurations of all locales, in the order of the configuration.
   */
  readonly all: LocaleConfig[];
  /**
   * Returns true when the code is a locale code of the configuration. After a true result,
   * TypeScript treats the code as a `LocaleCode`.
   *
   * @example if (Locale.has(value)) Locale.url(value, "/about")
   */
  has(code: string): code is LocaleCode;
  /**
   * Returns the locale code of a URL. A URL without a known locale prefix
   * gets the default locale.
   */
  fromURL(url: URL): LocaleCode;
  /**
   * Returns the path of a page in a locale, with the Astro base. The path can have
   * a base and a locale prefix: the function replaces them. The default locale has
   * no prefix when prefixDefaultLocale is false. The slash at the end follows
   * the Astro trailingSlash option. The query and the hash stay unchanged.
   * Throws for an unknown code.
   */
  url(code: string, path?: string): string;
  /**
   * Opens the page in a locale. Without a path, the function uses the current page with
   * its query and hash. When the locale cookie has an effect, the function first stores
   * the locale in it. Throws for an unknown code. It works only in the browser.
   */
  switch(code: string, path?: string): void;
  /**
   * Returns the configuration of one locale. Throws for an unknown code.
   */
  get(code: string): LocaleConfig;
  /**
   * Returns the locale of the current request, with its t() function and its formatters.
   * The locale comes from the prefix of the URL. A URL without a prefix, for example the
   * 404 page, gets the prefix of the path before a rewrite. A server island and an Action
   * that a script calls get the prefix of the page in the Referer header. Without a prefix,
   * the result is the default locale. The `path` is the public path of the page, for a
   * canonical link: it is the same in dev and in the build, and follows trailingSlash.
   * The members do not use `this`, so you can destructure them.
   */
  use(astro: AstroContext): LocaleInstance;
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
  hreflang(url: URL, site?: string | URL, locales?: readonly string[]): HreflangLink[];
};