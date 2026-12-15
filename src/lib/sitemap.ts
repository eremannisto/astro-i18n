import { NAME } from "../constants"
import { type PathConfig, Paths } from "./paths"

/**
 * The part of a `@astrojs/sitemap` item that `Sitemap.serialize` changes.
 */
export type SitemapItem = {
  url: string
  links?: { url: string; lang: string }[]
}

let active: PathConfig | undefined

/**
 * Gives `Sitemap.serialize` the configuration of the site. The integration calls it
 * in the astro:config:setup hook, before the sitemap integration serializes the URLs.
 */
export function useSitemapConfig(config: PathConfig): void {
  active = config
}

/**
 * Returns the URL of a page in its locale, the same as `Locale.url()` does. A URL
 * without a locale prefix stays unchanged.
 */
function localize(href: string, config: PathConfig): string {
  const url = new URL(href)
  const code = Paths.locale(config, url.pathname)
  if (!code) return href
  url.pathname = Paths.localize(config, code, url.pathname)
  return url.href
}

export const Sitemap = {
  /**
   * The `serialize` function for `@astrojs/sitemap`. The sitemap lists the pages of the
   * default locale with their prefix, for example /en/about. With prefixDefaultLocale
   * false, these URLs give a 404. The function changes them to /about, also in `links`.
   *
   * @example sitemap({ serialize: Sitemap.serialize })
   */
  serialize<Item extends SitemapItem>(item: Item): Item {
    if (!active) {
      throw new Error(
        `${NAME} Sitemap.serialize() needs the i18n() integration in the integrations of the Astro config.`
      )
    }
    const config = active
    return {
      ...item,
      url: localize(item.url, config),
      ...(item.links && {
        links: item.links.map((link) => ({ ...link, url: localize(link.url, config) })),
      }),
    }
  },
}
