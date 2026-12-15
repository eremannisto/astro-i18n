import { EventEmitter } from "node:events"
import fs from "node:fs"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { describe, expect, it, onTestFinished, vi } from "vitest"

import i18n, { Sitemap } from "../../src/index"
import { RESOLVED_ID, type createVitePlugin } from "../../src/lib/vite"
import type { I18nConfig } from "../../src/types"
import { Files } from "../lib/unit"

type Options = {
  adapter?: boolean
  builtInI18n?: boolean
  command?: "dev" | "build"
  files?: Record<string, string>
  srcDir?: string
  base?: string
}

const locales = [{ code: "en" }, { code: "fi" }]

/**
 * Makes the integration in a temporary project folder and gives functions that call its hooks
 * with mock arguments, the same way as withastro/astro tests integrations.
 */
function integration(config: I18nConfig, options: Options = {}) {
  const root = Files.folder(options.files)
  const { hooks } = i18n(config)
  const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() }
  const updateConfig = vi.fn()
  const injectRoute = vi.fn<(route: { pattern: string }) => void>()
  const addMiddleware = vi.fn()
  const injectTypes = vi.fn()

  return {
    root,
    logger,
    injectRoute,
    addMiddleware,
    injectTypes,

    async setup() {
      await hooks["astro:config:setup"]?.({
        config: {
          root: pathToFileURL(`${root}/`),
          srcDir: pathToFileURL(`${root}/${options.srcDir ?? "src"}/`),
          base: options.base ?? "/",
          trailingSlash: "ignore",
          adapter: options.adapter ? { name: "@astrojs/node" } : undefined,
          i18n: options.builtInI18n ? { locales: ["en"], defaultLocale: "en" } : undefined,
        },
        command: options.command ?? "dev",
        updateConfig,
        injectRoute,
        addMiddleware,
        logger,
      } as never)
    },

    async done() {
      await hooks["astro:config:done"]?.({
        config: { build: { client: pathToFileURL(`${root}/dist/client/`) } },
        logger,
        injectTypes,
      } as never)
    },

    async buildDone() {
      await hooks["astro:build:done"]?.({ dir: pathToFileURL(`${root}/dist/`) } as never)
    },

    async serverSetup() {
      const watcher = Object.assign(new EventEmitter(), { add: vi.fn() })
      const server = {
        watcher,
        moduleGraph: {
          getModuleById: vi.fn(() => ({ id: RESOLVED_ID })),
          invalidateModule: vi.fn(),
        },
        ws: { send: vi.fn() },
      }
      await hooks["astro:server:setup"]?.({ server, logger } as never)
      return server
    },

    /**
     * Returns the code of the virtual module for the server.
     */
    serverModule(): string {
      const [[{ vite }]] = updateConfig.mock.calls as [[{ vite: { plugins: Plugin[] } }]]
      return String(vite.plugins[0].load(RESOLVED_ID, { ssr: true }))
    },
  }
}

type Plugin = ReturnType<typeof createVitePlugin>

