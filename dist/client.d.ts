import { LocaleCode, LocaleConfig } from "./types-23c7d6d0.js";
/**
 * The browser part of `Locale`: it reads the locale of a URL, makes locale URLs and
 * switches the locale. It has no translations, so the browser gets less code.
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
};