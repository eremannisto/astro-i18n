import { EventEmitter } from "node:events"
import fs from "node:fs"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { describe, expect, it, vi } from "vitest"

import i18n from "../../src/index"
import { RESOLVED_ID, type createVitePlugin } from "../../src/lib/vite"
import { Sitemap } from "../../src/sitemap"
import type { I18nConfig } from "../../src/types"
import { Files } from "../lib/unit"

type Options = {
  adapter?: boolean
  output?: "static" | "server"
  builtInI18n?: boolean
  command?: "dev" | "build"
  files?: Record<string, string>
  srcDir?: string
  base?: string
  serverIslandPrefix?: string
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
  const injectRoute = vi.fn<(route: { pattern: string; entrypoint: string }) => void>()
  const injectScript = vi.fn()
  const addMiddleware = vi.fn()
  const injectTypes = vi.fn()

  return {
    root,
    logger,
    injectRoute,
    injectScript,
    addMiddleware,
    injectTypes,

    async setup() {
      await hooks["astro:config:setup"]?.({
        config: {
          root: pathToFileURL(`${root}/`),
          srcDir: pathToFileURL(`${root}/${options.srcDir ?? "src"}/`),
          base: options.base ?? "/",
          trailingSlash: "ignore",
          build: { format: "directory" },
          serverIslands: options.serverIslandPrefix && { routePrefix: options.serverIslandPrefix },
          adapter: options.adapter ? { name: "@astrojs/node" } : undefined,
          output: options.output ?? "static",
          i18n: options.builtInI18n ? { locales: ["en"], defaultLocale: "en" } : undefined,
        },
        command: options.command ?? "dev",
        updateConfig,
        injectRoute,
        injectScript,
        addMiddleware,
        logger,
      } as never)
    },

    /**
     * Calls the route setup hook for a page and returns its prerender value after the hook.
     */
    async routeSetup(component: string, prerender?: boolean) {
      const route = { component, prerender }
      await hooks["astro:route:setup"]?.({ route, logger } as never)
      return route.prerender
    },

    /**
     * Calls the routes hook with routes that have a type, a pattern and a regular expression.
     * The default entrypoint is the file of the pattern in src/pages, and the default page
     * renders at build time.
     */
    async routesResolved(
      routes: {
        type: string
        pattern: string
        patternRegex: RegExp
        origin?: string
        entrypoint?: string
        isPrerendered?: boolean
      }[]
    ) {
      const resolved = routes.map((route) => ({
        entrypoint: `src/pages${route.pattern}.astro`,
        isPrerendered: true,
        ...route,
      }))
      await hooks["astro:routes:resolved"]?.({ routes: resolved, logger } as never)
    },

    async done() {
      await hooks["astro:config:done"]?.({
        config: { build: { client: pathToFileURL(`${root}/dist/client/`) } },
        logger,
        injectTypes,
      } as never)
    },

    async buildDone() {
      await hooks["astro:build:done"]?.({ dir: pathToFileURL(`${root}/dist/`), logger } as never)
    },

    async serverSetup() {
      const watcher = Object.assign(new EventEmitter(), { add: vi.fn() })
      const moduleGraph = {
        getModuleById: vi.fn((id: string) => (id === RESOLVED_ID ? { id } : undefined)),
        invalidateModule: vi.fn(),
      }
      const server = {
        watcher,
        moduleGraph,
        environments: { ssr: { moduleGraph }, client: { moduleGraph: { ...moduleGraph } } },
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

  it("throws for a locale code that is not a valid language tag", async () => {
    const site = integration({ locales: [{ code: "kids" }] })
    await expect(site.setup()).rejects.toThrow(
      '@mannisto/astro-i18n Locale code "kids" is not a valid BCP 47 language tag.'
    )
  })

  it("throws when the folder of the translations option does not exist", async () => {
    const site = integration({ locales, translations: "./locales" })
    await expect(site.setup()).rejects.toThrow(
      `@mannisto/astro-i18n The translations folder ${path.join(site.root, "locales")} does not exist.`
    )
  })

  it("does not warn about the ignore option, which version 3 removed", async () => {
    const site = integration({ locales, ignore: ["/api"] } as I18nConfig)
    await site.setup()
    expect(site.logger.warn).not.toHaveBeenCalled()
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
    [true, "static", true, "dev", ["/", "/[...i18nFallback]"]],
    [true, "static", true, "build", ["/", "/[...i18nFallback]"]],
    [true, "static", false, "dev", []],
    [true, "static", false, "build", ["/[...i18nFallback]"]],
    [false, "static", true, "dev", ["/", "/[...i18nFallback]", "/404"]],
    [false, "static", true, "build", ["/404"]],
    [false, "static", false, "build", []],
    [false, "server", true, "dev", ["/", "/[...i18nFallback]", "/404"]],
    [false, "server", false, "dev", []],
  ] as const)(
    "adapter: %s, output: %s, prefixDefaultLocale: %s, %s: adds the routes %j and the middleware",
    async (adapter, output, prefixDefaultLocale, command, patterns) => {
      const site = integration({ locales, prefixDefaultLocale }, { adapter, output, command })
      await site.setup()
      const injected = site.injectRoute.mock.calls.map(([route]) => route.pattern)
      expect(injected).toEqual(patterns)
      expect(site.addMiddleware).toHaveBeenCalledWith({
        entrypoint: "@mannisto/astro-i18n/internal/middleware",
        order: "pre",
      })
    }
  )

  it("uses the internal entry points of the package for the routes", async () => {
    const site = integration({ locales, prefixDefaultLocale: true }, { command: "dev" })
    await site.setup()
    expect(site.injectRoute.mock.calls.map(([route]) => route.entrypoint)).toEqual([
      "@mannisto/astro-i18n/internal/detect",
      "@mannisto/astro-i18n/internal/fallback",
      "@mannisto/astro-i18n/internal/not-found",
    ])
  })

  it.each(["src/pages/404.astro", "src/pages/404.md", "src/pages/404/index.astro"])(
    "does not add a 404 page when the site has %s",
    async (file) => {
      const site = integration(
        { locales, prefixDefaultLocale: true },
        { command: "build", files: { [file]: "" } }
      )
      await site.setup()
      expect(site.injectRoute).not.toHaveBeenCalled()
    }
  )

  it.each([
    [true, ["cookie"], true],
    [true, ["header"], false],
    [false, ["cookie"], false],
  ] as const)(
    "with prefixDefaultLocale: %s and the detection %j, adds the cookie script: %s",
    async (prefixDefaultLocale, detection, added) => {
      const site = integration({ locales, prefixDefaultLocale, detection: [...detection] })
      await site.setup()
      expect(site.injectScript).toHaveBeenCalledTimes(added ? 1 : 0)
      if (added) {
        expect(site.injectScript).toHaveBeenCalledWith(
          "head-inline",
          expect.stringContaining('"name":"locale"')
        )
      }
    }
  )
})

describe("dev value of the virtual module", () => {
  it.each([
    ["dev", true],
    ["build", false],
  ] as const)("for the command %s, has dev: %s", async (command, dev) => {
    vi.stubEnv("DEV", true)
    const site = integration({ locales }, { command })
    await site.setup()
    expect(site.serverModule()).toContain(`"dev":${dev}`)
  })
})

describe("internal routes", () => {
  it.each([
    [undefined, '"internalRoutes":["/_server-islands/","/_actions/"]'],
    ["/islands/", '"internalRoutes":["/islands/","/_actions/"]'],
  ])("with the island prefix %s, has %s", async (serverIslandPrefix, text) => {
    const site = integration({ locales }, { serverIslandPrefix })
    await site.setup()
    expect(site.serverModule()).toContain(text)
  })
})

/**
 * The routes of a site with dots in its paths, as the astro:routes:resolved hook gives them.
 */
const DOT_ROUTES = [
  { type: "page", pattern: "/[locale]/blog/v4.0", patternRegex: /^\/([^/]+?)\/blog\/v4\.0\/?$/ },
  { type: "endpoint", pattern: "/[locale]/ere.pdf", patternRegex: /^\/([^/]+?)\/ere\.pdf$/ },
  { type: "endpoint", pattern: "/rss.xml", patternRegex: /^\/rss\.xml$/ },
  { type: "endpoint", pattern: "/api/data", patternRegex: /^\/api\/data\/?$/ },
  { type: "endpoint", pattern: "/[slug].png", patternRegex: /^\/([^/]+?)\.png$/ },
]

describe("astro:routes:resolved", () => {
  it("keeps the endpoints whose pattern ends in a file extension as file routes", async () => {
    const site = integration({ locales })
    await site.setup()
    await site.routesResolved(DOT_ROUTES)
    expect(site.serverModule()).toContain(
      `"fileRoutes":${JSON.stringify([
        DOT_ROUTES[1].patternRegex.source,
        DOT_ROUTES[2].patternRegex.source,
        DOT_ROUTES[4].patternRegex.source,
      ])}`
    )
  })

  it("keeps the pages of the site with the render time, the index flag and the shared flag", async () => {
    const site = integration({ locales })
    await site.setup()
    await site.routesResolved([
      ...DOT_ROUTES,
      { type: "page", pattern: "/privacy", patternRegex: /^\/privacy\/?$/, origin: "project" },
      {
        type: "page",
        pattern: "/[locale]",
        patternRegex: /^\/([^/]+?)\/?$/,
        entrypoint: "src/pages/[locale]/index.astro",
      },
      {
        type: "page",
        pattern: "/[locale]/news",
        patternRegex: /^\/([^/]+?)\/news\/?$/,
        entrypoint: "src/pages/[locale]/news/index.md",
        isPrerendered: false,
      },
      { type: "page", pattern: "/404", patternRegex: /^\/404\/?$/, origin: "project" },
      { type: "page", pattern: "/[...i18nFallback]", patternRegex: /^(?:\/(.*?))?\/?$/ },
      {
        type: "page",
        pattern: "/_server-islands/[name]",
        patternRegex: /^\/_s$/,
        origin: "internal",
      },
      { type: "endpoint", pattern: "/api/data", patternRegex: /^\/api\/data\/?$/ },
    ])
    expect(site.serverModule()).toContain(
      `"pageRoutes":${JSON.stringify([
        {
          pattern: DOT_ROUTES[0].patternRegex.source,
          prerendered: true,
          index: false,
          shared: false,
        },
        { pattern: /^\/privacy\/?$/.source, prerendered: true, index: false, shared: true },
        { pattern: /^\/([^/]+?)\/?$/.source, prerendered: true, index: true, shared: false },
        { pattern: /^\/([^/]+?)\/news\/?$/.source, prerendered: false, index: true, shared: false },
      ])}`
    )
  })

  it("loads the virtual module again in dev when the page routes change", async () => {
    const site = integration({ locales })
    await site.setup()
    await site.done()
    await site.routesResolved(DOT_ROUTES)
    const server = await site.serverSetup()
    await site.routesResolved(DOT_ROUTES.map((route) => ({ ...route, isPrerendered: false })))
    expect(server.ws.send).toHaveBeenCalledWith({ type: "full-reload" })
  })

  it("loads the virtual module again in dev when the shared routes change", async () => {
    const site = integration({ locales })
    await site.setup()
    await site.done()
    const server = await site.serverSetup()
    await site.routesResolved([
      { type: "page", pattern: "/privacy", patternRegex: /^\/privacy\/?$/, origin: "project" },
    ])
    expect(server.ws.send).toHaveBeenCalledWith({ type: "full-reload" })
  })

  it("loads the virtual module again in dev when the file routes change", async () => {
    const site = integration({ locales })
    await site.setup()
    await site.done()
    await site.routesResolved([])
    const server = await site.serverSetup()
    await site.routesResolved([])
    expect(server.moduleGraph.invalidateModule).not.toHaveBeenCalled()
    await site.routesResolved(DOT_ROUTES)
    expect(server.moduleGraph.invalidateModule).toHaveBeenCalledWith({ id: RESOLVED_ID })
    expect(server.ws.send).toHaveBeenCalledWith({ type: "full-reload" })
  })
})

describe("astro:route:setup", () => {
  it.each(["src/pages/404.astro", "src/pages/404.md"])(
    "renders %s on demand in a build with an adapter",
    async (component) => {
      const site = integration({ locales }, { adapter: true, command: "build" })
      await site.setup()
      expect(await site.routeSetup(component, true)).toBe(false)
    }
  )

  it.each([
    [true, "dev"],
    [false, "build"],
  ] as const)("with adapter: %s in %s, does not change the 404 page", async (adapter, command) => {
    const site = integration({ locales }, { adapter, command })
    await site.setup()
    expect(await site.routeSetup("src/pages/404.astro")).toBeUndefined()
  })

  it.each(["src/pages/[locale]/about.astro", "src/pages/privacy.astro"])(
    "does not change %s in a build with an adapter",
    async (component) => {
      const site = integration({ locales }, { adapter: true, command: "build" })
      await site.setup()
      expect(await site.routeSetup(component, true)).toBe(true)
    }
  )

  it("finds the 404 page in the srcDir of Astro", async () => {
    const site = integration({ locales }, { adapter: true, command: "build", srcDir: "app" })
    await site.setup()
    expect(await site.routeSetup("app/pages/404.astro")).toBe(false)
    expect(await site.routeSetup("src/pages/404.astro")).toBeUndefined()
  })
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

  it("uses ./src/translations without the translations option", async () => {
    const site = integration(
      { locales },
      {
        files: {
          "src/translations/en.json": '{"title":"Home"}',
          "src/translations/fi.json": '{"title":"Etusivu"}',
        },
      }
    )
    await site.setup()
    await site.done()
    expect(site.serverModule()).toContain('"fi":{"title":"Etusivu"}')
    expect(site.serverModule()).toContain('"translations":"src/translations"')
  })

  it("has no translations and no warning without the option and without ./src/translations", async () => {
    const site = integration({ locales })
    await site.setup()
    await site.done()
    expect(site.serverModule()).not.toContain('"translations"')
    expect(site.logger.warn).not.toHaveBeenCalled()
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

  it("adds the redirect script to the 404 page of a static site with a prefix", async () => {
    const site = integration(
      { locales, prefixDefaultLocale: true },
      { command: "build", files: { "dist/404.html": "<html><head></head><body></body></html>" } }
    )
    await site.setup()
    await site.done()
    await site.buildDone()
    expect(Files.read(site.root, "dist/404.html")).toMatch(/<script>.+<\/script><\/head>/s)
    expect(site.logger.warn).not.toHaveBeenCalled()
  })

  it.each([
    ["no 404.html", {}],
    ["a 404.html without a head element", { "dist/404.html": "<h1>404</h1>" }],
  ])("warns about a static build with a prefix and %s", async (_, files) => {
    const site = integration({ locales, prefixDefaultLocale: true }, { command: "build", files })
    fs.mkdirSync(path.join(site.root, "dist"), { recursive: true })
    await site.setup()
    await site.done()
    await site.buildDone()
    expect(site.logger.warn).toHaveBeenCalledWith(
      "The build has no 404.html with a head element, so a static host cannot redirect " +
        "paths without a locale prefix. Add a 404 page with a <head> element."
    )
  })

  it("does not change the 404 page of a build with an adapter", async () => {
    const page = "<html><head></head></html>"
    const site = integration(
      { locales, prefixDefaultLocale: true },
      { adapter: true, command: "build", files: { "dist/404.html": page } }
    )
    await site.setup()
    await site.done()
    await site.buildDone()
    expect(Files.read(site.root, "dist/404.html")).toBe(page)
  })
})

describe("Sitemap.serialize of @mannisto/astro-i18n/sitemap", () => {
  it("throws before the integration runs", async () => {
    vi.resetModules()
    const Fresh = await import("../../src/sitemap")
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
