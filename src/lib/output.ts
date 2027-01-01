import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { NAME } from "../constants"
import type { LocaleConfig, ResolvedI18nConfig } from "../types"
import { Hreflang } from "./hreflang"
import { Paths } from "./paths"
import { Script } from "./script"

/**
 * Escapes a text for HTML content and for attribute values in double quotes.
 */
function escape(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
}

/**
 * Returns the name of a locale for a link: the endonym, the name or the code.
 */
function label(locale: LocaleConfig): string {
  return locale.endonym ?? locale.name ?? locale.code
}

export const Output = {
  /**
   * Moves the prerendered pages of the default locale to the root of the output, for example
   * en/about/index.html to about/index.html. Throws if a target file exists.
   */
  moveDefaultLocale(dir: URL, locale: string): void {
    const root = fileURLToPath(dir)
    const source = path.join(root, locale)
    const moves: [string, string][] = []

    if (fs.existsSync(source)) {
      const files = fs.readdirSync(source, { recursive: true, encoding: "utf8" })
      for (const file of files) {
        const from = path.join(source, file)
        if (fs.statSync(from).isFile()) moves.push([from, path.join(root, file)])
      }
    }

    // With build.format "file", Astro writes the home page of a locale as en.html
    const page = path.join(root, `${locale}.html`)
    if (fs.existsSync(page)) moves.push([page, path.join(root, "index.html")])

    for (const [from, to] of moves) {
      if (fs.existsSync(to)) {
        throw new Error(
          `${NAME} Cannot move ${path.relative(root, from)} to ${path.relative(root, to)}: ` +
            "the file already exists. Two pages have the same URL."
        )
      }
    }

    for (const [from, to] of moves) {
      fs.mkdirSync(path.dirname(to), { recursive: true })
      fs.renameSync(from, to)
    }

    fs.rmSync(source, { recursive: true, force: true })
  },

  /**
   * Writes the root index.html for static sites. The page detects the locale of
   * the visitor and opens the home page of that locale. Without JavaScript, the page
   * shows a link to each locale. With the Astro site option, it also has hreflang links.
   */
  writeDetectPage(dir: URL, config: ResolvedI18nConfig): void {
    const defaultLocale = config.locales.find((locale) => locale.code === config.defaultLocale)
    const lang = defaultLocale?.lang ?? config.defaultLocale
    const alternates = config.site
      ? Hreflang.links(config, Paths.add("/", config.base), config.site).map(
          ({ href, hreflang }) =>
            `\n    <link rel="alternate" href="${escape(href)}" hreflang="${escape(hreflang)}" />`
        )
      : []
    const links = config.locales.map((locale) => {
      const href = Paths.localize(config, locale.code, "/")
      const language = escape(locale.lang ?? locale.code)
      return `\n        <li><a href="${escape(href)}" hreflang="${language}" lang="${language}">${escape(label(locale))}</a></li>`
    })

    const html = `<!DOCTYPE html>
<html lang="${escape(lang)}">
  <head>
    <meta charset="UTF-8" />
    <title>${escape(config.locales.map(label).join(", "))}</title>${alternates.join("")}
    <script>${Script.redirect(config)}</script>
  </head>
  <body>
    <noscript>
      <ul>${links.join("")}
      </ul>
    </noscript>
  </body>
</html>`

    fs.writeFileSync(new URL("index.html", dir), html)
  },

  /**
   * Adds the redirect script to the end of the head of 404.html. A static host shows this page
   * for a path without a locale prefix, and the script opens the path in the detected locale.
   * Returns false when the output has no 404.html, or when the page has no head element.
   */
  addRedirectScript(dir: URL, config: ResolvedI18nConfig): boolean {
    const file = new URL("404.html", dir)
    if (!fs.existsSync(file)) return false
    const html = fs.readFileSync(file, "utf8")
    const end = html.indexOf("</head>")
    if (end === -1) return false
    const script = `<script>${Script.redirect(config)}</script>`
    fs.writeFileSync(file, html.slice(0, end) + script + html.slice(end))
    return true
  },
}
