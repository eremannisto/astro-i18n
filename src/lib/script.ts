import type { LocaleConfig, ResolvedI18nConfig } from "../types"

/**
 * The browser code of the redirect. It runs as an inline script, so it cannot import
 * modules. `Detection.match` on the server has the same matching rules, and the unit
 * tests check both with the same cases.
 */
const REDIRECT_SOURCE = `
  const pathname = window.location.pathname.slice(options.base.length) || "/";
  const first = pathname.split("/").find(Boolean);
  const removeEndSlashes = (path) => {
    let end = path.length;
    while (end > 1 && path[end - 1] === "/") end--;
    return path.slice(0, end);
  };
  const isFile = (path) =>
    options.fileRoutes.some((source) => new RegExp(source).test(removeEndSlashes(path)));
  const slash = (path) => {
    if (isFile(path)) return removeEndSlashes(path);
    if (options.trailingSlash === "always") return path.endsWith("/") ? path : path + "/";
    if (options.trailingSlash === "never") return removeEndSlashes(path);
    return path;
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
    const prefix = options.cookie + "=";
    const entry = document.cookie.split("; ").find((cookie) => cookie.startsWith(prefix));
    const stored = entry && entry.slice(prefix.length);
    return options.supported.includes(stored) ? stored : undefined;
  };
  if (!options.supported.includes(first) && !isFile(pathname)) {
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

/**
 * The browser code of the cookie script. It runs as an inline script in the head of each page.
 */
const COOKIE_SOURCE = `
  const pathname = window.location.pathname;
  const code = pathname.startsWith(options.base + "/") ? pathname.slice(options.base.length).split("/")[1] : undefined;
  if (options.supported.includes(code)) {
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = options.name + "=" + code + "; path=/; SameSite=Lax; Max-Age=" + options.maxAge + secure;
  }
`

/**
 * Returns the options of a script as JSON. An escaped "<" keeps a "</script>" in a value
 * from ending the script element.
 */
function toJson(options: Record<string, unknown>): string {
  return JSON.stringify(options).replaceAll("<", "\\u003c")
}

export const Script = {
  /**
   * Returns the inline script that opens a path without a locale prefix in the detected
   * locale. The build adds it to the root page and to the 404 page of a static site.
   */
  redirect(config: ResolvedI18nConfig): string {
    const options = {
      supported: config.locales.map((locale: LocaleConfig) => locale.code),
      tags: config.locales.map((locale: LocaleConfig) =>
        (locale.lang ?? locale.code).toLowerCase()
      ),
      defaultLocale: config.defaultLocale,
      base: config.base,
      trailingSlash: config.trailingSlash,
      fileRoutes: config.fileRoutes,
      cookie: config.cookie.name,
      detection: config.detection,
    }
    const json = toJson(options)
    return `{\n  const options = ${json};${REDIRECT_SOURCE}}`
  },

  /**
   * Returns the inline script that stores the locale of the URL prefix in the locale cookie.
   * A page without a locale prefix does not change the cookie. The integration adds the script
   * to each page when the cookie has an effect.
   */
  cookie(config: ResolvedI18nConfig): string {
    const options = {
      supported: config.locales.map((locale: LocaleConfig) => locale.code),
      base: config.base,
      name: config.cookie.name,
      maxAge: config.cookie.maxAge,
    }
    return `{\n  const options = ${toJson(options)};${COOKIE_SOURCE}}`
  },
}
