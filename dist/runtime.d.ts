import "./index-48afeedd.js";
import { a as LocaleConfig, c as LocaleInstance, i as LocaleCode, t as AstroContext } from "./types-23c7d6d0.js";
/**
 * The data of one hreflang link.
 */
type HreflangLink = {
  href: string;
  hreflang: string;
};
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
   * Returns the locale code of a URL. A URL without a known locale prefix
   * gets the default locale.
   */
  fromURL(url: URL): LocaleCode;
  /**
   * Returns the path of a page in a locale, with the Astro base. The path can have
   * a base and a locale prefix: the function replaces them. The default locale has
   * no prefix when prefixDefaultLocale is false. The slash at the end follows
   * the Astro trailingSlash option.
   */
  url(locale: string, path?: string): string;
  /**
   * Stores the locale in the locale cookie and opens the page in that locale.
   * Without a path, the function uses the current page. It works only in the browser.
   */
  switch(locale: string, path?: string): void;
  /**
   * Returns the configuration of one locale, or of all locales without a code.
   * Throws for an unknown code.
   */
  get: {
    (): LocaleConfig[];
    (code: string): LocaleConfig;
  };
  /**
   * Returns the locale of the current request, with its t() function and its formatters.
   * The members do not use `this`, so you can destructure them.
   */
  use(astro: AstroContext): LocaleInstance;
  /**
   * Returns the data of the hreflang links of a page: one link for each locale,
   * and an x-default link to the default locale. With `locales`, only these locales
   * get a link, for a page that does not exist in all locales.
   */
  hreflang(url: URL, site: string | URL, locales?: readonly string[]): HreflangLink[];
};
export {};