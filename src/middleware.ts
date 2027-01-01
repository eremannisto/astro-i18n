import type { APIContext, MiddlewareNext } from "astro"
import { defineMiddleware } from "astro/middleware"
import { config } from "virtual:astro-i18n/config"

import { FALLBACK_PATTERN, FILE_EXTENSION, LOCALE_PATTERN } from "./constants"
import { Detection } from "./lib/detection"
import { Paths } from "./lib/paths"
import type { LocaleConfig } from "./types"

const codes = new Set(config.locales.map((localeConfig: LocaleConfig) => localeConfig.code))

/**
 * Returns true for pages outside the [locale] folder, for example /privacy or /api/data.
 * The 404 route and the fallback route also get locale paths, so they are not root routes.
 */
function isRootRoute(pattern: string): boolean {
  return !pattern.startsWith(LOCALE_PATTERN) && pattern !== "/404" && pattern !== FALLBACK_PATTERN
}

/**
 * Returns a path with a locale prefix and the Astro base: /about becomes /docs/fi/about.
 */
function prefixedPath(code: string, path: string): string {
  return Paths.slash(config, Paths.add(`/${code}${path}`, config.base))
}

/**
 * Returns true for a path that needs a slash at the end with trailingSlash "always", but that
 * Astro does not redirect: its last segment has a dot, for example /fi/blog/v4.0. Astro treats
 * the dot as a file extension, but its router matches the page only with the slash. A path
 * of a file route, for example /fi/ere.pdf, never needs the slash.
 */
function needsSlash(path: string): boolean {
  if (config.trailingSlash !== "always" || !FILE_EXTENSION.test(path)) return false
  if (Paths.isFile(config, path)) return false
  const page = `${path}/`
  return isPage(page) || (!config.prefixDefaultLocale && isPage(`/${config.defaultLocale}${page}`))
}

/**
 * Returns true when a page of the site has the path: a page outside the [locale] folder, or a
 * page in it when the first segment of the path is a locale code.
 */
function isPage(path: string): boolean {
  const locale = codes.has(path.split("/")[1])
  return Paths.routes(config, path).some((route) => route.shared || locale)
}

/**
 * Sends the request to the same URL with a slash at the end of the path, the same as Astro does
 * for a path without a dot. A GET request gets a 301. Other methods get a 308, which keeps
 * the method and the body.
 */
function addSlash(context: APIContext) {
  const status = context.request.method === "GET" ? 301 : 308
  return context.redirect(`${context.url.pathname}/${context.url.search}`, status)
}

export const onRequest = defineMiddleware((context, next) => {
  // Prerendered pages render at build time with their /[locale] path
  if (context.isPrerendered && !config.dev) return next()

  // A rewrite from this middleware runs the middleware again
  if (context.locals.i18nRewrite) return next()

  const path = Paths.strip(context.url.pathname, config.base)
  if (needsSlash(path)) return addSlash(context)
  if (isRootRoute(context.routePattern)) return next()

  const locale = path.split("/")[1]

  if (config.prefixDefaultLocale) {
    if (codes.has(locale)) return render(context, next)
    return Paths.isFile(config, path) ? notFound(context) : redirect(context, path)
  }

  if (locale === config.defaultLocale) return notFound(context)
  return codes.has(locale) ? render(context, next) : rewrite(context, next, path)
})

/**
 * Renders the page of a locale path. When only the fallback route matches, the path has no page.
 */
function render(context: APIContext, next: MiddlewareNext) {
  return context.routePattern === FALLBACK_PATTERN ? notFound(context) : next()
}

/**
 * prefixDefaultLocale: true. Sends a path without a locale prefix to the detected
 * locale or to the default locale: /about?id=12 becomes /en/about?id=12.
 * A GET or HEAD request gets a 302. Other methods get a 307, which keeps the method
 * and the body.
 */
function redirect(context: APIContext, path: string) {
  const { code } = Detection.locale(context.cookies, context.request)
  const target = prefixedPath(code, path) + context.url.search
  const status = ["GET", "HEAD"].includes(context.request.method) ? 302 : 307
  return Detection.redirect(context.redirect(target, status))
}

/**
 * prefixDefaultLocale: false. Renders the default locale page for a path
 * without a locale prefix: /about?id=12 shows /en/about?id=12.
 * The rewrite with next() keeps the Actions of a form: after `context.rewrite()`,
 * Astro does not run them.
 */
async function rewrite(context: APIContext, next: MiddlewareNext, path: string) {
  const target = prefixedPath(config.defaultLocale, path) + context.url.search
  const response = await next(target).catch(() => null)
  if (!response || isEmptyNotFound(response)) return notFound(context)
  return response
}

/**
 * Returns true for a 404 response without a body. Inside a rewrite, Astro 6 does not show
 * the 404 page for it. A 404 with a body stays as it is, for example a page that already
 * shows the 404 page: a second rewrite to /404 is a loop, and the page is empty.
 */
function isEmptyNotFound(response: Response): boolean {
  return response.status === 404 && response.body === null
}

/**
 * Renders the 404 page with a rewrite. When the site has no 404 page, the rewrite fails,
 * and an empty 404 makes Astro show its default 404 page.
 */
async function notFound(context: APIContext) {
  context.locals.i18nRewrite = true
  const response = await context.rewrite(Paths.add("/404", config.base)).catch(() => null)
  if (!response || response.status >= 500) return new Response(null, { status: 404 })
  return new Response(response.body, { status: 404, headers: response.headers })
}
