import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import type { AstroIntegration, AstroIntegrationLogger } from "astro"

import { FALLBACK_PATTERN, NAME } from "./constants"
import { Config } from "./lib/config"
import { Declarations } from "./lib/declarations"
import { Output } from "./lib/output"
import { useSitemapConfig } from "./lib/sitemap"
import { Translations } from "./lib/translations"
import { createVitePlugin, RESOLVED_ID } from "./lib/vite"
import type { I18nConfig, ResolvedI18nConfig } from "./types"

export { Sitemap, type SitemapItem } from "./lib/sitemap"

export type {
  DetectionMethod,
  I18nConfig,
  LocaleCode,
  LocaleConfig,
  LocaleDirection,
  LocaleFormat,
  LocaleInstance,
  TranslationKey,
  TranslationValues,
} from "./types"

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
 * Reloads the translations in dev when a JSON file in the translations folder
 * changes, or when a file is added or removed.
 * Invalid data keeps the last valid translations and logs an error.
 */
function watchTranslations(
  server: Parameters<NonNullable<AstroIntegration["hooks"]["astro:server:setup"]>>[0]["server"],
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

    const module = server.moduleGraph.getModuleById(RESOLVED_ID)
    if (!module) return
    server.moduleGraph.invalidateModule(module)
    server.ws.send({ type: "full-reload" })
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
  let clientDir: URL
  let site: string | undefined

  return {
    name: NAME,
    hooks: {
      "astro:config:setup": ({
        config: astroConfig,
        command,
        updateConfig,
        injectRoute,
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
        for (const warning of Config.warnings(config)) logger.warn(warning)
        resolved = Config.resolve(config, astroConfig.base, astroConfig.trailingSlash)
        hasAdapter = Boolean(astroConfig.adapter)
        useSitemapConfig(resolved)
        if (resolved.translations) {
          const legacy = Translations.legacyDirectory(resolved.translations, astroConfig.root)
          if (legacy) {
            logger.warn(
              `The translations path "${resolved.translations}" now starts at the project root. ` +
                `The integration uses ${legacy} for now. Change the path to start at the root.`
            )
          }
          translationsDirectory =
            legacy ?? Translations.directory(resolved.translations, astroConfig.root)
        }

        // A user-owned root page replaces the locale detection at /.
        // Without a prefix, / belongs to the default locale home page.
        const rootPage = findRootPage(astroConfig.root, astroConfig.srcDir)
        if (rootPage && !resolved.prefixDefaultLocale) {
          throw new Error(
            `${NAME} ${rootPage} has the same URL as the default locale home page. ` +
              "Remove it, or set prefixDefaultLocale to true."
          )
        }
        if (rootPage) {
          logger.info(`${rootPage} replaces the locale detection at /.`)
        }
        resolved.detectRoot = resolved.prefixDefaultLocale && !rootPage

        if (config.detection && !resolved.prefixDefaultLocale) {
          logger.warn(
            "The detection option has no effect without prefixDefaultLocale: true. " +
              "Paths without a prefix show the default locale."
          )
        }

        if ("ignore" in config) {
          logger.warn(
            'The "ignore" option was removed in v3. The middleware now skips all pages ' +
              "outside the [locale] folder. Remove the option from your config."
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

        if (hasAdapter && resolved.detectRoot) {
          injectRoute({
            pattern: "/",
            entrypoint: "@mannisto/astro-i18n/routes/detect",
            prerender: false,
          })
        }

        // Without this route, the middleware gets no request headers for paths
        // that match only prerendered routes. Unprefixed dev cannot use it: a
        // rewrite from an on-demand route to a prerendered page is forbidden in dev.
        if (hasAdapter && (command === "build" || resolved.prefixDefaultLocale)) {
          injectRoute({
            pattern: FALLBACK_PATTERN,
            entrypoint: "@mannisto/astro-i18n/routes/fallback",
            prerender: false,
          })
        }

        // A static site with a prefix for each locale gets all its redirects from the build output
        if (hasAdapter || !resolved.prefixDefaultLocale) {
          addMiddleware({ entrypoint: "@mannisto/astro-i18n/middleware", order: "pre" })
        }
      },

      "astro:config:done": ({ config: astroConfig, logger, injectTypes }) => {
        clientDir = astroConfig.build.client
        site = astroConfig.site
        if (translationsDirectory) {
          translationData = Translations.load(translationsDirectory, resolved.locales)
          Translations.validate(translationData, resolved.locales, resolved.defaultLocale, logger)
        }
        injectTypes({
          filename: "types.d.ts",
          content: Declarations.content(resolved, translationData[resolved.defaultLocale]),
        })
      },

      "astro:server:setup": ({ server, logger }) => {
        if (!translationsDirectory) return
        watchTranslations(server, resolved, translationsDirectory, logger, (data) => {
          translationData = data
        })
      },

      "astro:build:done": ({ dir }) => {
        if (!resolved.prefixDefaultLocale) {
          Output.moveDefaultLocale(hasAdapter ? clientDir : dir, resolved.defaultLocale)
        } else if (!hasAdapter && resolved.detectRoot) {
          Output.writeDetectPage(dir, resolved, site)
        }
      },
    },
  }
}
