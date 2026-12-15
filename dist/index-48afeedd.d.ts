import { AstroIntegration } from "astro";
import { r as I18nConfig } from "./types-23c7d6d0.js";
/**
 * The part of a `@astrojs/sitemap` item that `Sitemap.serialize` changes.
 */
type SitemapItem = {
  url: string;
  links?: {
    url: string;
    lang: string;
  }[];
};
declare const Sitemap: {
  /**
   * The `serialize` function for `@astrojs/sitemap`. The sitemap lists the pages of the
   * default locale with their prefix, for example /en/about. With prefixDefaultLocale
   * false, these URLs give a 404. The function changes them to /about, also in `links`.
   *
   * @example sitemap({ serialize: Sitemap.serialize })
   */
  serialize<Item extends SitemapItem>(item: Item): Item;
};
/**
 * The Astro integration. It adds the locale routes, the middleware and the
 * `virtual:astro-i18n/config` module, and moves the build output of the default locale.
 */
declare function i18n(config: I18nConfig): AstroIntegration;
export { Sitemap as n, SitemapItem as r, i18n as t };