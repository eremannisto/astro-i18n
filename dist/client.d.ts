import { a as LocaleConfig, i as LocaleCode } from "./types-23c7d6d0.js";
declare function getLocale(): LocaleConfig[];
declare function getLocale(code: string): LocaleConfig;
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
  get: typeof getLocale;
};
export {};