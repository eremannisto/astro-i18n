import type { APIRoute } from "astro"
import { config } from "virtual:astro-i18n/config"

import { COOKIE_AGE } from "../constants"
import { Locale } from "../lib/locale"
import type { LocaleConfig } from "../types"

/**
 * Injected at `/` when a server adapter is configured and prefixDefaultLocale is true.
 *
 * Reads the locale cookie for a stored preference, falls back to `defaultLocale`
 * — never infers locale from `Accept-Language` or other headers. Sets the cookie
 * and redirects to the appropriate `/[locale]/` URL.
 */
export const prerender = false

export const GET: APIRoute = ({ cookies, redirect, url }) => {
  const supported = config.locales.map((localeConfig: LocaleConfig) => localeConfig.code)
  const stored = cookies.get("locale")?.value
  const locale = stored && supported.includes(stored) ? stored : config.defaultLocale

  cookies.set("locale", locale, {
    path: "/",
    maxAge: COOKIE_AGE,
    sameSite: "lax",
  })

  return redirect(Locale.url(locale) + url.search, 302)
}
