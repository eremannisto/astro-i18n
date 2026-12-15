import { config } from "virtual:astro-i18n/config"

import { COOKIE_AGE, NAME } from "../constants"
import type { LocaleCode, LocaleConfig } from "../types"
import { Paths } from "./paths"

/**
 * Sets a cookie with the Cookie Store API. A browser without the API gets document.cookie.
 */
function setCookie(name: string, value: string): void {
  if ("cookieStore" in window) {
    void window.cookieStore.set({
      name,
      value,
      path: "/",
      sameSite: "lax",
      expires: Date.now() + COOKIE_AGE * 1000,
    })
    return
  }
  document.cookie = `${name}=${value}; path=/; SameSite=Lax; Max-Age=${COOKIE_AGE}`
}

function getLocale(): LocaleConfig[]
function getLocale(code: string): LocaleConfig
function getLocale(code?: string): LocaleConfig | LocaleConfig[] {
  if (code) {
    const found = config.locales.find((localeConfig: LocaleConfig) => localeConfig.code === code)
    if (!found) throw new Error(`${NAME} Locale "${code}" not found.`)
    return found
  }
  return config.locales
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
   * the Astro trailingSlash option.
   */
  url(locale: string, path = "/"): string {
    return Paths.localize(config, locale, path)
  },

  /**
   * Stores the locale in the locale cookie and opens the page in that locale.
   * Without a path, the function uses the current page. It works only in the browser.
   */
  switch(locale: string, path?: string): void {
    if (typeof window === "undefined") {
      console.warn(`${NAME} Locale.switch() can only be called in the browser.`)
      return
    }
    if (!config.locales.some((localeConfig: LocaleConfig) => localeConfig.code === locale)) {
      console.error(`${NAME} Locale.switch() got an unknown locale "${locale}".`)
      return
    }
    setCookie(config.cookieName, locale)
    window.location.assign(Locale.url(locale, path ?? window.location.pathname))
  },

  /**
   * Returns the configuration of one locale, or of all locales without a code.
   * Throws for an unknown code.
   */
  get: getLocale,
}
