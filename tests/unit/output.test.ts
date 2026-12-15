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

  it("reads the cookie with the cookieName option", () => {
    expect(open({ cookieName: "language" }, "locale=en; language=fi")).toBe("/fi/")
    expect(open({ cookieName: "language" }, "locale=fi")).toBe("/en/")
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
function page(config: Partial<ResolvedI18nConfig>, site?: string) {
  const { folder, url } = output()
  Output.writeDetectPage(url, { ...Virtual.defaults, ...config }, site)
  return Files.read(folder, "index.html")
}

describe("Output.writeDetectPage content", () => {
  it("has the language of the default locale and a title with the locale names", () => {
    const html = page({
      locales: [
        { code: "en", hreflang: "en-GB" },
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
    const html = page({ detection: [...detection] }, "https://example.com")
    expect(html).toContain('<link rel="alternate" href="https://example.com/en/" hreflang="en" />')
    expect(html).toContain('<link rel="alternate" href="https://example.com/fi/" hreflang="fi" />')
    expect(html).toContain(`<link rel="alternate" href="${xDefault}" hreflang="x-default" />`)
  })
})

describe("redirect script and the trailingSlash option", () => {
  it.each([
    ["always", "/about", "/en/about/"],
    ["always", "/about/", "/en/about/"],
    ["never", "/about/", "/en/about"],
    ["never", "/", "/en"],
    ["ignore", "/about", "/en/about"],
    ["always", "/rss.xml", "/en/rss.xml"],
  ] as const)(
    "with %s, opens %s as %s, the same as Paths.slash",
    (trailingSlash, pathname, target) => {
      const resolved = { ...Virtual.defaults, prefixDefaultLocale: true, trailingSlash }
      let opened = ""
      vm.runInNewContext(Script.redirect(resolved), {
        document: { cookie: "" },
        navigator: { languages: [] },
        window: {
          location: { pathname, search: "", hash: "", replace: (href: string) => (opened = href) },
        },
      })
      expect(opened).toBe(target)
      expect(Paths.slash(`/en${pathname}`, trailingSlash)).toBe(target)
    }
  )
})

describe("redirect script and Detection.match", () => {
  it.each(MATCH_CASES)("give the same locale for the languages %j: %s", (languages, expected) => {
    const config = { locales: LOCALES, detection: ["header" as const] }
    expect(open(config, "", undefined, languages)).toBe(`/${expected ?? "en"}/`)
  })

  it("matches the hreflang of a locale, as Detection.match does", () => {
    const locales = [
      { code: "uk", hreflang: "en-GB" },
      { code: "suomi", hreflang: "fi" },
    ]
    const config = { locales, detection: ["header" as const] }
    expect(open(config, "", undefined, ["fi-FI"])).toBe("/suomi/")
  })
})
