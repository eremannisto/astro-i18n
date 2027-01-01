import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import type { AstroIntegration, AstroIntegrationLogger, IntegrationResolvedRoute } from "astro"

import {
  END_SLASH_SOURCE,
  FALLBACK_PATTERN,
  FILE_EXTENSION,
  LOCALE_PATTERN,
  NAME,
} from "./constants"
import { Config } from "./lib/config"
import { Declarations } from "./lib/declarations"
import { Output } from "./lib/output"
import { Script } from "./lib/script"
import { useSitemapConfig } from "./lib/sitemap"
import { Translations } from "./lib/translations"
import { createVitePlugin, RESOLVED_ID } from "./lib/vite"
import type { I18nConfig, PageRoute, ResolvedI18nConfig } from "./types"

export type {
  CookieConfig,
  DetectionMethod,
  I18nConfig,
  LocaleCode,
  LocaleConfig,
  LocaleDirection,
  LocaleFormat,
  LocaleInstance,
  TranslationKey,
  TranslationsConfig,
  TranslationValues,
} from "./types"
export type { HreflangLink } from "./lib/hreflang"

/**
 * The files in the pages folder that Astro serves at /: pages and endpoints.
 */
const ROOT_PAGES = ["index.astro", "index.md", "index.mdx", "index.html", "index.ts", "index.js"]

/**
 * Returns the path of the root page relative to the project root, for example
 * "src/pages/index.astro", or undefined when the site has no root page.
 */
function findRootPage(root: URL, srcDir: URL): string | undefined {
  const page = ROOT_PAGES.map((file) => new URL(`pages/${file}`, srcDir)).find((url) =>
    fs.existsSync(url)
  )
  return page && path.relative(fileURLToPath(root), fileURLToPath(page))
}

/**
 * Returns true when the pages folder has a 404 page, for example src/pages/404.astro
 * or src/pages/404/index.md.
 */
function hasNotFoundPage(srcDir: URL): boolean {
  const pages = new URL("pages/", srcDir)
  if (!fs.existsSync(pages)) return false
  return fs.readdirSync(pages).some((entry) => entry === "404" || entry.startsWith("404."))
}

/**
 * Returns the start of the path of the 404 page relative to the project root, for example
 * "src/pages/404." for src/pages/404.astro and src/pages/404.md. A build with an adapter
 * renders this page on demand. A prerendered 404 page is empty on hosts such as Vercel.
 */
function notFoundPagePrefix(root: URL, srcDir: URL): string {
  const pages = path.relative(fileURLToPath(root), fileURLToPath(new URL("pages/", srcDir)))
  return `${pages.replaceAll(path.sep, "/")}/404.`
}

type DevServer = Parameters<
  NonNullable<AstroIntegration["hooks"]["astro:server:setup"]>
>[0]["server"]

/**
 * Returns the regular expressions of the routes that serve a file: the endpoints whose pattern
 * ends in a file extension, for example /rss.xml or /[locale]/ere.pdf. The Astro router uses
 * the same rule, and a file has no slash at the end. A page with a dot, for example
 * /blog/v4.0, is not a file. The function removes the end slash that Astro 6 adds to the regex.
 */
function fileRoutes(routes: IntegrationResolvedRoute[]): string[] {
  return routes
    .filter((route) => route.type === "endpoint" && FILE_EXTENSION.test(route.pattern))
    .map((route) => route.patternRegex.source.replace(END_SLASH_SOURCE, "$"))
}

/**
 * Returns true for the route of a page of the site. The 404 and 500 pages, the fallback route
 * and the internal Astro routes, for example the server islands, are not pages of the site.
 */
function isSitePage(route: IntegrationResolvedRoute): boolean {
  return (
    route.type === "page" &&
    route.origin !== "internal" &&
    !["/404", "/500", FALLBACK_PATTERN].includes(route.pattern)
  )
}

/**
 * Returns the pages of the site with their regular expression, their render time, the index
 * flag of the file name and the shared flag. The index flag is the same as in the Astro router:
 * about/index.astro is an index page, and about.astro is not. A shared page is outside the
 * [locale] folder, for example /privacy.
 */
