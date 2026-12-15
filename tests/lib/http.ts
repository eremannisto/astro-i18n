import { inject } from "vitest"

import type { Fixture } from "./fixtures"
import type { ServerKind } from "./servers"

export type Page = {
  status: number
  location: string | null
  setCookie: string | null
  vary: string | null
  cacheControl: string | null
  html: string
}

/**
 * Returns the opening tag of the element with a `data-testid`.
 */
function tag(html: string, testId: string): string {
  const match = html.match(new RegExp(`<[^>]*\\sdata-testid="${testId}"[^>]*>`))
  if (!match) throw new Error(`The HTML has no element with data-testid="${testId}"`)
  return match[0]
}

export const Site = {
  /**
   * Sends a GET request to the server of a fixture that the build setup started.
   * The request does not follow redirects, so the test can read the `Location` header.
   *
   * @param path - The path and the query, for example "/about?id=12".
   * @param locale - The value of the locale cookie that the request sends.
   * @param headers - More request headers, for example Accept-Language.
   */
  async get(
    fixture: Fixture,
    kind: ServerKind,
    path: string,
    locale?: string,
    headers: Record<string, string> = {}
  ): Promise<Page> {
    const origin = inject("servers")[`${fixture} ${kind}`]
    if (!origin) throw new Error(`The build setup started no ${kind} server for ${fixture}`)
    const response = await fetch(new URL(path, origin), {
      redirect: "manual",
      headers: { ...(locale && { cookie: `locale=${locale}` }), ...headers },
    })
    return {
      status: response.status,
      location: response.headers.get("location"),
      setCookie: response.headers.get("set-cookie"),
      vary: response.headers.get("vary"),
      cacheControl: response.headers.get("cache-control"),
      html: await response.text(),
    }
  },
}

export const Html = {
  /**
   * Returns the text of the element with a `data-testid`, without the white space around it.
   */
  text(html: string, testId: string): string {
    const start = html.indexOf(tag(html, testId)) + tag(html, testId).length
    return html.slice(start, html.indexOf("<", start)).trim()
  },

  /**
   * Returns an attribute of the element with a `data-testid`.
   */
  attribute(html: string, testId: string, name: string): string | undefined {
    return tag(html, testId).match(new RegExp(`\\s${name}="([^"]*)"`))?.[1]
  },

  /**
   * Returns the hreflang links in the order of the HTML, as "<hreflang> <pathname>".
   */
  hreflang(html: string): string[] {
    const links = html.match(/<link [^>]*hreflang="[^"]*"[^>]*>/g) ?? []
    return links.map((link) => {
      const hreflang = link.match(/hreflang="([^"]*)"/)?.[1]
      const href = link.match(/href="([^"]*)"/)?.[1] ?? ""
      return `${hreflang} ${new URL(href).pathname}`
    })
  },
}
