import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { onTestFinished, vi } from "vitest"

import type { ResolvedI18nConfig } from "../../src/types"

export const Mock = {
  /**
   * Returns the part of the Astro global that `Locale.use` reads.
   *
   * @param originPathname - The pathname before a rewrite, for example on the 404 page.
   */
  astro(pathname: string, originPathname?: string) {
    return { url: new URL(`https://example.com${pathname}`), originPathname }
  },

  translations: {
    en: {
      "nav.home": "Home",
      "nav.about": "About",
      "footer.copyright": "All rights reserved",
      "nav.contact": "Contact",
      welcome: "Welcome {{user}}, you have {{ count }} messages",
    },
    fi: {
      "nav.home": "Etusivu",
      "nav.about": "Tietoa",
      "footer.copyright": "Kaikki oikeudet pidätetään",
      welcome: "Tervetuloa {{user}}, sinulla on {{ count }} viestiä",
    },
  },
}

/**
 * The locales of the language match tests. The first one is the default locale.
 */
export const LOCALES = [{ code: "en" }, { code: "fi" }, { code: "pt-BR" }, { code: "zh-Hant" }]

/**
 * The languages of a browser and the locale of `LOCALES` that they match. The server
 * (`Detection.match`) and the inline redirect script must give the same result.
 */
export const MATCH_CASES: [string[], string | undefined][] = [
  [["fi"], "fi"],
  [["fi-FI"], "fi"],
  [["FI-fi"], "fi"],
  [["pt-BR"], "pt-BR"],
  [["pt-PT"], "pt-BR"],
  [["pt"], "pt-BR"],
  [["zh-Hant-TW"], "zh-Hant"],
  [["de", "fi"], "fi"],
  [["en-US", "fi"], "en"],
  [["de"], undefined],
  [[], undefined],
]

const defaults: ResolvedI18nConfig = {
  locales: [
    { code: "en", name: "English", endonym: "English" },
    { code: "fi", name: "Finnish", endonym: "Suomi", phrase: "Suomeksi", direction: "rtl" },
  ],
  defaultLocale: "en",
  prefixDefaultLocale: true,
  base: "",
  trailingSlash: "ignore",
  internalRoutes: ["/_server-islands/", "/_actions/"],
  fileRoutes: [],
  pageRoutes: [],
  translations: "./src/translations",
  detection: ["cookie"],
  cookie: { name: "locale", maxAge: 31_536_000, enabled: true },
  site: "https://example.com",
  format: "directory",
  dev: false,
  strictKeys: true,
  detectRoot: true,
}

type Translations = Record<string, Record<string, string>>

/**
 * Gives the source modules a new `virtual:astro-i18n/config` module.
 * The modules read the virtual module when they load, so each call loads them again.
 */
function mock(config: Partial<ResolvedI18nConfig>, translations: Translations) {
  vi.resetModules()
  vi.doMock("virtual:astro-i18n/config", () => ({
    config: { ...defaults, ...config },
    translations,
  }))
}

export const Virtual = {
  defaults,

  /**
   * Loads `Locale` with a configuration. The configuration starts from `Virtual.defaults`.
   */
  async locale(
    config: Partial<ResolvedI18nConfig> = {},
    translations: Translations = Mock.translations
  ) {
    mock(config, translations)
    const { Locale } = await import("../../src/lib/locale")
    return Locale
  },

  /**
   * Loads the browser `Locale` of `@mannisto/astro-i18n/client` with a configuration.
   * The configuration starts from `Virtual.defaults`.
   */
  async client(config: Partial<ResolvedI18nConfig> = {}) {
    mock(config, {})
    const { Locale } = await import("../../src/lib/client")
    return Locale
  },

  /**
   * Loads the middleware with a configuration. The configuration starts from `Virtual.defaults`.
   */
  async middleware(config: Partial<ResolvedI18nConfig> = {}) {
    mock(config, {})
    const { onRequest } = await import("../../src/middleware")
    return onRequest
  },

  /**
   * Loads `Detection` with a configuration. The configuration starts from `Virtual.defaults`.
   */
  async detection(config: Partial<ResolvedI18nConfig> = {}) {
    mock(config, {})
    const { Detection } = await import("../../src/lib/detection")
    return Detection
  },

  /**
   * Loads the root detection route with a configuration.
   * The configuration starts from `Virtual.defaults`.
   */
  async detect(config: Partial<ResolvedI18nConfig> = {}) {
    mock(config, {})
    const { GET } = await import("../../src/routes/detect")
    return GET
  },
}

export const Files = {
  /**
   * Makes a temporary folder with files, and removes it when the test ends.
   * The keys are file paths relative to the folder.
   */
  folder(files: Record<string, string> = {}): string {
    const folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "astro-i18n-")))
    onTestFinished(() => fs.rmSync(folder, { recursive: true, force: true }))
    for (const [file, content] of Object.entries(files)) Files.write(folder, file, content)
    return folder
  },

  /**
   * Writes a file and makes its parent folders.
   */
  write(folder: string, file: string, content: string): void {
    fs.mkdirSync(path.dirname(path.join(folder, file)), { recursive: true })
    fs.writeFileSync(path.join(folder, file), content)
  },

  /**
   * Reads a file as UTF-8 text.
   */
  read(folder: string, file: string): string {
    return fs.readFileSync(path.join(folder, file), "utf8")
  },
}
