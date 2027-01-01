import { describe, expect, it, vi } from "vitest"

import type { ResolvedI18nConfig } from "../../src/types"
import { Virtual } from "../lib/unit"

type Options = {
  routePattern?: string
  cookie?: string
  isPrerendered?: boolean
  rewritten?: boolean
  rewrite?: (path: string) => Promise<Response>
  next?: (path?: string) => Promise<Response>
  acceptLanguage?: string
  method?: string
}

/**
 * The file routes of a site with /rss.xml and /[locale]/ere.pdf, as Astro gives them.
 */
const FILE_ROUTES = [/^\/rss\.xml$/.source, /^\/([^/]+?)\/ere\.pdf$/.source]

/**
 * The page routes of a site with trailingSlash "always", as Astro gives them: the home page of
 * each locale, /[locale]/blog/v4.0, and /changelog/v1.2 outside the [locale] folder.
 */
const PAGE_ROUTES = [
  { pattern: /^\/changelog\/v1\.2\/$/.source, prerendered: false, index: false, shared: true },
  {
    pattern: /^\/([^/]+?)\/blog\/v4\.0\/$/.source,
    prerendered: false,
    index: false,
    shared: false,
  },
  { pattern: /^\/([^/]+?)\/$/.source, prerendered: false, index: true, shared: false },
]

/**
 * The next() function of Astro. Without a path, it renders the page of the request. With a path,
 * it renders that page in place of the page of the request.
 */
const next = (path?: string) => Promise.resolve(new Response(path ?? "next"))

/**
 * Loads the middleware and returns a function that sends a request through it.
 */
