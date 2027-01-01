import { describe, expect, it } from "vitest"

import { Virtual } from "../lib/unit"

const Locale = await Virtual.client()
const Runtime = await Virtual.locale()

describe("Locale of @mannisto/astro-i18n/client", () => {
  it("has only the members that work in the browser", () => {
    expect(Object.keys(Locale).sort()).toEqual([
      "all",
      "defaultLocale",
      "fromURL",
      "get",
      "has",
      "supported",
      "switch",
      "url",
    ])
  })

  it("gives the same results as the runtime Locale", () => {
    const url = new URL("https://example.com/fi/about")
    expect(Locale.supported).toEqual(Runtime.supported)
    expect(Locale.defaultLocale).toBe(Runtime.defaultLocale)
    expect(Locale.fromURL(url)).toBe(Runtime.fromURL(url))
    expect(Locale.url("en", "/fi/about")).toBe(Runtime.url("en", "/fi/about"))
    expect(Locale.get("fi")).toEqual(Runtime.get("fi"))
    expect(Locale.all).toEqual(Runtime.all)
    expect(Locale.has("fi")).toBe(Runtime.has("fi"))
  })
})