describe("astro:config:setup", () => {
  it("warns about the built-in i18n of Astro", async () => {
    const site = integration({ locales }, { builtInI18n: true })
    await site.setup()
    expect(site.logger.warn).toHaveBeenCalledWith(
      "Astro's built-in i18n is configured. Remove the i18n key from astro.config to avoid conflicts."
    )
  })

  it("throws for an invalid configuration", async () => {
    const site = integration({ locales: [{ code: "en" }, { code: "en" }] })
    await expect(site.setup()).rejects.toThrow("@mannisto/astro-i18n Duplicate locale codes: en.")
  })

  it.each([
    [false, true],
    [true, false],
  ])(
    "with prefixDefaultLocale: %s, warns about the detection option: %s",
    async (prefixDefaultLocale, warns) => {
      const site = integration({ locales, prefixDefaultLocale, detection: ["header"] })
      await site.setup()
      const warning =
        "The detection option has no effect without prefixDefaultLocale: true. " +
        "Paths without a prefix show the default locale."
      expect(site.logger.warn.mock.calls.flat().includes(warning)).toBe(warns)
    }
  )

  it("warns about a locale code that is not a valid language tag", async () => {
    const site = integration({ locales: [{ code: "kids" }] })
    await site.setup()
    expect(site.logger.warn).toHaveBeenCalledWith(
      expect.stringContaining('Locale code "kids" is not a valid BCP 47 language tag')
    )
  })

  it("uses the translations folder of version 3.0 with a warning", async () => {
    const folder = fs.mkdtempSync(path.join(process.cwd(), ".translations-"))
    onTestFinished(() => fs.rmSync(folder, { recursive: true }))
    const translations = path.basename(folder)
    const site = integration({ locales, translations })
    await site.setup()
    expect(site.logger.warn).toHaveBeenCalledWith(
      `The translations path "${translations}" now starts at the project root. ` +
        `The integration uses ${folder} for now. Change the path to start at the root.`
    )
  })

  it("warns about the removed ignore option", async () => {
    const site = integration({ locales, ignore: ["/api"] } as I18nConfig)
    await site.setup()
    expect(site.logger.warn).toHaveBeenCalledWith(
      'The "ignore" option was removed in v3. The middleware now skips all pages ' +
        "outside the [locale] folder. Remove the option from your config."
    )
  })

  it("throws for src/pages/index.astro without a default locale prefix", async () => {
    const site = integration({ locales }, { files: { "src/pages/index.astro": "" } })
    await expect(site.setup()).rejects.toThrow(
      "@mannisto/astro-i18n src/pages/index.astro has the same URL as the default locale home page. " +
        "Remove it, or set prefixDefaultLocale to true."
    )
  })

  it.each(["index.md", "index.mdx", "index.html", "index.ts", "index.js"])(
    "throws for src/pages/%s without a default locale prefix",
    async (file) => {
      const site = integration({ locales }, { files: { [`src/pages/${file}`]: "" } })
      await expect(site.setup()).rejects.toThrow(
        `@mannisto/astro-i18n src/pages/${file} has the same URL as the default locale home page.`
      )
    }
  )

  it("looks for the root page in the srcDir of Astro", async () => {
    const site = integration(
      { locales },
      { srcDir: "app", files: { "app/pages/index.astro": "", "src/pages/index.astro": "" } }
    )
    await expect(site.setup()).rejects.toThrow(
      "@mannisto/astro-i18n app/pages/index.astro has the same URL as the default locale home page."
    )
  })

  it("ignores src/pages/index.astro when srcDir is another folder", async () => {
    const site = integration(
      { locales, prefixDefaultLocale: true },
      { adapter: true, srcDir: "app", files: { "src/pages/index.astro": "" } }
    )
    await site.setup()
    expect(site.injectRoute).toHaveBeenCalledWith(expect.objectContaining({ pattern: "/" }))
  })

  it("uses src/pages/index.astro in place of the root detection", async () => {
    const site = integration(
      { locales, prefixDefaultLocale: true },
      { adapter: true, files: { "src/pages/index.astro": "" } }
    )
    await site.setup()
    expect(site.logger.info).toHaveBeenCalledWith(
      "src/pages/index.astro replaces the locale detection at /."
    )
    expect(site.injectRoute).not.toHaveBeenCalledWith(expect.objectContaining({ pattern: "/" }))
  })

  it.each([
    [true, true, "dev", ["/", "/[...i18nFallback]"], true],
    [true, true, "build", ["/", "/[...i18nFallback]"], true],
    [true, false, "dev", [], true],
    [true, false, "build", ["/[...i18nFallback]"], true],
    [false, true, "build", [], false],
    [false, false, "build", [], true],
  ] as const)(
    "adapter: %s, prefixDefaultLocale: %s, %s: adds the routes %j, middleware: %s",
    async (adapter, prefixDefaultLocale, command, patterns, middleware) => {
      const site = integration({ locales, prefixDefaultLocale }, { adapter, command })
      await site.setup()
      const injected = site.injectRoute.mock.calls.map(([route]) => route.pattern)
      expect(injected).toEqual(patterns)
      expect(site.addMiddleware).toHaveBeenCalledTimes(middleware ? 1 : 0)
    }
  )
})

