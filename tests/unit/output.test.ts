import fs from "node:fs"
import path from "node:path"
import { pathToFileURL } from "node:url"
import vm from "node:vm"
import { describe, expect, it } from "vitest"

import { Output } from "../../src/lib/output"
import { Paths } from "../../src/lib/paths"
import { Script } from "../../src/lib/script"
import type { ResolvedI18nConfig } from "../../src/types"
import { Files, LOCALES, MATCH_CASES, Virtual } from "../lib/unit"

/**
 * Makes a build output folder. Each file contains its own path.
 */
function output(...files: string[]) {
  const folder = Files.folder(Object.fromEntries(files.map((file) => [file, file])))
  return { folder, url: pathToFileURL(`${folder}/`) }
}

describe("Output.moveDefaultLocale", () => {
  it("moves the default locale pages to the root", () => {
    const { folder, url } = output("en/index.html", "en/about/index.html", "fi/about/index.html")
    Output.moveDefaultLocale(url, "en")
    expect(Files.read(folder, "index.html")).toBe("en/index.html")
    expect(Files.read(folder, "about/index.html")).toBe("en/about/index.html")
    expect(Files.read(folder, "fi/about/index.html")).toBe("fi/about/index.html")
    expect(fs.existsSync(path.join(folder, "en"))).toBe(false)
  })

  it("moves the locale home page of build.format file", () => {
    const { folder, url } = output("en.html", "en/about.html")
    Output.moveDefaultLocale(url, "en")
    expect(Files.read(folder, "index.html")).toBe("en.html")
    expect(Files.read(folder, "about.html")).toBe("en/about.html")
  })

  it("throws and moves nothing when a target file exists", () => {
    const { folder, url } = output("en/about/index.html", "about/index.html")
    expect(() => Output.moveDefaultLocale(url, "en")).toThrow(
      "@mannisto/astro-i18n Cannot move en/about/index.html to about/index.html: " +
        "the file already exists. Two pages have the same URL."
    )
    expect(Files.read(folder, "en/about/index.html")).toBe("en/about/index.html")
    expect(Files.read(folder, "about/index.html")).toBe("about/index.html")
  })

  it("does nothing when the default locale has no prerendered pages", () => {
    const { folder, url } = output("index.html")
    Output.moveDefaultLocale(url, "en")
    expect(Files.read(folder, "index.html")).toBe("index.html")
  })
})

/**
 * Writes the page, runs its script at the root of the site with a cookie, a location
 * and the languages of the browser, and returns the URL that the script opens.
 */
function open(
  config: Partial<ResolvedI18nConfig>,
  cookie = "",
  location = { search: "", hash: "" },
  languages: string[] = []
) {
  const resolved = { ...Virtual.defaults, ...config }
  const { folder, url } = output()
  Output.writeDetectPage(url, resolved)
  const html = Files.read(folder, "index.html")
  const script = html.slice(html.indexOf("<script>") + 8, html.indexOf("</script>"))
  let target = ""
  const replace = (href: string) => {
    target = href
  }
  vm.runInNewContext(script, {
    document: { cookie },
    navigator: { languages },
    window: { location: { pathname: `${resolved.base}/`, ...location, replace } },
  })
  return target
}

