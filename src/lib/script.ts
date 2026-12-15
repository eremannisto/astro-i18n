import type { LocaleConfig, ResolvedI18nConfig } from "../types"

/**
 * The browser code of the redirect. It runs as an inline script, so it cannot import
 * modules. `Detection.match` on the server has the same matching rules, and the unit
 * tests check both with the same cases.
 */
const SOURCE = `
  const pathname = window.location.pathname.slice(options.base.length) || "/";
  const first = pathname.split("/").find(Boolean);
  const slash = (path) => {
    if (options.trailingSlash !== "always" && options.trailingSlash !== "never") return path;
    if (path.split("/").pop().includes(".")) return path;
    if (options.trailingSlash === "always") return path.endsWith("/") ? path : path + "/";
    let end = path.length;
    while (end > 1 && path[end - 1] === "/") end--;
    return path.slice(0, end);
  };
  const match = (languages) => {
    for (const language of languages) {
      const subtags = language.toLowerCase().split("-");
      for (let length = subtags.length; length > 0; length--) {
        const index = options.tags.indexOf(subtags.slice(0, length).join("-"));
        if (index !== -1) return options.supported[index];
      }
      const index = options.tags.findIndex((tag) => tag.split("-")[0] === subtags[0]);
      if (index !== -1) return options.supported[index];
    }
    return undefined;
  };
  const detect = (method) => {
    if (method === "header") return match(navigator.languages || [navigator.language]);
    const prefix = options.cookieName + "=";
    const entry = document.cookie.split("; ").find((cookie) => cookie.startsWith(prefix));
    const stored = entry && entry.slice(prefix.length);
    return options.supported.includes(stored) ? stored : undefined;
  };
  if (!options.supported.includes(first)) {
    let locale = options.defaultLocale;
    for (const method of options.detection) {
      const found = detect(method);
      if (found) {
        locale = found;
        break;
      }
    }
    window.location.replace(options.base + slash("/" + locale + pathname) + window.location.search + window.location.hash);
  }
`

export const Script = {
  /**
   * Returns the inline script that opens a path without a locale prefix in the detected
   * locale. The root page of a static build and the `LocaleRedirect` component use it.
   */
  redirect(config: ResolvedI18nConfig): string {
    const options = {
      supported: config.locales.map((locale: LocaleConfig) => locale.code),
      tags: config.locales.map((locale: LocaleConfig) =>
        (locale.hreflang ?? locale.code).toLowerCase()
      ),
      defaultLocale: config.defaultLocale,
      base: config.base,
      trailingSlash: config.trailingSlash,
      cookieName: config.cookieName,
      detection: config.detection,
    }
    // An escaped "<" keeps a "</script>" in a value from ending the script element
    const json = JSON.stringify(options).replaceAll("<", "\\u003c")
    return `{\n  const options = ${json};${SOURCE}}`
  },
}