describe("astro:config:done", () => {
  it("loads the translations and warns about a missing key", async () => {
    const site = integration(
      { locales, translations: "translations" },
      {
        files: {
          "translations/en.json": '{"nav.home":"Home","nav.about":"About"}',
          "translations/fi.json": '{"nav.home":"Etusivu"}',
        },
      }
    )
    await site.setup()
    await site.done()
    expect(site.logger.warn).toHaveBeenCalledWith('Missing translation key "nav.about" in fi.json')
    expect(site.serverModule()).toContain('"fi":{"nav.home":"Etusivu"}')
  })

  it("reads a relative translations path from the project root, not from the current folder", async () => {
    const site = integration(
      { locales, translations: "./src/translations" },
      {
        files: {
          "src/translations/en.json": '{"title":"Home"}',
          "src/translations/fi.json": '{"title":"Etusivu"}',
        },
      }
    )
    expect(process.cwd()).not.toBe(site.root)
    await site.setup()
    await site.done()
    expect(site.serverModule()).toContain('"fi":{"title":"Etusivu"}')
  })

  it("injects the types of the locale codes and the translation keys", async () => {
    const site = integration(
      { locales, translations: "translations" },
      {
        files: {
          "translations/en.json": '{"nav.home":"Home"}',
          "translations/fi.json": '{"nav.home":"Etusivu"}',
        },
      }
    )
    await site.setup()
    await site.done()
    expect(site.injectTypes).toHaveBeenCalledWith({
      filename: "types.d.ts",
      content: expect.stringContaining('translationKey: "nav.home"'),
    })
  })

  it("injects only the locale codes without a translations path", async () => {
    const site = integration({ locales })
    await site.setup()
    await site.done()
    const [[{ content }]] = site.injectTypes.mock.calls as [[{ content: string }]]
    expect(content).toContain('localeCode: "en" | "fi"')
    expect(content).not.toContain("translationKey")
  })

  it("gives empty translations without a translations path", async () => {
    const site = integration({ locales })
    await site.setup()
    await site.done()
    expect(site.serverModule()).toContain("export const translations = {}")
  })
})

/**
 * Starts the hooks of a dev server with valid translations in the project folder.
 */
async function devServer() {
  const site = integration(
    { locales, translations: "translations" },
    {
      files: {
        "translations/en.json": '{"title":"Home"}',
        "translations/fi.json": '{"title":"Etusivu"}',
      },
    }
  )
  await site.setup()
  await site.done()
  const server = await site.serverSetup()
  const file = path.join(site.root, "translations/en.json")
  return { site, server, file }
}

