import type { ResolvedI18nConfig } from "../types"
import { Script } from "./script"

const NAME = "astro-i18n-virtual"

const VIRTUAL_ID = "virtual:astro-i18n/config"

/**
 * The ID that Vite uses for the virtual module after it resolves the import.
 */
export const RESOLVED_ID = `\0${VIRTUAL_ID}`

/**
 * Creates a Vite plugin that makes `virtual:astro-i18n/config` available to imports.
 * The plugin reads the configuration and the translations through functions, so each load
 * gets the data that the dev server reloaded last.
 */
export function createVitePlugin(
  getConfig: () => ResolvedI18nConfig,
  getTranslations: () => Record<string, Record<string, string>>
) {
  return {
    name: NAME,

    resolveId(id: string) {
      return id === VIRTUAL_ID ? RESOLVED_ID : undefined
    },

    // The browser gets the locale configuration only, because t() and the components run on the server
    load(id: string, options?: { ssr?: boolean }) {
      if (id !== RESOLVED_ID) return undefined
      if (!options?.ssr) {
        const { translations: _, ...config } = getConfig()
        return `
          export const config = ${JSON.stringify(config)}
          export const translations = {}
        `
      }
      return `
        export const config = ${JSON.stringify(getConfig())}
        export const translations = ${JSON.stringify(getTranslations())}
        export const redirectScript = ${JSON.stringify(Script.redirect(getConfig()))}
      `
    },
  }
}
