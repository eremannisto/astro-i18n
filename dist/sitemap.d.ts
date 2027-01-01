import "./paths-ec28f0bf.js";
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
export declare const Sitemap: {
  /**
   * The `serialize` function for `@astrojs/sitemap`. The sitemap lists the pages of the
   * default locale with their prefix, for example /en/about. With prefixDefaultLocale
   * false, these URLs give a 404. The function changes them to /about, also in `links`.
   *
   * @example sitemap({ serialize: Sitemap.serialize })
   */
  serialize<Item extends SitemapItem>(item: Item): Item;
};
export type { SitemapItem };