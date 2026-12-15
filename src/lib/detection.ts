import type { AstroCookies } from "astro"
import { config } from "virtual:astro-i18n/config"

import type { DetectionMethod, LocaleConfig } from "../types"

/**
 * The source of a detected locale. "default" means that no detection method found a locale.
 */
export type DetectionSource = "cookie" | "header" | "default"

const codes = new Set(config.locales.map((localeConfig: LocaleConfig) => localeConfig.code))

export const Detection = {
  /**
   * Returns the languages of an Accept-Language header, from the highest quality value
   * to the lowest. Languages with the same quality keep their order. The function
   * removes "*" and the languages with the quality 0.
   *
   * @example Detection.languages("fi-FI,en;q=0.5") returns ["fi-FI", "en"]
   */
  languages(header: string | null): string[] {
    if (!header) return []
    return header
      .split(",")
      .map((part) => {
        const [language, ...parameters] = part.split(";").map((value) => value.trim())
        const quality = parameters.find((parameter) => parameter.startsWith("q="))
        return { language, quality: quality ? Number(quality.slice(2)) : 1 }
      })
      .filter(({ language, quality }) => language && language !== "*" && quality > 0)
      .sort((first, second) => second.quality - first.quality)
      .map(({ language }) => language)
  },

  /**
   * Returns the code of the first locale that matches a language, in the order of the
   * languages. The language tag of a locale is its hreflang, or its code. A language
   * matches a tag that is the same, or that is a shorter form of it: "fi-FI" matches "fi".
   * As the last step, a language matches a tag with the same primary language: "en-US"
   * matches "en-GB". The case of the letters is not important.
   */
  match(languages: readonly string[], locales: readonly LocaleConfig[]): string | undefined {
    const tags = locales.map((locale) => (locale.hreflang ?? locale.code).toLowerCase())
    for (const language of languages) {
      const subtags = language.toLowerCase().split("-")
      for (let length = subtags.length; length > 0; length--) {
        const index = tags.indexOf(subtags.slice(0, length).join("-"))
        if (index !== -1) return locales[index].code
      }
      const index = tags.findIndex((tag) => tag.split("-")[0] === subtags[0])
      if (index !== -1) return locales[index].code
    }
    return undefined
  },

  /**
   * Returns the locale of a request without a locale prefix, and its source.
   * The detection methods of the configuration run in order.
   */
  locale(cookies: AstroCookies, request: Request): { code: string; source: DetectionSource } {
    for (const method of config.detection) {
      if (method === "cookie") {
        const stored = cookies.get(config.cookieName)?.value
        if (stored && codes.has(stored)) return { code: stored, source: "cookie" }
      } else {
        const languages = Detection.languages(request.headers.get("accept-language"))
        const code = Detection.match(languages, config.locales)
        if (code) return { code, source: "header" }
      }
    }
    return { code: config.defaultLocale, source: "default" }
  },

  /**
   * Adds the cache headers to a locale redirect. The target depends on the request,
   * so a cache must not give the redirect of one visitor to another visitor.
   */
  redirect(response: Response): Response {
    const vary = config.detection.map((method: DetectionMethod) =>
      method === "cookie" ? "Cookie" : "Accept-Language"
    )
    if (vary.length > 0) response.headers.set("Vary", vary.join(", "))
    response.headers.set("Cache-Control", "private, no-store")
    return response
  },
}
