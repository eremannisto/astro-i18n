import { PLACEHOLDER } from "../constants"
import type { ResolvedI18nConfig } from "../types"
import { Plurals } from "./plurals"

/**
 * Returns a TypeScript union of string literals, for example "en" | "fi".
 */
function union(values: string[]): string {
  return values.map((value) => JSON.stringify(value)).join(" | ")
}

/**
 * Returns a property name for a TypeScript type: the name without quotes when it is an
 * identifier, for example hello, and a JSON string in other cases, for example "nav.home".
 */
function property(name: string): string {
  return /^[A-Za-z_$][\w$]*$/.test(name) ? name : JSON.stringify(name)
}

/**
 * Returns the names of the {{name}} placeholders in the texts, each name one time.
 */
function placeholders(texts: string[]): string[] {
  const names = texts.flatMap((text) => Array.from(text.matchAll(PLACEHOLDER), ([, name]) => name))
  return [...new Set(names)]
}

/**
 * Returns the TypeScript type of the values of a key, for example { "name": string | number }.
 * A plural group needs a count that is a number, because the count selects the form.
 */
function valuesType(translations: Record<string, string>, key: string): string {
  const plural = !Object.hasOwn(translations, key)
  const texts = plural
    ? Plurals.formsOf(translations, key).map((form) => translations[`${key}.${form}`])
    : [translations[key]]
  const names = placeholders(texts).filter((name) => !(plural && name === "count"))
  const members = [
    ...(plural ? ["count: number"] : []),
    ...names.map((name) => `${property(name)}: string | number`),
  ]
  return members.length === 0 ? "{}" : `{ ${members.join("; ")} }`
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
   * Returns the lines of the values type: the values that t() needs for each key. A key
   * without placeholders gets {}. A plural group gets a count, and the placeholders of all
   * its forms.
   */
  values(translations: Record<string, string>): string[] {
    return Declarations.keys(translations).map(
      (key) => `${property(key)}: ${valuesType(translations, key)}`
    )
  },

  /**
   * Returns the content of the generated type file. It fills the Register interface
   * with the locale codes, with the keys of the default locale when the site has
   * translations, and with the strict option of the translations when it is on.
   * With the strict option, it also adds the values of the placeholders of each key.
   */
  content(config: ResolvedI18nConfig, translations?: Record<string, string>): string {
    const codes = union(config.locales.map((locale) => locale.code))
    const keys = translations && union(Declarations.keys(translations))
    const values =
      translations && keys && config.strictKeys
        ? [
            "    translationValues: {",
            ...Declarations.values(translations).map((line) => `      ${line}`),
            "    }",
          ]
        : []
    const lines = [
      "declare namespace MannistoAstroI18n {",
      "  interface Register {",
      ...(config.strictKeys ? ["    strictKeys: true"] : []),
      `    localeCode: ${codes}`,
      ...(keys ? [`    translationKey: ${keys}`] : []),
      ...values,
      "  }",
      "}",
      "",
    ]
    return lines.join("\n")
  },
}