async function load(
  prefixDefaultLocale: boolean,
  base = "",
  trailingSlash: ResolvedI18nConfig["trailingSlash"] = "ignore",
  detection: ResolvedI18nConfig["detection"] = ["cookie"],
  dev = false
) {
  const onRequest = await Virtual.middleware({
    prefixDefaultLocale,
    base,
    trailingSlash,
    detection,
    fileRoutes: FILE_ROUTES,
    pageRoutes: PAGE_ROUTES,
    dev,
  })

  return async (pathname: string, options: Options = {}) => {
    const context = {
      url: new URL(`https://example.com${pathname}`),
      request: new Request(`https://example.com${pathname}`, {
        method: options.method,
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
    const response = (await onRequest(
      context as never,
      (options.next ?? next) as never
    )) as Response
    return { response, body: await response.text() }
  }
}

describe("both modes", () => {
  it("passes through prerendered pages in production, also with the DEV variable", async () => {
    vi.stubEnv("DEV", true)
    const run = await load(true)
    expect((await run("/about", { isPrerendered: true })).body).toBe("next")
  })

  it("redirects on prerendered pages in dev", async () => {
    const run = await load(true, "", "ignore", ["cookie"], true)
    const { response } = await run("/about", { isPrerendered: true })
    expect(response.status).toBe(302)
    expect(response.headers.get("location")).toBe("/en/about")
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

  it.each([
    ["GET", 302],
    ["HEAD", 302],
    ["POST", 307],
    ["PUT", 307],
    ["DELETE", 307],
  ])("redirects a %s request with the status %s", async (method, status) => {
    const run = await load(true)
    const { response } = await run("/about", { method })
    expect(response.status).toBe(status)
    expect(response.headers.get("location")).toBe("/en/about")
  })

  it.each(["/rss.xml/", "/rss.xml//"])(
    "renders the 404 page for %s, the path of a file route with a slash, without a redirect",
    async (path) => {
      const run = await load(true)
      const { response, body } = await run(path, { cookie: "fi" })
      expect(response.status).toBe(404)
      expect(response.headers.get("location")).toBeNull()
      expect(body).toBe("/404")
    }
  )

  it.each([
    ["ignore", "/blog/v4.0", "/en/blog/v4.0"],
    ["always", "/blog/v4.0/", "/en/blog/v4.0/"],
    ["always", "/team/j.smith", "/en/team/j.smith/"],
    ["always", "/ere.pdf", "/en/ere.pdf"],
    ["always", "/ere.pdf/", "/en/ere.pdf"],
    ["never", "/ere.pdf/", "/en/ere.pdf"],
    ["always", "/favicon.ico", "/en/favicon.ico/"],
  ] as const)("with %s, redirects %s to %s", async (trailingSlash, path, location) => {
    const run = await load(true, "", trailingSlash)
    const { response } = await run(path)
    expect(response.status).toBe(302)
    expect(response.headers.get("location")).toBe(location)
  })

  it("renders the file path of a locale", async () => {
    const run = await load(true)
    expect((await run("/fi/feed.xml")).body).toBe("next")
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

  it("rewrites with next(), so Astro still runs the Actions of a form", async () => {
    const run = await load(false)
    const { body } = await run("/about?_action=subscribe", {
      rewrite: () => Promise.reject(new Error("context.rewrite() skips the Actions")),
    })
    expect(body).toBe("/en/about?_action=subscribe")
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
      next: () => Promise.resolve(new Response(null, { status: 404 })),
    })
    expect(response.status).toBe(404)
    expect(body).toBe("/404")
  })

  it("keeps a 404 with a body, so the 404 page does not render two times", async () => {
    const run = await load(false)
    const { response, body } = await run("/restricted", {
      next: (path) => Promise.resolve(new Response(path, { status: 404 })),
    })
    expect(response.status).toBe(404)
    expect(body).toBe("/en/restricted")
  })

  it("renders the 404 page when the rewrite throws", async () => {
    const run = await load(false)
    const { response, body } = await run("/banana", {
      next: () => Promise.reject(new Error()),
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

describe("trailingSlash: always", () => {
  it.each([
    [true, "/fi/blog/v4.0", "/fi/blog/v4.0/"],
    [true, "/changelog/v1.2", "/changelog/v1.2/"],
    [false, "/fi/blog/v4.0", "/fi/blog/v4.0/"],
    [false, "/blog/v4.0", "/blog/v4.0/"],
    [false, "/changelog/v1.2", "/changelog/v1.2/"],
  ])(
    "with prefixDefaultLocale %s, redirects the page %s with a dot to %s with a 301",
    async (prefixDefaultLocale, path, target) => {
      const run = await load(prefixDefaultLocale, "", "always")
      const { response } = await run(path, { routePattern: "/404" })
      expect(response.status).toBe(301)
      expect(response.headers.get("location")).toBe(target)
    }
  )

  it.each(["POST", "HEAD", "PUT"])("redirects a %s request with a 308", async (method) => {
    const run = await load(true, "", "always")
    const { response } = await run("/fi/blog/v4.0", { routePattern: "/404", method })
    expect(response.status).toBe(308)
    expect(response.headers.get("location")).toBe("/fi/blog/v4.0/")
  })

  it("keeps the query and the base", async () => {
    const run = await load(true, "/docs", "always")
    const { response } = await run("/docs/fi/blog/v4.0?page=2", { routePattern: "/404" })
    expect(response.headers.get("location")).toBe("/docs/fi/blog/v4.0/?page=2")
  })

  it.each([
    ["/fi/ere.pdf", "a file route"],
    ["/rss.xml", "a file route outside [locale]"],
    ["/fi/missing.txt", "no page"],
    ["/fi/blog/v4.0/", "a path with the slash"],
  ])("does not add a slash to %s, %s", async (path) => {
    const run = await load(true, "", "always")
    const { response } = await run(path, { routePattern: "/[locale]/ere.pdf" })
    expect(response.status).not.toBe(301)
  })

  it("sends a path without a locale prefix to its locale in one redirect", async () => {
    const run = await load(true, "", "always")
    const { response } = await run("/blog/v4.0", { routePattern: "/404" })
    expect(response.status).toBe(302)
    expect(response.headers.get("location")).toBe("/en/blog/v4.0/")
  })

  it("does not add a slash when a [locale] route matches a segment that is not a locale", async () => {
    const run = await load(true, "", "always")
    const { response } = await run("/ere.pdf", { routePattern: "/404" })
    expect(response.status).toBe(302)
    expect(response.headers.get("location")).toBe("/en/ere.pdf")
  })

  it.each(["ignore", "never"] as const)("does not redirect with %s", async (trailingSlash) => {
    const run = await load(true, "", trailingSlash)
    const { response } = await run("/fi/blog/v4.0", { routePattern: "/[locale]/blog/v4.0" })
    expect(response.status).toBe(200)
  })
})
