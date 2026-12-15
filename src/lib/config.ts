import { NAME } from "../constants"
import type { I18nConfig, ResolvedI18nConfig } from "../types"
import { Language } from "./language"

export const Config = {
  /**
   * Returns the warnings of a configuration that works, but gives a result that is not
   * correct. A locale code that is not a valid BCP 47 language tag gives invalid hreflang
   * links. Version 4 will make this an error.
   */
  warnings(config: I18nConfig): string[] {
    return config.locales
      .filter((locale) => locale.code && locale.hreflang === undefined)
      .filter((locale) => !Language.isValid(locale.code))
      .map(
        (locale) =>
          `Locale code "${locale.code}" is not a valid BCP 47 language tag, so its hreflang ` +
          `links are not valid. Use a code such as "en", "fi" or "en-US". To keep the code in ` +
          `the URLs, add a valid hreflang, for example { code: "${locale.code}", hreflang: "en" }.`
      )
  },

  /**
   * Adds the defaults to the user configuration. The base and the trailing slash
   * are the Astro options, for example "/docs/" and "always".
   */
  resolve(
    config: I18nConfig,
    base = "/",
    trailingSlash: ResolvedI18nConfig["trailingSlash"] = "ignore"
  ): ResolvedI18nConfig {
    return {
      locales: config.locales,
      defaultLocale: config.defaultLocale ?? config.locales[0].code,
      prefixDefaultLocale: config.prefixDefaultLocale ?? false,
      base: base.replace(/\/+$/, ""),
      trailingSlash,
      translations: config.translations,
      detection: config.detection ?? ["cookie"],
      cookieName: config.cookieName ?? "locale",
      strictTypes: config.strictTypes ?? false,
      detectRoot: false,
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

      if (locale.hreflang !== undefined && !Language.isValid(locale.hreflang)) {
        throw new Error(
          `${NAME} Locale "${locale.code}" has the hreflang "${locale.hreflang}", ` +
            'which is not a valid BCP 47 language tag. Use a tag such as "en-GB".'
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

    if (config.cookieName !== undefined && !/^[\w-]+$/.test(config.cookieName)) {
      throw new Error(
        `${NAME} The cookieName "${config.cookieName}" is not a valid cookie name. ` +
          "Use letters, numbers, hyphens and underscores."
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
