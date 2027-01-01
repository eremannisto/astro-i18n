import { config } from "virtual:astro-i18n/config"

import { NAME } from "../constants"
import type { LocaleCode, LocaleConfig } from "../types"
import { Paths } from "./paths"

/**
 * Stores a locale in the locale cookie, with the name and the lifetime of the cookie option.
 * The cookie is secure on HTTPS. The write is synchronous, so the cookie exists before the
 * browser opens the next page.
 */
function storeCookie(code: string): void {
  const { name, maxAge } = config.cookie
  const secure = window.location.protocol === "https:" ? "; Secure" : ""
  document.cookie = `${name}=${code}; path=/; SameSite=Lax; Max-Age=${maxAge}${secure}`
}

/**
 * The browser part of `Locale`: it reads the locale of a URL, makes locale URLs and
 * switches the locale. It has no translations, so the browser gets less code.
 */
export const Locale = {
  /**
   * The codes of all locales, in the order of the configuration.
   */
  get supported(): LocaleCode[] {
    return config.locales.map((localeConfig: LocaleConfig) => localeConfig.code)
  },

  /**
   * The code of the default locale.
   */
  get defaultLocale(): LocaleCode {
    return config.defaultLocale
  },

  /**
   * The configurations of all locales, in the order of the configuration.
   */
  get all(): LocaleConfig[] {
    return config.locales
  },

  /**
   * Returns true when the code is a locale code of the configuration. After a true result,
   * TypeScript treats the code as a `LocaleCode`.
   *
   * @example if (Locale.has(value)) Locale.url(value, "/about")
   */
  has(code: string): code is LocaleCode {
    return config.locales.some((localeConfig: LocaleConfig) => localeConfig.code === code)
  },

  /**
   * Returns the locale code of a URL. A URL without a known locale prefix
   * gets the default locale.
   */
  fromURL(url: URL): LocaleCode {
    return Paths.locale(config, url.pathname) ?? config.defaultLocale
  },

  /**
   * Returns the path of a page in a locale, with the Astro base. The path can have
   * a base and a locale prefix: the function replaces them. The default locale has
   * no prefix when prefixDefaultLocale is false. The slash at the end follows
   * the Astro trailingSlash option. The query and the hash stay unchanged.
   * Throws for an unknown code.
   */
  url(code: string, path = "/"): string {
    Locale.get(code)
    return Paths.localize(config, code, path)
  },

  /**
   * Opens the page in a locale. Without a path, the function uses the current page with
   * its query and hash. When the locale cookie has an effect, the function first stores
   * the locale in it. Throws for an unknown code. It works only in the browser.
   */
  switch(code: string, path?: string): void {
    Locale.get(code)
    if (typeof window === "undefined") {
      console.warn(`${NAME} Locale.switch() can only be called in the browser.`)
      return
    }
    const { pathname, search, hash } = window.location
    if (config.cookie.enabled) storeCookie(code)
    window.location.assign(Locale.url(code, path ?? pathname + search + hash))
  },

  /**
   * Returns the configuration of one locale. Throws for an unknown code.
   */
  get(code: string): LocaleConfig {
    const found = config.locales.find((localeConfig: LocaleConfig) => localeConfig.code === code)
    if (!found) throw new Error(`${NAME} Locale "${code}" not found.`)
    return found
  },
}
