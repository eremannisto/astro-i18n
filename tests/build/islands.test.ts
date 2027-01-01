import { describe, expect, it } from "vitest"

import type { Fixture } from "../lib/fixtures"
import { Html, Site } from "../lib/http"
import { KINDS } from "../lib/modes"
import type { ServerKind } from "../lib/servers"

/**
 * The server sites with a server island and Actions, with the paths of the island page
 * in the default locale and in another locale.
 */
const SITES: [Fixture, string, string][] = [
  ["server/prefixed", "/en/island", "/fi/island"],
  ["server/unprefixed", "/island", "/fi/island"],
]

/**
 * Returns the URL of the server island from the HTML of a page. Astro adds it as a preload link.
 */
function islandPath(html: string): string {
  const href = html.match(/href="([^"]*\/_server-islands\/[^"]*)"/)?.[1]
  if (!href) throw new Error("The page has no server island")
  return href.replaceAll("&amp;", "&")
}

describe.each(
  SITES.flatMap(([fixture, ...paths]) =>
    KINDS.map((kind): [Fixture, ServerKind, string, string] => [fixture, kind, ...paths])
  )
)("server islands and Actions of %s %s", (fixture, kind, defaultPage, finnishPage) => {
  /**
   * Requests the server island of a page with a Referer header, and returns its locale code.
   */
  async function island(page: string, referer?: string): Promise<string> {
    const { html } = await Site.get(fixture, kind, page)
    const headers: Record<string, string> = referer ? { referer } : {}
    const response = await Site.request(fixture, kind, islandPath(html), { headers })
    expect(response.status).toBe(200)
    return Html.text(response.html, "island")
  }

  it.each([
    [defaultPage, "en"],
    [finnishPage, "fi"],
  ])("gives the island on %s the locale of the page, %s", async (page, code) => {
    expect(await island(page, Site.url(fixture, kind, page))).toBe(code)
  })

  it("gives the island the default locale without a Referer header", async () => {
    expect(await island(finnishPage)).toBe("en")
  })

  it("gives the island the default locale for a Referer from another origin", async () => {
    expect(await island(finnishPage, `https://example.org${finnishPage}`)).toBe("en")
  })

  it.each([
    [defaultPage, "en"],
    [finnishPage, "fi"],
  ])("gives an Action that a script calls on %s the locale %s", async (page, code) => {
    const response = await Site.request(fixture, kind, "/_actions/locale", {
      method: "POST",
      headers: {
        accept: "application/json",
        origin: new URL(Site.url(fixture, kind, "/")).origin,
        referer: Site.url(fixture, kind, page),
      },
    })
    expect(response.status).toBe(200)
    expect(JSON.parse(response.html)).toEqual([code])
  })

  it.each([
    [defaultPage, "en"],
    [finnishPage, "fi"],
  ])("runs the form Action on %s with the locale %s", async (page, code) => {
    const response = await Site.request(fixture, kind, `${page}?_action=localeForm`, {
      method: "POST",
      headers: {
        origin: new URL(Site.url(fixture, kind, "/")).origin,
        "content-type": "application/x-www-form-urlencoded",
      },
      body: "note=form",
    })
    expect(response.status).toBe(200)
    expect(Html.text(response.html, "form-action")).toBe(code)
  })
})
