import { describe, expect, it, vi } from "vitest"

import type { ResolvedI18nConfig } from "../../src/types"
import { Virtual } from "../lib/unit"

type Options = {
  routePattern?: string
  cookie?: string
  isPrerendered?: boolean
  rewritten?: boolean
  rewrite?: (path: string) => Promise<Response>
  acceptLanguage?: string
}

const next = () => Promise.resolve(new Response("next"))

/**
 * Loads the middleware and returns a function that sends a request through it.
 */
async function load(
  prefixDefaultLocale: boolean,
  base = "",
  trailingSlash: ResolvedI18nConfig["trailingSlash"] = "ignore",
  detection: ResolvedI18nConfig["detection"] = ["cookie"]
) {
  const onRequest = await Virtual.middleware({
    prefixDefaultLocale,
    base,
    trailingSlash,
    detection,
  })

  return async (pathname: string, options: Options = {}) => {
    const context = {
      url: new URL(`https://example.com${pathname}`),
      request: new Request(`https://example.com${pathname}`, {
        headers: options.acceptLanguage ? { "accept-language": options.acceptLanguage } : {},
      }),
      routePattern: options.routePattern ?? "/[locale]",
      isPrerendered: options.isPrerendered ?? false,
      locals: { i18nRewrite: options.rewritten },
      cookies: {
        get: (key: string) =>
          key === "locale" && options.cookie ? { value: options.cookie } : undefined,
      },
      redirect: (url: string, status: number) =>
        new Response(null, { status, headers: { location: url } }),
      rewrite: options.rewrite ?? ((path: string) => Promise.resolve(new Response(path))),
    }
    const response = (await onRequest(context as never, next)) as Response
    return { response, body: await response.text() }
  }
}

describe("both modes", () => {
  it("passes through prerendered pages in production", async () => {
    vi.stubEnv("DEV", false)
    const run = await load(false)
    expect((await run("/about", { isPrerendered: true })).body).toBe("next")
  })

  it("passes through pages outside the [locale] folder", async () => {
    const run = await load(false)
    expect((await run("/privacy", { routePattern: "/privacy" })).body).toBe("next")
  })

  it.each([true, false])(
    "renders the 404 page for a locale path that only the fallback route matches, prefixDefaultLocale: %s",
    async (prefixDefaultLocale) => {
      const run = await load(prefixDefaultLocale)
      const { response, body } = await run("/fi/banana", { routePattern: "/[...i18nFallback]" })
      expect(response.status).toBe(404)
      expect(body).toBe("/404")
    }
  )
})

describe("prefixDefaultLocale: true", () => {
  it("passes through locale-prefixed paths", async () => {
    const run = await load(true)
    expect((await run("/en/about")).body).toBe("next")
    expect((await run("/fi/about")).body).toBe("next")
  })

  it("redirects an unprefixed path to defaultLocale when no cookie", async () => {
    const run = await load(true)
    const { response } = await run("/about")
    expect(response.status).toBe(302)
    expect(response.headers.get("location")).toBe("/en/about")
  })

  it("redirects an unprefixed path to the cookie locale", async () => {
    const run = await load(true)
    const { response } = await run("/about", { cookie: "fi" })
    expect(response.status).toBe(302)
    expect(response.headers.get("location")).toBe("/fi/about")
  })

  it("tells caches not to store or share the redirect", async () => {
    const run = await load(true)
    const { response } = await run("/about")
    expect(response.headers.get("vary")).toBe("Cookie")
    expect(response.headers.get("cache-control")).toBe("private, no-store")
  })

  it.each([
    [undefined, "fi-FI,en;q=0.5", "/fi/about"],
    ["en", "fi-FI", "/en/about"],
    [undefined, "de", "/en/about"],
  ])(
    "with header detection, redirects with the cookie %s and the header %s to %s",
    async (cookie, acceptLanguage, location) => {
      const run = await load(true, "", "ignore", ["cookie", "header"])
      const { response } = await run("/about", { cookie, acceptLanguage })
      expect(response.headers.get("location")).toBe(location)
      expect(response.headers.get("vary")).toBe("Cookie, Accept-Language")
    }
  )

  it("keeps the query when it redirects", async () => {
    const run = await load(true)
    const { response } = await run("/about?id=12")
    expect(response.headers.get("location")).toBe("/en/about?id=12")
  })

  it("redirects to defaultLocale when the cookie has an unknown locale", async () => {
    const run = await load(true)
    const { response } = await run("/about", { cookie: "de" })
    expect(response.headers.get("location")).toBe("/en/about")
  })
})

