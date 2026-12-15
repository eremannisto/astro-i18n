import type { ResolvedI18nConfig } from "../types"
import { Plurals } from "./plurals"

/**
 * Returns a TypeScript union of string literals, for example "en" | "fi".
 */
function union(values: string[]): string {
  return values.map((value) => JSON.stringify(value)).join(" | ")
}

export const Declarations = {
  /**
   * Returns the keys that t() accepts: each key of the translations, and the name
   * of each plural group. The group of "items.one" and "items.other" is "items".
   */
  keys(translations: Record<string, string>): string[] {
    const groups = Plurals.groups(translations)
    return [...new Set([...Object.keys(translations), ...groups])].sort()
  },

  /**
   * Returns the content of the generated type file. It fills the Register interface
   * with the locale codes, with the keys of the default locale when the site has
   * translations, and with the strictTypes option when it is on.
   */
  content(config: ResolvedI18nConfig, translations?: Record<string, string>): string {
    const codes = union(config.locales.map((locale) => locale.code))
    const keys = translations && union(Declarations.keys(translations))
    const lines = [
      "declare namespace MannistoAstroI18n {",
      "  interface Register {",
      ...(config.strictTypes ? ["    strictTypes: true"] : []),
      `    localeCode: ${codes}`,
      ...(keys ? [`    translationKey: ${keys}`] : []),
      "  }",
      "}",
      "",
    ]
    return lines.join("\n")
  },
}
