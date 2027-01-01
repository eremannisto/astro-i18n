import { COOKIE_AGE, NAME } from "../constants"
import type { I18nConfig, ResolvedI18nConfig } from "../types"
import { Language } from "./language"

/**
 * The facts of the Astro project that the resolved configuration depends on.
 */
type Project = {
  /**
   * The Astro base, for example "/docs/". The default is "/".
   */
  base?: string
  /**
   * The Astro trailingSlash option. The default is "ignore".
   */
  trailingSlash?: ResolvedI18nConfig["trailingSlash"]
  /**
   * The Astro serverIslands.routePrefix option. The default is "/_server-islands/".
   */
  serverIslandPrefix?: string
  /**
   * The path of the translations folder from the project root. Undefined when the site
   * has no translations.
   */
  translations?: string
  /**
   * True when the site has its own root page, for example src/pages/index.astro.
   */
  hasRootPage?: boolean
  /**
   * The Astro site option, for example "https://example.com".
   */
  site?: string
  /**
   * The Astro build.format option. The default is "directory".
   */
  format?: ResolvedI18nConfig["format"]
  /**
   * True when the Astro command is "dev".
   */
  dev?: boolean
}

export const Config = {
  /**
   * Adds the defaults and the facts of the Astro project to the user configuration.
   */
  resolve(config: I18nConfig, project: Project = {}): ResolvedI18nConfig {
    const prefixDefaultLocale = config.prefixDefaultLocale ?? false
    const detection = config.detection ?? ["cookie"]
    const strict = typeof config.translations === "object" ? config.translations.strict : undefined
    return {
      locales: config.locales,
      defaultLocale: config.defaultLocale ?? config.locales[0].code,
      prefixDefaultLocale,
      base: (project.base ?? "/").replace(/\/+$/, ""),
      trailingSlash: project.trailingSlash ?? "ignore",
      internalRoutes: [project.serverIslandPrefix ?? "/_server-islands/", "/_actions/"],
      fileRoutes: [],
      pageRoutes: [],
      translations: project.translations,
      detection,
      cookie: {
        name: config.cookie?.name ?? "locale",
        maxAge: config.cookie?.maxAge ?? COOKIE_AGE,
        enabled: prefixDefaultLocale && detection.includes("cookie"),
      },
      site: project.site,
      format: project.format ?? "directory",
      dev: project.dev ?? false,
      strictKeys: strict ?? true,
      detectRoot: prefixDefaultLocale && !project.hasRootPage,
    }
  },

  /**
   * Throws for an invalid user configuration.
   */
  validate(config: I18nConfig): void {
    if (!config.locales || config.locales.length === 0) {
      throw new Error(`${NAME} No locales defined.`)
    }

    for (const locale of config.locales) {
      if (!locale.code) {
        throw new Error(`${NAME} A locale is missing a code.`)
      }

      if (!/^[a-zA-Z0-9-]+$/.test(locale.code)) {
        throw new Error(
          `${NAME} Locale code "${locale.code}" contains invalid characters. Only letters, numbers, and hyphens are allowed.`
        )
      }

      if ("hreflang" in locale) {
        throw new Error(
          `${NAME} Locale "${locale.code}" has the field "hreflang". Version 4 renamed it to ` +
            `"lang". Change it to { code: "${locale.code}", lang: "${String(locale.hreflang)}" }.`
        )
      }

      if (locale.lang !== undefined && !Language.isValid(locale.lang)) {
        throw new Error(
          `${NAME} Locale "${locale.code}" has the lang "${locale.lang}", ` +
            'which is not a valid BCP 47 language tag. Use a tag such as "en-GB".'
        )
      }

      if (locale.lang === undefined && !Language.isValid(locale.code)) {
        throw new Error(
          `${NAME} Locale code "${locale.code}" is not a valid BCP 47 language tag. The hreflang ` +
            "links and the lang attribute need a valid tag. Use a valid tag as the code, for " +
            `example "en" or "en-US", or add a valid lang, for example { code: "${locale.code}", lang: "en" }.`
        )
      }

      if (locale.direction && locale.direction !== "ltr" && locale.direction !== "rtl") {
        throw new Error(
          `${NAME} Locale "${locale.code}" has an invalid direction "${String(locale.direction)}". Must be "ltr" or "rtl".`
        )
      }
    }

    const codes = config.locales.map((localeConfig) => localeConfig.code)
    const duplicates = codes.filter((code, index) => codes.indexOf(code) !== index)
    if (duplicates.length > 0) {
      throw new Error(`${NAME} Duplicate locale codes: ${duplicates.join(", ")}.`)
    }

    if (config.defaultLocale && !codes.includes(config.defaultLocale)) {
      throw new Error(`${NAME} defaultLocale "${config.defaultLocale}" not found in locales.`)
    }

    if ("strictTypes" in config) {
      const strict = String(config.strictTypes)
      throw new Error(
        `${NAME} Version 4 moved the strictTypes option into the translations option. ` +
          `Change it to translations: { strict: ${strict} }.`
      )
    }

    if ("cookieName" in config) {
      const name = JSON.stringify(String(config.cookieName))
      throw new Error(
        `${NAME} Version 4 moved the cookieName option into the cookie option. ` +
          `Change it to cookie: { name: ${name} }.`
      )
    }

    const { name, maxAge } = config.cookie ?? {}
    if (name !== undefined && !/^[\w-]+$/.test(name)) {
      throw new Error(
        `${NAME} The cookie name "${name}" is not a valid cookie name. ` +
          "Use letters, numbers, hyphens and underscores."
      )
    }

    if (maxAge !== undefined && !(Number.isInteger(maxAge) && maxAge > 0)) {
      throw new Error(
        `${NAME} The cookie maxAge "${String(maxAge)}" is not valid. ` +
          "Use a number of seconds that is an integer and more than 0."
      )
    }

    for (const [index, method] of (config.detection ?? []).entries()) {
      if (method !== "cookie" && method !== "header") {
        throw new Error(
          `${NAME} The detection method "${String(method)}" is not valid. Use "cookie" or "header".`
        )
      }
      if (config.detection?.indexOf(method) !== index) {
        throw new Error(`${NAME} The detection method "${method}" is in the list two times.`)
      }
    }
  },
}
