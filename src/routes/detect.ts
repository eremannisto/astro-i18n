import type { APIRoute } from "astro"
import { config } from "virtual:astro-i18n/config"

import { Detection } from "../lib/detection"
import { Paths } from "../lib/paths"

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

  if (config.cookie.enabled && (source !== "default" || !config.detection.includes("header"))) {
    cookies.set(config.cookie.name, code, {
      path: "/",
      maxAge: config.cookie.maxAge,
      sameSite: "lax",
      secure: url.protocol === "https:",
    })
  }

  return Detection.redirect(redirect(Paths.localize(config, code, "/") + url.search, 302))
}
