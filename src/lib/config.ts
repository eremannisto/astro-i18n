import { NAME } from "../constants"
import type { I18nConfig, ResolvedI18nConfig } from "../types"

export const Config = {
  /**
   * Applies defaults to the raw user config and returns a fully resolved config.
   * The base and the trailing slash are the Astro options, e.g. "/docs/" and "always".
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
    }
  },

  /**
   * Validates the full config before it is resolved.
   */
  validate(config: I18nConfig): void {
    // Locales must be defined and each code must be non-empty
    if (!config.locales || config.locales.length === 0) {
      throw new Error(`${NAME} No locales defined.`)
    }

    for (const locale of config.locales) {
      // Locale code must be defined
      if (!locale.code) {
        throw new Error(`${NAME} A locale is missing a code.`)
      }

      // Locale code must be valid
      if (!/^[a-zA-Z0-9-]+$/.test(locale.code)) {
        throw new Error(
          `${NAME} Locale code "${locale.code}" contains invalid characters. Only letters, numbers, and hyphens are allowed.`
        )
      }

      // Locale direction must be valid
      if (locale.direction && locale.direction !== "ltr" && locale.direction !== "rtl") {
        throw new Error(
          `${NAME} Locale "${locale.code}" has an invalid direction "${String(locale.direction)}". Must be "ltr" or "rtl".`
        )
      }
    }

    // Locales must be unique
    const codes = config.locales.map((localeConfig) => localeConfig.code)
    const duplicates = codes.filter((code, index) => codes.indexOf(code) !== index)
    if (duplicates.length > 0) {
      throw new Error(`${NAME} Duplicate locale codes: ${duplicates.join(", ")}.`)
    }

    // Default locale must exist in the locales array
    if (config.defaultLocale && !codes.includes(config.defaultLocale)) {
      throw new Error(`${NAME} defaultLocale "${config.defaultLocale}" not found in locales.`)
    }
  },
}
