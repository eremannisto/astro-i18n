import { NAME } from "../constants"
import type { LocaleConfig, ResolvedI18nConfig } from "../types"
import { type PathConfig, Paths } from "./paths"

/**
 * The data of one hreflang link.
 */
export type HreflangLink = { href: string; hreflang: string }

/**
 * The parts of the configuration that the hreflang links depend on.
 */
type HreflangConfig = PathConfig & Pick<ResolvedI18nConfig, "detection" | "detectRoot">

/**
 * The parts of the configuration that tell if a page is outside the [locale] folder.
 */
type SharedConfig = PathConfig & Pick<ResolvedI18nConfig, "pageRoutes">

/**
 * Returns the path of the x-default link. The root page of a site with a prefix for each
 * locale and header detection opens the language of the visitor, so the home page links
 * to it. Other pages link to the default locale, the same as without header detection.
 */
function defaultPath(config: HreflangConfig, pathname: string): string {
  const home = Paths.localize(config, config.defaultLocale, "/")
  const path = Paths.localize(config, config.defaultLocale, pathname)
  const adaptiveRoot = config.detectRoot && config.detection.includes("header")
  if (adaptiveRoot && path === home) {
    return Paths.slash(config, Paths.add("/", config.base))
  }
  return path
}

export const Hreflang = {
  /**
   * Returns false for a pathname whose page has no locale versions: the 404 page, and a
   * page outside the [locale] folder, for example /privacy. A pathname with a locale prefix
   * always has links. Without a prefix, only the default locale page of a site without a
   * default locale prefix has links. The pathname can start with the Astro base.
   */
  hasLinks(config: SharedConfig, pathname: string): boolean {
    const path = Paths.strip(pathname, config.base)
    if (["/404", "/404/", "/404.html"].includes(path)) return false
    if (Paths.locale(config, pathname) !== undefined) return true
    const routes = Paths.routes(config, Paths.withoutHtml(config, path))
    return !config.prefixDefaultLocale && !routes.some((route) => route.shared)
  },

  /**
   * Returns the hreflang links of a page: one link for each locale of the page, and an
   * x-default link to the default locale. With header detection, the x-default link of the
   * home page goes to the root page. Without the default locale in the locales of the page,
   * there is no x-default link. Throws for an unknown locale code.
   *
   * @param pathname - The pathname of the page in any locale, for example "/fi/about".
   * @param site - The origin of the links, for example "https://example.com".
   * @param locales - The locales that have the page. The default is all locales.
   */
  links(
    config: HreflangConfig,
    pathname: string,
    site: string,
    locales: readonly string[] = config.locales.map((locale: LocaleConfig) => locale.code)
  ): HreflangLink[] {
    const unknown = locales.find(
      (code) => !config.locales.some((locale: LocaleConfig) => locale.code === code)
    )
    if (unknown !== undefined) {
      throw new Error(`${NAME} Locale.hreflang() got an unknown locale "${unknown}".`)
    }
    const links = config.locales
      .filter((locale: LocaleConfig) => locales.includes(locale.code))
      .map((locale: LocaleConfig) => ({
        href: new URL(Paths.localize(config, locale.code, pathname), site).href,
        hreflang: locale.lang ?? locale.code,
      }))
    if (!locales.includes(config.defaultLocale)) return links
    const href = new URL(defaultPath(config, pathname), site).href
    return [...links, { href, hreflang: "x-default" }]
  },
}
