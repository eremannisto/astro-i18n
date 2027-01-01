import { describe, expect, it } from "vitest"

import { Paths } from "../../src/lib/paths"
import { Virtual } from "../lib/unit"

describe("Paths.strip", () => {
  it.each([
    ["/docs", "/"],
    ["/docs/", "/"],
    ["/docs/fi/about", "/fi/about"],
    ["/docsx/fi/about", "/docsx/fi/about"],
    ["/fi/about", "/fi/about"],
  ])("returns %s as %s with the base /docs", (pathname, expected) => {
    expect(Paths.strip(pathname, "/docs")).toBe(expected)
  })

  it("keeps the path without a base", () => {
    expect(Paths.strip("/docs/fi/about", "")).toBe("/docs/fi/about")
  })
})

describe("Paths.add", () => {
  it("adds the base", () => {
    expect(Paths.add("/fi/about", "/docs")).toBe("/docs/fi/about")
  })
})

describe("Paths.isFile", () => {
  const config = {
    ...Virtual.defaults,
    fileRoutes: [/^\/rss\.xml$/.source, /^\/([^/]+?)\/ere\.pdf$/.source],
  }

  it.each([
    ["/rss.xml", true],
    ["/rss.xml/", true],
    ["/fi/ere.pdf", true],
    ["/fi/ere.pdf//", true],
    ["/ere.pdf", false],
    ["/blog/v4.0", false],
    ["/team/j.smith", false],
    ["/favicon.ico", false],
    ["/about", false],
    ["/", false],
    ["", false],
  ])("returns for %s: %s", (path, expected) => {
    expect(Paths.isFile(config, path)).toBe(expected)
  })

  it.each([
    [true, false],
    [false, true],
  ])(
    "with prefixDefaultLocale: %s, returns for /ere.pdf of the default locale: %s",
    (prefixDefaultLocale, expected) => {
      expect(Paths.isFile({ ...config, prefixDefaultLocale }, "/ere.pdf")).toBe(expected)
    }
  )
})

describe("Paths.slash", () => {
  const files = { ...Virtual.defaults, fileRoutes: [/^\/([^/]+?)\/ere\.pdf$/.source] }

  it.each([
    ["always", "/fi/blog/v4.0", "/fi/blog/v4.0/"],
    ["never", "/fi/blog/v4.0/", "/fi/blog/v4.0"],
    ["always", "/fi/ere.pdf", "/fi/ere.pdf"],
    ["always", "/fi/ere.pdf/", "/fi/ere.pdf"],
    ["ignore", "/fi/ere.pdf/", "/fi/ere.pdf"],
    ["ignore", "/fi/about/", "/fi/about/"],
    ["always", "/", "/"],
  ] as const)("with %s, changes %s to %s", (trailingSlash, path, expected) => {
    expect(Paths.slash({ ...files, trailingSlash }, path)).toBe(expected)
  })

  it("tests the file routes without the base", () => {
    const config = { ...files, base: "/docs", trailingSlash: "always" as const }
    expect(Paths.slash(config, "/docs/fi/ere.pdf")).toBe("/docs/fi/ere.pdf")
    expect(Paths.slash(config, "/docs/fi/blog/v4.0")).toBe("/docs/fi/blog/v4.0/")
  })
})

describe("Paths.page", () => {
  const files = { ...Virtual.defaults, fileRoutes: [/^\/([^/]+?)\/ere\.pdf$/.source] }

  it.each([
    ["always", "directory", true, false, "/fi/about", "/fi/about/"],
    ["always", "directory", false, false, "/fi/about", "/fi/about/"],
    ["always", "preserve", true, false, "/fi/about.html", "/fi/about/"],
    ["never", "directory", true, false, "/fi/about/", "/fi/about"],
    ["never", "directory", false, false, "/fi/", "/fi"],
    ["never", "preserve", true, true, "/fi/about/", "/fi/about"],
    ["ignore", "directory", true, false, "/fi/about", "/fi/about/"],
    ["ignore", "preserve", true, true, "/fi/about", "/fi/about/"],
    ["ignore", "preserve", true, true, "/fi", "/fi/"],
    ["ignore", "preserve", true, false, "/fi/about/", "/fi/about"],
    ["ignore", "preserve", true, false, "/fi/about.html", "/fi/about"],
    ["ignore", "preserve", false, false, "/fi/about/", "/fi/about/"],
    ["ignore", "file", true, false, "/fi/about/", "/fi/about"],
    ["ignore", "file", true, true, "/fi/about/", "/fi/about"],
    ["ignore", "file", true, false, "/fi/about.html", "/fi/about"],
    ["ignore", "file", true, true, "/fi.html", "/fi"],
    ["ignore", "directory", false, false, "/fi/about", "/fi/about"],
    ["ignore", "directory", false, false, "/fi/about/", "/fi/about/"],
    ["always", "directory", true, true, "/", "/"],
    ["never", "directory", true, true, "/", "/"],
    ["always", "directory", true, false, "/fi/ere.pdf", "/fi/ere.pdf"],
    ["ignore", "directory", true, false, "/fi/ere.pdf", "/fi/ere.pdf"],
  ] as const)(
    "with %s, %s, prerendered %s and index %s, changes %s to %s",
    (trailingSlash, format, prerendered, index, path, expected) => {
      const config = { ...files, trailingSlash, format }
      expect(Paths.page(config, path, { prerendered, index })).toBe(expected)
    }
  )

  it("keeps the base", () => {
    const config = { ...files, base: "/docs", trailingSlash: "never" as const }
    const page = { prerendered: true, index: false }
    expect(Paths.page(config, "/docs/fi/about/", page)).toBe("/docs/fi/about")
    expect(Paths.page({ ...config, format: "file" }, "/docs/index.html", page)).toBe("/docs")
  })
})