describe("prefixDefaultLocale: false", () => {
  it("rewrites an unprefixed path to the default locale", async () => {
    const run = await load(false)
    const { response, body } = await run("/about")
    expect(response.status).toBe(200)
    expect(body).toBe("/en/about")
  })

  it("keeps the query when it rewrites", async () => {
    const run = await load(false)
    expect((await run("/about?id=12")).body).toBe("/en/about?id=12")
  })

  it("rewrites / to the default locale home page", async () => {
    const run = await load(false)
    expect((await run("/")).body).toBe("/en/")
  })

  it("passes through paths of the other locales", async () => {
    const run = await load(false)
    expect((await run("/fi/about")).body).toBe("next")
  })

  it("renders the 404 page for default locale paths with a prefix", async () => {
    const run = await load(false)
    const { response, body } = await run("/en/about")
    expect(response.status).toBe(404)
    expect(body).toBe("/404")
  })

  it("renders the 404 page when the rewritten page answers with an empty 404", async () => {
    const run = await load(false)
    const { response, body } = await run("/banana", {
      rewrite: (path) =>
        Promise.resolve(path === "/404" ? new Response(path) : new Response(null, { status: 404 })),
    })
    expect(response.status).toBe(404)
    expect(body).toBe("/404")
  })

  it("keeps a 404 with a body, so the 404 page does not render two times", async () => {
    const run = await load(false)
    const { response, body } = await run("/restricted", {
      rewrite: (path) => Promise.resolve(new Response(path, { status: 404 })),
    })
    expect(response.status).toBe(404)
    expect(body).toBe("/en/restricted")
  })

  it("renders the 404 page when the rewrite throws", async () => {
    const run = await load(false)
    const { response, body } = await run("/banana", {
      rewrite: (path) =>
        path === "/404" ? Promise.resolve(new Response(path)) : Promise.reject(new Error()),
    })
    expect(response.status).toBe(404)
    expect(body).toBe("/404")
  })

  it("returns an empty 404 when the 404 page cannot be a rewrite target", async () => {
    const run = await load(false)
    const { response, body } = await run("/en/about", {
      rewrite: () => Promise.reject(new Error()),
    })
    expect(response.status).toBe(404)
    expect(body).toBe("")
  })

  it("passes through the second pass after its own rewrite", async () => {
    const run = await load(false)
    expect((await run("/en/about", { rewritten: true })).body).toBe("next")
  })
})

describe("base", () => {
  it("redirects with the base", async () => {
    const run = await load(true, "/docs")
    const { response } = await run("/docs/about")
    expect(response.headers.get("location")).toBe("/docs/en/about")
  })

  it("passes through locale paths after the base", async () => {
    const run = await load(true, "/docs")
    expect((await run("/docs/fi/about")).body).toBe("next")
  })

  it("rewrites with the base", async () => {
    const run = await load(false, "/docs")
    expect((await run("/docs/about")).body).toBe("/docs/en/about")
  })

  it("renders the 404 page with the base", async () => {
    const run = await load(false, "/docs")
    const { response, body } = await run("/docs/en/about")
    expect(response.status).toBe(404)
    expect(body).toBe("/docs/404")
  })
})

describe("trailingSlash: never", () => {
  it("rewrites / to the home page of the default locale without the slash", async () => {
    const run = await load(false, "", "never")
    expect((await run("/")).body).toBe("/en")
  })

  it("redirects a path without the slash at the end", async () => {
    const run = await load(true, "", "never")
    const { response } = await run("/about/")
    expect(response.headers.get("location")).toBe("/en/about")
  })
})