describe("Output.writeDetectPage", () => {
  it("opens the default locale without a cookie", () => {
    expect(open({})).toBe("/en/")
  })

  it("opens the locale of the cookie", () => {
    expect(open({}, "theme=dark; locale=fi")).toBe("/fi/")
  })

  it("opens the default locale for an unknown locale in the cookie", () => {
    expect(open({}, "locale=de")).toBe("/en/")
  })

  it("keeps the query and the hash", () => {
    expect(open({}, "", { search: "?a=1", hash: "#x" })).toBe("/en/?a=1#x")
  })

  it("adds the base", () => {
    expect(open({ base: "/docs" })).toBe("/docs/en/")
  })

  it("does not add a slash with trailingSlash never", () => {
    expect(open({ trailingSlash: "never" })).toBe("/en")
  })

  it("writes the values as JSON, so quotes in the base stay in the string", () => {
    expect(open({ base: '/a"b' })).toBe('/a"b/en/')
  })

  it("keeps a </script> in a value from ending the script", () => {
    expect(open({ base: "/</script>" })).toBe("/</script>/en/")
  })

  it("reads the cookie with the name of the cookie option", () => {
    const cookie = { ...Virtual.defaults.cookie, name: "language" }
    expect(open({ cookie }, "locale=en; language=fi")).toBe("/fi/")
    expect(open({ cookie }, "locale=fi")).toBe("/en/")
  })

  it("does not read the languages of the browser without header detection", () => {
    expect(open({}, "", undefined, ["fi-FI"])).toBe("/en/")
  })

  it.each([
    [["fi-FI", "en"], "", "/fi/"],
    [["de-DE"], "", "/en/"],
    [["fi-FI"], "locale=en", "/en/"],
  ])(
    "with header detection, opens the locale of the languages %j and the cookie %j: %s",
    (languages, cookie, target) => {
      expect(open({ detection: ["cookie", "header"] }, cookie, undefined, languages)).toBe(target)
    }
  )

  it("reads the languages before the cookie when header detection is first", () => {
    expect(open({ detection: ["header", "cookie"] }, "locale=en", undefined, ["fi"])).toBe("/fi/")
  })
})

/**
 * Writes the page and returns its HTML.
 */
function page(config: Partial<ResolvedI18nConfig>) {
  const { folder, url } = output()
  Output.writeDetectPage(url, { ...Virtual.defaults, site: undefined, ...config })
  return Files.read(folder, "index.html")
}

describe("Output.writeDetectPage content", () => {
  it("has the language of the default locale and a title with the locale names", () => {
    const html = page({
      locales: [
        { code: "en", lang: "en-GB" },
        { code: "fi", endonym: "Suomi" },
      ],
    })
    expect(html).toContain('<html lang="en-GB">')
    expect(html).toContain("<title>en, Suomi</title>")
  })

  it("links to each locale for a browser without JavaScript", () => {
    const html = page({ base: "/docs", trailingSlash: "never" })
    expect(html).toContain("<noscript>")
    expect(html).toContain('<a href="/docs/en" hreflang="en" lang="en">English</a>')
    expect(html).toContain('<a href="/docs/fi" hreflang="fi" lang="fi">Suomi</a>')
  })

  it("escapes the names of the locales", () => {
    const html = page({ locales: [{ code: "en", endonym: '<b>"English"</b>' }] })
    expect(html).toContain("<title>&lt;b&gt;&quot;English&quot;&lt;/b&gt;</title>")
  })

  it("has no hreflang links without the site option, because they must be absolute", () => {
    expect(page({})).not.toContain('rel="alternate"')
  })

  it.each([
    [["cookie"], "https://example.com/en/"],
    [["cookie", "header"], "https://example.com/"],
  ] as const)("with %j, has hreflang links and x-default to %s", (detection, xDefault) => {
    const html = page({ detection: [...detection], site: "https://example.com" })
    expect(html).toContain('<link rel="alternate" href="https://example.com/en/" hreflang="en" />')
    expect(html).toContain('<link rel="alternate" href="https://example.com/fi/" hreflang="fi" />')
    expect(html).toContain(`<link rel="alternate" href="${xDefault}" hreflang="x-default" />`)
  })
})

/**
 * The file routes of a site with /rss.xml and /[locale]/ere.pdf, as Astro gives them.
 */
const FILE_ROUTES = [/^\/rss\.xml$/.source, /^\/([^/]+?)\/ere\.pdf$/.source]

/**
 * Runs the redirect script at a path and returns the URL that it opens, or "" for no redirect.
 */
function redirectFrom(pathname: string, config: Partial<ResolvedI18nConfig>): string {
  const resolved = { ...Virtual.defaults, prefixDefaultLocale: true, ...config }
  let opened = ""
  vm.runInNewContext(Script.redirect(resolved), {
    document: { cookie: "" },
    navigator: { languages: [] },
    window: {
      location: { pathname, search: "", hash: "", replace: (href: string) => (opened = href) },
    },
  })
  return opened
}

