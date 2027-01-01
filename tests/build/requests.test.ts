import { describe, expect, it } from "vitest"

import type { Fixture } from "../lib/fixtures"
import { Site } from "../lib/http"
import { KINDS } from "../lib/modes"
import type { ServerKind } from "../lib/servers"

const PREFIXED_ADAPTER_FIXTURES: Fixture[] = ["hybrid/prefixed", "server/prefixed"]

const PREFIXED_ADAPTER_SITES = PREFIXED_ADAPTER_FIXTURES.flatMap((fixture) =>
  KINDS.map((kind): [Fixture, ServerKind] => [fixture, kind])
)

describe.each(PREFIXED_ADAPTER_SITES)(
  "prefixDefaultLocale: true, requests to %s %s",
  (fixture, kind) => {
    it.each([
      ["/favicon.ico", "/fi/favicon.ico"],
      ["/images/logo.png", "/fi/images/logo.png"],
    ])(
      "redirects %s, a path with a dot that no file route matches, to %s",
      async (path, target) => {
        const { status, location } = await Site.get(fixture, kind, path, "fi")
        expect(status).toBe(302)
        expect(location).toBe(target)
      }
    )

    it.each([
      ["GET", 302],
      ["HEAD", 302],
      ["POST", 307],
      ["DELETE", 307],
    ])("redirects a %s request to /about with the status %s", async (method, status) => {
      const page = await Site.request(fixture, kind, "/about", {
        method,
        headers: { "content-type": "application/json" },
        body: method === "POST" ? "{}" : undefined,
      })
      expect(page.status).toBe(status)
      expect(page.location).toBe("/en/about")
    })
  }
)