describe("Paths.routes", () => {
  const page = { prerendered: true, index: false, shared: false }
  const about = { ...page, pattern: /^\/([^/]+?)\/about\/?$/.source }
  const home = { ...page, pattern: /^\/([^/]+?)\/?$/.source, index: true }
  const always = { ...page, pattern: /^\/([^/]+?)\/blog\/v4\.0\/$/.source }
  const privacy = { ...page, pattern: /^\/privacy\/?$/.source, shared: true }
  const config = { ...Virtual.defaults, pageRoutes: [privacy, about, home, always] }

  it.each([
    ["/fi/about", [about]],
    ["/fi/about/", [about]],
    ["/fi", [home]],
    ["/fi/", [home]],
    ["/fi/blog/v4.0", [always]],
    ["/fi/blog/v4.0/", [always]],
    ["/privacy", [privacy, home]],
  ])("gives %s the matching page routes in order", (path, routes) => {
    expect(Paths.routes(config, path)).toEqual(routes)
  })

  it.each(["/", "/fi/about/team", "/fi/ere.pdf"])("gives %s no page route", (path) => {
    expect(Paths.routes(config, path)).toEqual([])
  })
})

describe("Paths.withoutHtml", () => {
  const config = { ...Virtual.defaults, fileRoutes: [/^\/feed\.html$/.source] }

  it.each([
    ["/fi/about.html", "/fi/about"],
    ["/fi.html", "/fi"],
    ["/index.html", "/"],
    ["/fi/index.html", "/fi/"],
    ["/fi/about", "/fi/about"],
    ["/feed.html", "/feed.html"],
  ])("changes %s to %s", (path, expected) => {
    expect(Paths.withoutHtml(config, path)).toBe(expected)
  })
})

describe("Paths.locale", () => {
  it.each([
    ["/docs/fi/about", "fi"],
    ["/docs/en/", "en"],
    ["/docs/fi.html", "fi"],
    ["/docs/fi/about.html", "fi"],
    ["/docs/about", undefined],
    ["/docs/de/about", undefined],
  ])("returns the locale prefix of %s as %s with the base /docs", (pathname, expected) => {
    expect(Paths.locale({ ...Virtual.defaults, base: "/docs" }, pathname)).toBe(expected)
  })
})

describe("Paths.localize", () => {
  it("works without the virtual module, with the configuration as an argument", () => {
    const config = { ...Virtual.defaults, prefixDefaultLocale: false, base: "/docs" }
    expect(Paths.localize(config, "en", "/docs/fi/about")).toBe("/docs/about")
    expect(Paths.localize(config, "fi", "/docs/about")).toBe("/docs/fi/about")
  })
})

const UNPREFIXED = { ...Virtual.defaults, prefixDefaultLocale: false }

describe.each(["ignore", "always", "never"] as const)(
  "Paths.localize keeps the path on the site, trailingSlash: %s",
  (trailingSlash) => {
    const config = { ...UNPREFIXED, trailingSlash }
    const slash = trailingSlash === "always" ? "/" : ""

    it.each([
      ["en", "//evil.com/x", `/evil.com/x${slash}`],
      ["en", "///evil.com/x", `/evil.com/x${slash}`],
      ["en", "/\\evil.com/x", `/evil.com/x${slash}`],
      ["en", "\\\\evil.com/x", `/evil.com/x${slash}`],
      ["en", "/fi//evil.com/x", `/evil.com/x${slash}`],
      ["en", "https://evil.com/x", `/https:/evil.com/x${slash}`],
      ["fi", "//evil.com/x", `/fi/evil.com/x${slash}`],
      ["fi", "https://evil.com/x", `/fi/https:/evil.com/x${slash}`],
    ])("gives the %s path of %s as %s", (locale, path, expected) => {
      const result = Paths.localize(config, locale, path)
      expect(result).toBe(expected)
      expect(new URL(result, "https://site.com").origin).toBe("https://site.com")
    })
  }
)

describe.each([
  ["ignore", "/fi/about", "/fi/", "/"],
  ["always", "/fi/about/", "/fi/", "/"],
  ["never", "/fi/about", "/fi", "/"],
] as const)(
  "Paths.localize keeps the query and the hash, trailingSlash: %s",
  (trailingSlash, about, home, defaultHome) => {
    const config = { ...UNPREFIXED, trailingSlash }

    it.each([
      ["fi", "/about?x=1", `${about}?x=1`],
      ["fi", "/about#top", `${about}#top`],
      ["fi", "/about?x=1#top", `${about}?x=1#top`],
      ["fi", "/about?next=/en//x", `${about}?next=/en//x`],
      ["fi", "/fi?x=1", `${home}?x=1`],
      ["fi", "/en#top", `${home}#top`],
      ["en", "/fi#top", `${defaultHome}#top`],
      ["en", "/fi/?x=1", `${defaultHome}?x=1`],
      ["fi", "?x=1", `${home}?x=1`],
    ])("gives the %s path of %s as %s", (locale, path, expected) => {
      expect(Paths.localize(config, locale, path)).toBe(expected)
    })
  }
)
