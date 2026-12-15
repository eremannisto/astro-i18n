import type { APIRoute } from "astro"
import { config } from "virtual:astro-i18n/config"

import { COOKIE_AGE } from "../constants"
import { Detection } from "../lib/detection"
import { Locale } from "../lib/locale"

export const prerender = false

/**
 * The root route when the site has a server adapter and prefixDefaultLocale is true.
 * Sends the browser to the detected locale, or to the default locale.
 *
 * With header detection, the cookie stores only a stored or a detected locale. The default
 * locale is not stored, so a later visit with other browser languages gets a new detection.
 */
export const GET: APIRoute = ({ cookies, redirect, request, url }) => {
  const { code, source } = Detection.locale(cookies, request)

  const storesLocale = config.detection.includes("cookie")
  if (storesLocale && (source !== "default" || !config.detection.includes("header"))) {
    cookies.set(config.cookieName, code, {
      path: "/",
      maxAge: COOKIE_AGE,
      sameSite: "lax",
    })
  }

  return Detection.redirect(redirect(Locale.url(code) + url.search, 302))
}
