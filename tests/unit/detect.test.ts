import { describe, expect, it, vi } from "vitest"

import { COOKIE_AGE } from "../../src/constants"
import type { ResolvedI18nConfig } from "../../src/types"
import { Virtual } from "../lib/unit"

/**
 * Calls the route with a locale cookie and returns the response and the cookie set.
 * The options give the configuration and the Accept-Language header.
 */
async function request(
  pathname: string,
  cookie?: string,
  options: { config?: Partial<ResolvedI18nConfig>; acceptLanguage?: string } = {}
) {
  const GET = await Virtual.detect(options.config)
  const set = vi.fn()
  const url = new URL(`https://example.com${pathname}`)
  const headers: Record<string, string> = options.acceptLanguage
    ? { "accept-language": options.acceptLanguage }
    : {}
  const context = {
    url,
    request: new Request(url, { headers }),
    cookies: { get: () => (cookie === undefined ? undefined : { value: cookie }), set },
    redirect: (location: string, status: number) =>
      new Response(null, { status, headers: { location } }),
  }
  const response = await GET(context as never)
  return { response, set }
}

describe("detect route", () => {
  it.each([
    [undefined, "en"],
    ["fi", "fi"],
    ["de", "en"],
  ])("sends the cookie %s to the locale %s", async (cookie, locale) => {
    const { response, set } = await request("/", cookie)
    expect(response.status).toBe(302)
    expect(response.headers.get("location")).toBe(`/${locale}/`)
    expect(set).toHaveBeenCalledWith("locale", locale, {
      path: "/",
      maxAge: COOKIE_AGE,
      sameSite: "lax",
    })
  })

  it("stores the locale in the cookie with the cookieName option", async () => {
    const { set } = await request("/", "fi", { config: { cookieName: "language" } })
    expect(set).toHaveBeenCalledWith("language", "fi", expect.anything())
  })

  it("sets no cookie when the detection does not read the cookie", async () => {
    const { set } = await request("/", undefined, {
      config: { detection: ["header"] },
      acceptLanguage: "fi",
    })
    expect(set).not.toHaveBeenCalled()
  })

  it("tells caches not to store or share the redirect", async () => {
    const { response } = await request("/")
    expect(response.headers.get("vary")).toBe("Cookie")
    expect(response.headers.get("cache-control")).toBe("private, no-store")
  })

  it("keeps the query", async () => {
    const { response } = await request("/?a=1")
    expect(response.headers.get("location")).toBe("/en/?a=1")
  })

  it.each([
    [undefined, "fi-FI", "fi", "fi"],
    ["en", "fi-FI", "en", "en"],
    [undefined, "de", "en", undefined],
  ])(
    "with header detection, the cookie %s and the header %s go to %s and store %s",
    async (cookie, acceptLanguage, locale, stored) => {
      const config = { detection: ["cookie", "header"] as ("cookie" | "header")[] }
      const { response, set } = await request("/", cookie, { config, acceptLanguage })
      expect(response.headers.get("location")).toBe(`/${locale}/`)
      expect(response.headers.get("vary")).toBe("Cookie, Accept-Language")
      if (stored) {
        expect(set).toHaveBeenCalledWith("locale", stored, expect.anything())
      } else {
        expect(set).not.toHaveBeenCalled()
      }
    }
  )
})