function pageRoutes(routes: IntegrationResolvedRoute[]): PageRoute[] {
  return routes.filter(isSitePage).map((route) => {
    const file = path.basename(route.entrypoint)
    return {
      pattern: route.patternRegex.source,
      prerendered: route.isPrerendered,
      index: file.slice(0, file.lastIndexOf(".")) === "index",
      shared: !route.pattern.startsWith(LOCALE_PATTERN),
    }
  })
}

/**
 * Makes the dev server load the virtual module again in each environment, and reloads the page.
 */
function reloadVirtualModule(server: DevServer): void {
  for (const environment of Object.values(server.environments)) {
    const module = environment.moduleGraph.getModuleById(RESOLVED_ID)
    if (module) environment.moduleGraph.invalidateModule(module)
  }
  server.ws.send({ type: "full-reload" })
}

/**
 * Reloads the translations in dev when a JSON file in the translations folder
 * changes, or when a file is added or removed.
 * Invalid data keeps the last valid translations and logs an error.
 */
function watchTranslations(
  server: DevServer,
  resolved: ResolvedI18nConfig,
  directory: string,
  logger: AstroIntegrationLogger,
  onReload: (data: Record<string, Record<string, string>>) => void
): void {
  server.watcher.add(directory)
  server.watcher.setMaxListeners(server.watcher.getMaxListeners() + 1)

  const reload = (file: string) => {
    if (path.dirname(file) !== directory || !file.endsWith(".json")) return

    try {
      const data = Translations.load(directory, resolved.locales)
      Translations.validate(data, resolved.locales, resolved.defaultLocale, logger)
      onReload(data)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      logger.error(`Failed to reload translations: ${message}`)
      return
    }
    reloadVirtualModule(server)
  }

  server.watcher.on("add", reload)
  server.watcher.on("change", reload)
  server.watcher.on("unlink", reload)
}

/**
 * The Astro integration. It adds the locale routes, the middleware and the
 * `virtual:astro-i18n/config` module, and moves the build output of the default locale.
 */