describe("redirect script and the trailingSlash option", () => {
  it.each([
    ["always", "/about", "/en/about/"],
    ["always", "/about/", "/en/about/"],
    ["never", "/about/", "/en/about"],
    ["never", "/", "/en"],
    ["ignore", "/about", "/en/about"],
    ["always", "/blog/v4.0", "/en/blog/v4.0/"],
    ["never", "/blog/v4.0/", "/en/blog/v4.0"],
    ["always", "/ere.pdf", "/en/ere.pdf"],
    ["ignore", "/ere.pdf/", "/en/ere.pdf"],
    ["always", "/favicon.ico", "/en/favicon.ico/"],
  ] as const)(
    "with %s, opens %s as %s, the same as Paths.slash",
    (trailingSlash, pathname, target) => {
      const config = { trailingSlash, fileRoutes: FILE_ROUTES }
      expect(redirectFrom(pathname, config)).toBe(target)
      expect(Paths.slash({ ...Virtual.defaults, ...config }, `/en${pathname}`)).toBe(target)
    }
  )

  it.each(["/rss.xml/", "/rss.xml"])(
    "does not open %s in a locale, because a file route matches it",
    (pathname) => {
      expect(redirectFrom(pathname, { fileRoutes: FILE_ROUTES })).toBe("")
    }
  )
})

describe("redirect script and Detection.match", () => {
  it.each(MATCH_CASES)("give the same locale for the languages %j: %s", (languages, expected) => {
    const config = { locales: LOCALES, detection: ["header" as const] }
    expect(open(config, "", undefined, languages)).toBe(`/${expected ?? "en"}/`)
  })

  it("matches the lang of a locale, as Detection.match does", () => {
    const locales = [
      { code: "uk", lang: "en-GB" },
      { code: "suomi", lang: "fi" },
    ]
    const config = { locales, detection: ["header" as const] }
    expect(open(config, "", undefined, ["fi-FI"])).toBe("/suomi/")
  })
})

describe("Output.addRedirectScript", () => {
  it("adds the redirect script at the end of the head of 404.html", () => {
    const { folder, url } = output()
    Files.write(folder, "404.html", "<html><head><title>404</title></head><body></body></html>")
    expect(Output.addRedirectScript(url, Virtual.defaults)).toBe(true)
    expect(Files.read(folder, "404.html")).toBe(
      `<html><head><title>404</title><script>${Script.redirect(Virtual.defaults)}</script></head><body></body></html>`
    )
  })

  it.each([
    ["without 404.html", {}],
    ["for a 404.html without a head element", { "404.html": "<h1>404</h1>" }],
  ])("returns false %s", (_, files) => {
    const folder = Files.folder(files)
    expect(Output.addRedirectScript(pathToFileURL(`${folder}/`), Virtual.defaults)).toBe(false)
  })
})

/**
 * Runs the cookie script at a path and returns the cookie that it writes, or "" for no cookie.
 */
function cookieAt(pathname: string, config: Partial<ResolvedI18nConfig> = {}, protocol = "https:") {
  const document = { cookie: "" }
  vm.runInNewContext(Script.cookie({ ...Virtual.defaults, ...config }), {
    document,
    window: { location: { pathname, protocol } },
  })
  return document.cookie
}

describe("Script.cookie", () => {
  it.each([
    ["/fi/about", "fi"],
    ["/en/", "en"],
    ["/fi", "fi"],
  ])("stores the locale of %s", (pathname, code) => {
    expect(cookieAt(pathname)).toBe(
      `locale=${code}; path=/; SameSite=Lax; Max-Age=${Virtual.defaults.cookie.maxAge}; Secure`
    )
  })

  it.each(["/", "/about", "/de/about", "/finnish/"])(
    "does not change the cookie for %s, which has no locale prefix",
    (pathname) => {
      expect(cookieAt(pathname)).toBe("")
    }
  )

  it("reads the locale after the base", () => {
    expect(cookieAt("/docs/fi/about", { base: "/docs" })).toMatch(/^locale=fi;/)
    expect(cookieAt("/fi/about", { base: "/docs" })).toBe("")
  })

  it("uses the name and the lifetime of the cookie option, without Secure on HTTP", () => {
    const cookie = { name: "language", maxAge: 60, enabled: true }
    expect(cookieAt("/fi/", { cookie }, "http:")).toBe(
      "language=fi; path=/; SameSite=Lax; Max-Age=60"
    )
  })
})
