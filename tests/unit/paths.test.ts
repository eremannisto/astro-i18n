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

describe("Paths.locale", () => {
  it.each([
    ["/docs/fi/about", "fi"],
    ["/docs/en/", "en"],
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
