import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import type { AstroIntegrationLogger } from "astro"

import { DEFAULT_TRANSLATIONS, NAME } from "../constants"
import type { I18nConfig, LocaleConfig } from "../types"
import { Plurals } from "./plurals"

/**
 * Returns true for a JSON object. Arrays and null are not objects here.
 */
function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

/**
 * Returns the type of a JSON value for an error message, for example "an object" or "a number".
 */
function describe(value: unknown): string {
  if (value === null) return "null"
  if (Array.isArray(value)) return "an array"
  if (isObject(value)) return "an object"
  return `a ${typeof value}`
}

/**
 * Returns the data of a translation file. Throws when the data is not an object of
 * string values. Keys are flat: "nav.home" is one key, and a nested object is an error.
 */
function check(data: unknown, filePath: string): Record<string, string> {
  if (!isObject(data)) {
    throw new Error(`${NAME} ${filePath} must contain one JSON object, not ${describe(data)}.`)
  }
  const record: Record<string, string> = {}
  for (const [key, value] of Object.entries(data)) {
    if (typeof value !== "string") {
      const nested = isObject(value)
        ? ` Nested objects are not supported: use flat keys such as "${key}.title".`
        : ""
      throw new Error(
        `${NAME} The key "${key}" in ${filePath} has ${describe(value)} value. ` +
          `Each value must be a string.${nested}`
      )
    }
    record[key] = value
  }
  return record
}

/**
 * Returns a list of quoted keys for a message, for example "items.few" and "items.many".
 */
function quoted(keys: string[]): string {
  const names = keys.map((key) => `"${key}"`)
  return names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`
}

export const Translations = {
  /**
   * Returns the absolute path of the translations folder. A relative path starts
   * at the project root, not at the folder where the Astro command runs.
   * Without the translations option, the folder is "translations" in the Astro srcDir, and
   * the function returns undefined when that folder does not exist: the site has no translations.
   * Throws when the folder of the translations option does not exist.
   */
  directory(option: I18nConfig["translations"], root: URL, srcDir: URL): string | undefined {
    const translations = typeof option === "string" ? option : option?.directory
    if (translations === undefined) {
      const directory = path.join(fileURLToPath(srcDir), DEFAULT_TRANSLATIONS)
      return fs.existsSync(directory) ? directory : undefined
    }
    const directory = path.resolve(fileURLToPath(root), translations)
    if (fs.existsSync(directory)) return directory
    throw new Error(
      `${NAME} The translations folder ${directory} does not exist. ` +
        "Create the folder, or change the translations option."
    )
  },

  /**
   * Loads the translation JSON file of each locale. Throws if a file is missing,
   * does not contain valid JSON, or has a value that is not a string.
   */
  load(directory: string, locales: LocaleConfig[]): Record<string, Record<string, string>> {
    const data: Record<string, Record<string, string>> = {}
    for (const locale of locales) {
      const filePath = path.join(directory, `${locale.code}.json`)
      if (!fs.existsSync(filePath)) throw new Error(`${NAME} Missing translation file: ${filePath}`)
      let parsed: unknown
      try {
        parsed = JSON.parse(fs.readFileSync(filePath, "utf-8"))
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        throw new Error(`${NAME} Invalid JSON in ${filePath}: ${message}`, { cause: error })
      }
      data[locale.code] = check(parsed, filePath)
    }
    return data
  },

  /**
   * Warns about each key of the default locale that another locale does not have, and
   * about each plural group that misses a form that the language of the locale uses.
   * A plural group is a group with an "other" form in the default locale. It does not
   * throw, because t() returns the key name for a missing key.
   */
  validate(
    data: Record<string, Record<string, string>>,
    locales: LocaleConfig[],
    defaultLocale: string,
    logger: AstroIntegrationLogger
  ): void {
    const defaults = data[defaultLocale]
    const groups = Plurals.checked(defaults)
    for (const locale of locales) {
      const record = data[locale.code]
      if (!record) continue
      const file = `${locale.code}.json`
      const language = locale.lang ?? locale.code
      if (locale.code !== defaultLocale) {
        for (const key of Object.keys(defaults)) {
          if (Object.hasOwn(record, key) || Plurals.isForm(key, groups)) continue
          logger.warn(`Missing translation key "${key}" in ${file}`)
        }
      }
      for (const group of groups) {
        if (!Object.hasOwn(record, `${group}.other`)) {
          logger.warn(
            `The plural "${group}" has no "${group}.other" form in ${file}. ` +
              `Each plural needs it: without it, t("${group}", { count }) shows the key name.`
          )
          continue
        }
        const missing = Plurals.forms(language)
          .map((form) => `${group}.${form}`)
          .filter((key) => !Object.hasOwn(record, key))
        if (missing.length === 0) continue
        logger.warn(
          `The plural "${group}" has no ${quoted(missing)} in ${file}. ` +
            `The language "${language}" uses ${missing.length === 1 ? "this form" : "these forms"}, ` +
            `so t() shows "${group}.other" for those numbers.`
        )
      }
    }
  },
}
