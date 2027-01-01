import type { PageRoute, ResolvedI18nConfig } from "../types"

/**
 * The parts of the configuration that the paths of the site depend on.
 */
export type PathConfig = Pick<
  ResolvedI18nConfig,
  | "locales"
  | "defaultLocale"
  | "prefixDefaultLocale"
  | "base"
  | "trailingSlash"
  | "fileRoutes"
  | "format"
>

/**
 * The parts of the configuration that tell if a path is a file.
 */
type FileConfig = Pick<PathConfig, "fileRoutes" | "prefixDefaultLocale" | "defaultLocale">

/**
 * The parts of the configuration that the public path of a page depends on.
 */
type PageConfig = PathConfig & Pick<ResolvedI18nConfig, "pageRoutes">

function isLocale(config: PathConfig, segment: string): boolean {
  return config.locales.some((locale) => locale.code === segment)
}

/**
 * Splits a path into the pathname and the part after it: the query and the hash.
 * For example, /about?id=12#top gives /about and ?id=12#top.
 */
function split(path: string): [pathname: string, rest: string] {
  const end = path.search(/[?#]/)
  return end === -1 ? [path, ""] : [path.slice(0, end), path.slice(end)]
}

/**
 * Returns a pathname that starts with one slash, with one slash between the segments.
 * A backslash is a slash, the same as in the browser. So //example.com/x and
 * /\example.com/x become /example.com/x, a path on the same site.
 */
function normalize(pathname: string): string {
  return `/${pathname}`.replace(/[\\/]+/g, "/")
}

/**
 * Removes the slashes at the end of a path, but keeps the root /.
 * A regular expression such as /\/+$/ is slow for a path with many slashes.
 */
function removeEndSlashes(path: string): string {
  let end = path.length
  while (end > 1 && path[end - 1] === "/") end--
  return path.slice(0, end)
}

export const Paths = {
  /**
   * Removes the Astro base from a pathname: /docs/fi/about becomes /fi/about.
   */
  strip(pathname: string, base: string): string {
    if (!base) return pathname
    if (pathname === base) return "/"
    if (pathname.startsWith(`${base}/`)) return pathname.slice(base.length)
    return pathname
  },

  /**
   * Adds the Astro base to a path: /fi/about becomes /docs/fi/about.
   */
  add(path: string, base: string): string {
    return `${base}${path}`
  },

  /**
   * Adds or removes the slash at the end of a path, the same as the Astro trailingSlash
   * option. With "ignore", the path stays unchanged. The root stays unchanged. A file,
   * for example /rss.xml, never has a slash at the end, the same as in the Astro router.
   * The path can start with the Astro base.
   */
  slash(config: PathConfig, path: string): string {
    if (path === "/") return path
    if (Paths.isFile(config, Paths.strip(path, config.base))) return removeEndSlashes(path)
    if (config.trailingSlash === "always") return path.endsWith("/") ? path : `${path}/`
    if (config.trailingSlash === "never") return removeEndSlashes(path)
    return path
  },

  /**
   * Returns the public path of a page, for a canonical link. "always" adds the slash at the end,
   * and "never" removes it. With "ignore", a prerendered page gets the form of its build output:
   * a slash for a folder with an index.html file, and no slash for an .html file. That is a
   * slash with build.format "directory", no slash with "file", and with "preserve" a slash only
   * for an index page. A page that renders on demand keeps the form of the request. The root and
   * the files stay unchanged. The path can start with the Astro base.
   */
  page(config: PathConfig, path: string, page: Pick<PageRoute, "prerendered" | "index">): string {
    const pathname = Paths.withoutHtml(config, path)
    if (pathname === "/" || Paths.isFile(config, Paths.strip(pathname, config.base))) {
      return pathname
    }
    if (config.trailingSlash === "ignore" && !page.prerendered) return pathname
    const folder = config.format === "directory" || (config.format === "preserve" && page.index)
    const slash = config.trailingSlash === "always" || (config.trailingSlash === "ignore" && folder)
    if (!slash) return removeEndSlashes(pathname)
    return pathname.endsWith("/") ? pathname : `${pathname}/`
  },

  /**
   * Returns the page routes that match a path without the Astro base, in the order of the Astro
   * router. A route matches the path with or without the slash at the end, because the build
   * URL of a page can have another form than the route.
   */
  routes(config: PageConfig, path: string): PageRoute[] {
    const pathname = removeEndSlashes(path)
    const forms = pathname === "/" ? ["/"] : [pathname, `${pathname}/`]
    return config.pageRoutes.filter((route) => {
      const pattern = new RegExp(route.pattern)
      return forms.some((form) => pattern.test(form))
    })
  },

  /**
   * Removes the ".html" that Astro adds to the URL of a prerendered page with build.format
   * "file" or "preserve": /fi/about.html becomes /fi/about, /fi.html becomes /fi, and
   * /index.html becomes /. A file route, for example /feed.html, keeps its name.
   * The path can start with the Astro base.
   */
  withoutHtml(config: FileConfig & Pick<PathConfig, "base">, path: string): string {
    if (!path.endsWith(".html") || Paths.isFile(config, Paths.strip(path, config.base))) {
      return path
    }
    const page = path.slice(0, -".html".length)
    return page.endsWith("/index") ? page.slice(0, -"index".length) : page
  },

  /**
   * Returns true for the path of a file, without the Astro base: the path matches an endpoint
   * route whose pattern ends in a file extension, for example /rss.xml. Astro uses the same rule.
   * The slashes at the end have no effect. A page with a dot, for example /blog/v4.0, is not a file.
   * When the default locale has no prefix, /rss.xml is also the file of /[locale]/rss.xml.
   */
  isFile(config: FileConfig, path: string): boolean {
    const pathname = removeEndSlashes(path)
    const paths = config.prefixDefaultLocale
      ? [pathname]
      : [pathname, `/${config.defaultLocale}${pathname}`]
    return config.fileRoutes.some((source) => {
      const route = new RegExp(source)
      return paths.some((candidate) => route.test(candidate))
    })
  },

  /**
   * Returns the locale code of the prefix of a pathname, or undefined when the
   * pathname has no locale prefix. The pathname can start with the Astro base, and it can
   * end with the ".html" of a build with build.format "file", for example /fi.html.
   */
  locale(config: PathConfig, pathname: string): string | undefined {
    const first = Paths.strip(Paths.withoutHtml(config, pathname), config.base).split("/")[1]
    return isLocale(config, first) ? first : undefined
  },

  /**
   * Returns the path of a page in a locale, with the Astro base. The path can have
   * a base and a locale prefix: the function replaces them. The default locale has
   * no prefix when prefixDefaultLocale is false. The slash at the end follows
   * the Astro trailingSlash option. The query and the hash stay unchanged.
   * The result is always a path on the same site.
   */
  localize(config: PathConfig, code: string, path: string): string {
    const [pathname, rest] = split(path)
    const clean = Paths.strip(normalize(pathname), config.base)
    const segments = clean.split("/")
    const stripped = isLocale(config, segments[1]) ? `/${segments.slice(2).join("/")}` : clean
    const prefixed = stripped === "/" ? `/${code}/` : `/${code}${stripped}`
    const localized =
      code === config.defaultLocale && !config.prefixDefaultLocale ? stripped : prefixed
    return Paths.slash(config, Paths.add(localized, config.base)) + rest
  },
}
