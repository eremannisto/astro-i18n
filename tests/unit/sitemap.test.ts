import { describe, expect, it } from "vitest"

import { Sitemap, useSitemapConfig } from "../../src/lib/sitemap"
import type { ResolvedI18nConfig } from "../../src/types"
import { Virtual } from "../lib/unit"

/**
 * Serializes an item with a configuration that starts from `Virtual.defaults`.
 */
function serializeWith(config: Partial<ResolvedI18nConfig>, url: string, links?: string[]) {
  useSitemapConfig({ ...Virtual.defaults, ...config })
  return Sitemap.serialize({
    url,
    ...(links && { links: links.map((link, index) => ({ url: link, lang: `lang${index}` })) }),
  })
}

describe("Sitemap.serialize", () => {
  it.each([
    ["https://example.com/en/", "https://example.com/"],
    ["https://example.com/en/about/", "https://example.com/about/"],
    ["https://example.com/fi/about/", "https://example.com/fi/about/"],
    ["https://example.com/privacy/", "https://example.com/privacy/"],
    ["https://example.com/english/", "https://example.com/english/"],
  ])("with prefixDefaultLocale: false, changes %s to %s", (url, expected) => {
    expect(serializeWith({ prefixDefaultLocale: false }, url).url).toBe(expected)
  })

  it("keeps the URLs with prefixDefaultLocale: true", () => {
    const url = "https://example.com/en/about/"
    expect(serializeWith({ prefixDefaultLocale: true }, url).url).toBe(url)
  })

  it("changes only the locale after the base", () => {
    const config = { prefixDefaultLocale: false, base: "/en" }
    expect(serializeWith(config, "https://example.com/en/en/about").url).toBe(
      "https://example.com/en/about"
    )
  })

  it("follows trailingSlash", () => {
    const config = { prefixDefaultLocale: false, trailingSlash: "never" as const }
    expect(serializeWith(config, "https://example.com/en/").url).toBe("https://example.com/")
  })

  it("changes the URLs of the links, and keeps the other fields", () => {
    const item = serializeWith({ prefixDefaultLocale: false }, "https://example.com/fi/about/", [
      "https://example.com/en/about/",
      "https://example.com/fi/about/",
    ])
    expect(item).toEqual({
      url: "https://example.com/fi/about/",
      links: [
        { url: "https://example.com/about/", lang: "lang0" },
        { url: "https://example.com/fi/about/", lang: "lang1" },
      ],
    })
  })

  it("keeps the query of a URL", () => {
    expect(serializeWith({ prefixDefaultLocale: false }, "https://example.com/en/?a=1").url).toBe(
      "https://example.com/?a=1"
    )
  })
})
