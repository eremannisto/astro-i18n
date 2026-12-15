import { describe, expect, it } from "vitest"

import { COOKIE_AGE } from "../../src/constants"
import { Site } from "../lib/http"

const FIXTURE = "options/server-prefixed"

describe("header detection on the server", () => {
  it.each([
    ["/", undefined, "fi-FI,fi;q=0.9,en;q=0.8", "/fi/"],
    ["/", undefined, "de-DE,fi;q=0.5", "/fi/"],
    ["/", undefined, "de-DE", "/en/"],
    ["/", undefined, undefined, "/en/"],
    ["/", "en", "fi-FI", "/en/"],
    ["/about", undefined, "fi-FI", "/fi/about"],
    ["/about", "en", "fi-FI", "/en/about"],
  ])(
    "redirects %s with the cookie %s and the languages %s to %s",
    async (path, locale, acceptLanguage, target) => {
      const headers: Record<string, string> = {
        ...(acceptLanguage && { "accept-language": acceptLanguage }),
        ...(locale && { cookie: `language=${locale}` }),
      }
      const { status, location, vary } = await Site.get(FIXTURE, "build", path, undefined, headers)
      expect(status).toBe(302)
      expect(location).toBe(target)
      expect(vary).toBe("Cookie, Accept-Language")
    }
  )

  it("stores the detected locale in the cookie with the name of the cookieName option", async () => {
    const headers = { "accept-language": "fi-FI" }
    const { setCookie } = await Site.get(FIXTURE, "build", "/", undefined, headers)
    expect(setCookie).toBe(`language=fi; Max-Age=${COOKIE_AGE}; Path=/; SameSite=Lax`)
  })

  it("does not read a cookie with the default name", async () => {
    const headers = { "accept-language": "fi-FI", cookie: "locale=en" }
    const { location } = await Site.get(FIXTURE, "build", "/about", undefined, headers)
    expect(location).toBe("/fi/about")
  })

  it("does not store the default locale when no language matches", async () => {
    const headers = { "accept-language": "de-DE" }
    const { setCookie } = await Site.get(FIXTURE, "build", "/", undefined, headers)
    expect(setCookie).toBeNull()
  })
})
