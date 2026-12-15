import { expect, test } from "@playwright/test"

import { COOKIE_AGE } from "../../src/constants"

test.describe("LocaleCookie", () => {
  for (const cookieStore of [true, false]) {
    test(`stores the locale of the page for one year, Cookie Store API: ${cookieStore}`, async ({
      page,
      context,
    }) => {
      if (!cookieStore) {
        await page.addInitScript(() => Reflect.deleteProperty(window, "cookieStore"))
      }
      await page.goto("/fi/about")
      expect(await page.evaluate(() => "cookieStore" in window)).toBe(cookieStore)

      const locale = async () =>
        (await context.cookies()).find((cookie) => cookie.name === "locale")
      await expect.poll(async () => (await locale())?.value).toBe("fi")
      const cookie = await locale()
      expect(cookie).toMatchObject({ path: "/", sameSite: "Lax" })
      const expires = Date.now() / 1000 + COOKIE_AGE
      expect(cookie?.expires).toBeGreaterThan(expires - 60)
      expect(cookie?.expires).toBeLessThan(expires + 60)
    })
  }
})