describe("astro:server:setup", () => {
  it("watches the translations folder", async () => {
    const { site, server } = await devServer()
    expect(server.watcher.add).toHaveBeenCalledWith(path.join(site.root, "translations"))
  })

  it("reloads the translations and the page when a JSON file changes", async () => {
    const { site, server, file } = await devServer()
    fs.writeFileSync(file, '{"title":"Start"}')
    server.watcher.emit("change", file)
    expect(site.serverModule()).toContain('"en":{"title":"Start"}')
    expect(server.moduleGraph.invalidateModule).toHaveBeenCalledWith({ id: RESOLVED_ID })
    expect(server.ws.send).toHaveBeenCalledWith({ type: "full-reload" })
  })

  it("keeps the last valid translations and logs an error for invalid JSON", async () => {
    const { site, server, file } = await devServer()
    fs.writeFileSync(file, "{")
    server.watcher.emit("change", file)
    expect(site.logger.error).toHaveBeenCalledWith(
      expect.stringMatching(
        `^Failed to reload translations: @mannisto/astro-i18n Invalid JSON in ${file}: `
      )
    )
    expect(site.serverModule()).toContain('"en":{"title":"Home"}')
    expect(server.ws.send).not.toHaveBeenCalled()
  })

  it.each(["add", "change"])("reloads the translations for the %s event", async (event) => {
    const { site, server, file } = await devServer()
    fs.writeFileSync(file, '{"title":"Start"}')
    server.watcher.emit(event, file)
    expect(site.serverModule()).toContain('"en":{"title":"Start"}')
    expect(server.ws.send).toHaveBeenCalledWith({ type: "full-reload" })
  })

  it("logs an error when a file is removed, and reloads when it is back", async () => {
    const { site, server } = await devServer()
    const file = path.join(site.root, "translations/fi.json")
    fs.rmSync(file)
    server.watcher.emit("unlink", file)
    expect(site.logger.error).toHaveBeenCalledWith(
      `Failed to reload translations: @mannisto/astro-i18n Missing translation file: ${file}`
    )
    expect(site.serverModule()).toContain('"fi":{"title":"Etusivu"}')

    fs.writeFileSync(file, '{"title":"Alku"}')
    server.watcher.emit("add", file)
    expect(site.serverModule()).toContain('"fi":{"title":"Alku"}')
  })

  it.each(["translations/notes.txt", "src/data.json", "translations-old/en.json"])(
    "ignores a change in %s",
    async (file) => {
      const { site, server } = await devServer()
      Files.write(site.root, "translations/en.json", '{"title":"Start"}')
      server.watcher.emit("change", path.join(site.root, file))
      expect(site.serverModule()).toContain('"en":{"title":"Home"}')
      expect(server.ws.send).not.toHaveBeenCalled()
    }
  )

  it("does not watch without a translations path", async () => {
    const site = integration({ locales })
    await site.setup()
    await site.done()
    expect((await site.serverSetup()).watcher.add).not.toHaveBeenCalled()
  })
})

describe("astro:build:done", () => {
  it.each([
    [false, "dist/en/about/index.html", "dist/about/index.html"],
    [true, "dist/client/en/about/index.html", "dist/client/about/index.html"],
  ])(
    "moves the default locale pages without a prefix, adapter: %s",
    async (adapter, source, target) => {
      const site = integration(
        { locales },
        { adapter, command: "build", files: { [source]: "About" } }
      )
      await site.setup()
      await site.done()
      await site.buildDone()
      expect(Files.read(site.root, target)).toBe("About")
    }
  )

  it.each([
    [false, {}, true],
    [true, {}, false],
    [false, { "src/pages/index.astro": "" }, false],
  ])(
    "writes the root detection page with a prefix: adapter %s, files %j, page %s",
    async (adapter, files, written) => {
      const site = integration(
        { locales, prefixDefaultLocale: true },
        { adapter, command: "build", files }
      )
      fs.mkdirSync(path.join(site.root, "dist"))
      await site.setup()
      await site.done()
      await site.buildDone()
      expect(fs.existsSync(path.join(site.root, "dist/index.html"))).toBe(written)
    }
  )
})

describe("Sitemap", () => {
  it("throws before the integration runs", async () => {
    vi.resetModules()
    const Fresh = await import("../../src/lib/sitemap")
    expect(() => Fresh.Sitemap.serialize({ url: "https://example.com/en/" })).toThrow(
      "@mannisto/astro-i18n Sitemap.serialize() needs the i18n() integration in the integrations of the Astro config."
    )
  })

  it("uses the configuration of the integration", async () => {
    const site = integration({ locales }, { base: "/docs/", command: "build" })
    await site.setup()
    expect(Sitemap.serialize({ url: "https://example.com/docs/en/about/" }).url).toBe(
      "https://example.com/docs/about/"
    )
  })
})
