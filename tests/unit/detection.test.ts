import { describe, expect, it } from "vitest"

import { LOCALES, MATCH_CASES, Virtual } from "../lib/unit"

const Detection = await Virtual.detection()

describe("Detection.languages", () => {
  it.each([
    [null, []],
    ["", []],
    ["fi", ["fi"]],
    ["fi-FI,fi;q=0.9,en;q=0.8", ["fi-FI", "fi", "en"]],
    ["en;q=0.5, fi-FI", ["fi-FI", "en"]],
    ["en;q=0.8,sv;q=0.8,fi;q=0.9", ["fi", "en", "sv"]],
    ["fi;q=0,en", ["en"]],
    ["*,fi;q=0.5", ["fi"]],
    ["fi;q=abc,en", ["en"]],
  ])("reads %j as %j", (header, languages) => {
    expect(Detection.languages(header)).toEqual(languages)
  })
})

describe("Detection.match", () => {
  it.each(MATCH_CASES)("matches the languages %j to %s", (languages, expected) => {
    expect(Detection.match(languages, LOCALES)).toBe(expected)
  })

  it("prefers the longest match", () => {
    const locales = [{ code: "zh" }, { code: "zh-Hant" }]
    expect(Detection.match(["zh-Hant-TW"], locales)).toBe("zh-Hant")
  })

  it.each([
    [["en-GB"], "uk"],
    [["en-US"], "uk"],
    [["fi"], "suomi"],
  ])("matches the languages %j to the lang of the locale %s", (languages, expected) => {
    const locales = [
      { code: "uk", lang: "en-GB" },
      { code: "suomi", lang: "fi" },
    ]
    expect(Detection.match(languages, locales)).toBe(expected)
  })
})

/**
 * Returns the locale that the detection finds for a cookie and an Accept-Language header.
 */
async function detect(
  detection: ("cookie" | "header")[],
  cookie: string | undefined,
  acceptLanguage: string | undefined
) {
  const Loaded = await Virtual.detection({ detection })
  const cookies = { get: () => (cookie === undefined ? undefined : { value: cookie }) }
  const headers: Record<string, string> = acceptLanguage
    ? { "accept-language": acceptLanguage }
    : {}
  return Loaded.locale(cookies as never, new Request("https://example.com/", { headers }))
}

describe("Detection.locale", () => {
  it.each([
    [["cookie"], "fi", "en", { code: "fi", source: "cookie" }],
    [["cookie"], undefined, "fi", { code: "en", source: "default" }],
    [["cookie"], "de", undefined, { code: "en", source: "default" }],
    [["cookie", "header"], "en", "fi", { code: "en", source: "cookie" }],
    [["cookie", "header"], undefined, "fi-FI,en;q=0.5", { code: "fi", source: "header" }],
    [["cookie", "header"], "de", "de-DE", { code: "en", source: "default" }],
    [["header", "cookie"], "en", "fi", { code: "fi", source: "header" }],
    [["header"], "fi", undefined, { code: "en", source: "default" }],
    [[], "fi", "fi", { code: "en", source: "default" }],
  ] as const)(
    "with %j, the cookie %s and the header %s gives %j",
    async (detection, cookie, acceptLanguage, expected) => {
      expect(await detect([...detection], cookie, acceptLanguage)).toEqual(expected)
    }
  )
})

/**
 * Reads only the cookie "language".
 */
function getLanguageCookie(name: string) {
  return name === "language" ? { value: "fi" } : undefined
}

describe("Detection.locale with the cookie option", () => {
  it("reads the cookie with the name of the option", async () => {
    const cookie = { ...Virtual.defaults.cookie, name: "language" }
    const Loaded = await Virtual.detection({ cookie })
    const request = new Request("https://example.com/")
    expect(Loaded.locale({ get: getLanguageCookie } as never, request)).toEqual({
      code: "fi",
      source: "cookie",
    })
  })
})

describe("Detection.redirect", () => {
  it.each([
    [["cookie"], "Cookie"],
    [["cookie", "header"], "Cookie, Accept-Language"],
    [["header"], "Accept-Language"],
    [[], null],
  ] as const)("with %j, adds the Vary header %s", async (detection, vary) => {
    const Loaded = await Virtual.detection({ detection: [...detection] })
    const response = Loaded.redirect(new Response(null, { status: 302 }))
    expect(response.headers.get("vary")).toBe(vary)
    expect(response.headers.get("cache-control")).toBe("private, no-store")
  })
})