export default function i18n(config: I18nConfig): AstroIntegration {
  let resolved: ResolvedI18nConfig
  let translationData: Record<string, Record<string, string>> = {}
  let translationsDirectory: string | undefined
  let hasAdapter = false
  let onDemandNotFoundPage: string | undefined
  let clientDir: URL
  let devServer: DevServer | undefined

  return {
    name: NAME,
    hooks: {
      "astro:config:setup": ({
        config: astroConfig,
        command,
        updateConfig,
        injectRoute,
        injectScript,
        addMiddleware,
        logger,
      }) => {
        if (astroConfig.i18n) {
          logger.warn(
            "Astro's built-in i18n is configured. " +
              "Remove the i18n key from astro.config to avoid conflicts."
          )
        }

        Config.validate(config)
        translationsDirectory = Translations.directory(
          config.translations,
          astroConfig.root,
          astroConfig.srcDir
        )
        const rootPage = findRootPage(astroConfig.root, astroConfig.srcDir)
        resolved = Config.resolve(config, {
          base: astroConfig.base,
          trailingSlash: astroConfig.trailingSlash,
          serverIslandPrefix: astroConfig.serverIslands?.routePrefix,
          translations:
            translationsDirectory &&
            path.relative(fileURLToPath(astroConfig.root), translationsDirectory),
          hasRootPage: rootPage !== undefined,
          site: astroConfig.site,
          format: astroConfig.build.format,
          dev: command === "dev",
        })
        hasAdapter = Boolean(astroConfig.adapter)
        if (hasAdapter && command === "build") {
          onDemandNotFoundPage = notFoundPagePrefix(astroConfig.root, astroConfig.srcDir)
        }
        useSitemapConfig(resolved)

        // A user-owned root page replaces the locale detection at /.
        // Without a prefix, / belongs to the default locale home page.
        if (rootPage && !resolved.prefixDefaultLocale) {
          throw new Error(
            `${NAME} ${rootPage} has the same URL as the default locale home page. ` +
              "Remove it, or set prefixDefaultLocale to true."
          )
        }
        if (rootPage) {
          logger.info(`${rootPage} replaces the locale detection at /.`)
        }

        if (config.detection && !resolved.prefixDefaultLocale) {
          logger.warn(
            "The detection option has no effect without prefixDefaultLocale: true. " +
              "Paths without a prefix show the default locale."
          )
        }

        updateConfig({
          vite: {
            optimizeDeps: { exclude: ["@mannisto/astro-i18n"] },
            plugins: [
              createVitePlugin(
                () => resolved,
                () => translationData
              ),
            ],
          },
        })

        // The server redirects with an adapter, and in dev. A static build gets its redirects
        // from the root page and the 404 page that the build writes.
        const serverRedirects = hasAdapter || command === "dev"

        if (serverRedirects && resolved.detectRoot) {
          injectRoute({
            pattern: "/",
            entrypoint: "@mannisto/astro-i18n/internal/detect",
            prerender: false,
          })
        }

        // Without this route, the middleware gets no request headers for paths
        // that match only prerendered routes. Unprefixed dev cannot use it: a
        // rewrite from an on-demand route to a prerendered page is forbidden in dev.
        const fallbackRoute = resolved.prefixDefaultLocale
          ? serverRedirects
          : hasAdapter && command === "build"
        if (fallbackRoute) {
          injectRoute({
            pattern: FALLBACK_PATTERN,
            entrypoint: "@mannisto/astro-i18n/internal/fallback",
            prerender: false,
          })
        }

        if (!hasAdapter && resolved.prefixDefaultLocale && !hasNotFoundPage(astroConfig.srcDir)) {
          injectRoute({
            pattern: "/404",
            entrypoint: "@mannisto/astro-i18n/internal/not-found",
          })
        }

        if (resolved.cookie.enabled) {
          injectScript("head-inline", Script.cookie(resolved))
        }

        addMiddleware({ entrypoint: "@mannisto/astro-i18n/internal/middleware", order: "pre" })
      },

      "astro:route:setup": ({ route }) => {
        if (onDemandNotFoundPage && route.component.startsWith(onDemandNotFoundPage)) {
          route.prerender = false
        }
      },

      "astro:config:done": ({ config: astroConfig, logger, injectTypes }) => {
        clientDir = astroConfig.build.client
        if (translationsDirectory) {
          translationData = Translations.load(translationsDirectory, resolved.locales)
          Translations.validate(translationData, resolved.locales, resolved.defaultLocale, logger)
        }
        injectTypes({
          filename: "types.d.ts",
          content: Declarations.content(resolved, translationData[resolved.defaultLocale]),
        })
      },

      "astro:routes:resolved": ({ routes }) => {
        const files = fileRoutes(routes)
        const pages = pageRoutes(routes)
        const same =
          files.join() === resolved.fileRoutes.join() &&
          JSON.stringify(pages) === JSON.stringify(resolved.pageRoutes)
        if (same) return
        resolved.fileRoutes = files
        resolved.pageRoutes = pages
        if (devServer) reloadVirtualModule(devServer)
      },

      "astro:server:setup": ({ server, logger }) => {
        devServer = server
        if (!translationsDirectory) return
        watchTranslations(server, resolved, translationsDirectory, logger, (data) => {
          translationData = data
        })
      },

      "astro:build:done": ({ dir, logger }) => {
        if (!resolved.prefixDefaultLocale) {
          Output.moveDefaultLocale(hasAdapter ? clientDir : dir, resolved.defaultLocale)
          return
        }
        if (hasAdapter) return
        if (resolved.detectRoot) Output.writeDetectPage(dir, resolved)
        if (!Output.addRedirectScript(dir, resolved)) {
          logger.warn(
            "The build has no 404.html with a head element, so a static host cannot redirect " +
              "paths without a locale prefix. Add a 404 page with a <head> element."
          )
        }
      },
    },
  }
}
