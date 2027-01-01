import { describe, expect, it } from "vitest"

import { Fixtures, type Fixture } from "../lib/fixtures"
import { Html, Site } from "../lib/http"

/**
 * The pages of the trailing slash fixtures: the URL in dev, the file of the build, and the
 * expected path of `Locale.use()`, which must be the same in dev and in the build.
 */
const PAGES: [Fixture, string, string, string][] = [
  ["slash/static-always", "/fi/about/", "fi/about/index.html", "/fi/about/"],
  ["slash/static-prefixed", "/fi/about", "fi/about/index.html", "/fi/about"],
  ["slash/static-file", "/about", "about.html", "/about"],
  ["slash/static-file", "/fi/about", "fi/about.html", "/fi/about"],
  ["slash/static-file", "/fi", "fi.html", "/fi"],
  ["slash/static-file", "/", "index.html", "/"],
  ["slash/static-preserve", "/about", "about.html", "/about"],
  ["slash/static-preserve", "/fi/about/", "fi/about.html", "/fi/about"],
  ["slash/static-preserve", "/team", "team/index.html", "/team/"],
  ["slash/static-preserve", "/fi/team", "fi/team/index.html", "/fi/team/"],
  ["slash/static-preserve", "/fi", "fi/index.html", "/fi/"],
  ["slash/static-preserve", "/", "index.html", "/"],
]

/**
 * The pages of the build.format "preserve" fixture with their hreflang links, which must be the
 * same in dev and in the build.
 */
const LINKS: [string, string, string[]][] = [
  ["/fi/about/", "fi/about.html", ["/about", "/fi/about", "/about"]],
  ["/team", "team/index.html", ["/team/", "/fi/team/", "/team/"]],
  ["/fi", "fi/index.html", ["/", "/fi/", "/"]],
]

/**
 * Returns the expected hreflang links of the paths of en, fi and x-default.
 */
function hreflang(paths: string[]): string[] {
  return ["en", "fi", "x-default"].map(
    (code, index) => `${code} https://example.com${paths[index]}`
  )
}

describe("path of Locale.use() and the hreflang links with the trailingSlash and build.format options", () => {
  it.each(PAGES)(
    "in %s dev, gives %s (build file %s) the path %s",
    async (fixture, url, _, path) => {
      const { status, html } = await Site.get(fixture, "dev", url)
      expect(status).toBe(200)
      expect(Html.text(html, "path")).toBe(path)
    }
  )

  it.each(PAGES)("in %s build, gives %s (%s) the path %s", (fixture, _, file, path) => {
    expect(Html.text(Fixtures.read(fixture, file), "path")).toBe(path)
  })

  it.each(LINKS)(
    "in slash/static-preserve dev, gives %s (build file %s) the hreflang links",
    async (url, _, paths) => {
      const { html } = await Site.get("slash/static-preserve", "dev", url)
      expect(Html.hreflang(html)).toEqual(hreflang(paths))
    }
  )

  it.each(LINKS)(
    "in slash/static-preserve build, gives %s (%s) the hreflang links",
    (_, file, paths) => {
      expect(Html.hreflang(Fixtures.read("slash/static-preserve", file))).toEqual(hreflang(paths))
    }
  )

  it.each([
    ["fi.html", "fi"],
    ["fi/about.html", "fi"],
    ["index.html", "en"],
  ])("gives the build file %s of build.format file the locale %s", (file, code) => {
    expect(Html.lang(Fixtures.read("slash/static-file", file))).toBe(code)
  })
})
