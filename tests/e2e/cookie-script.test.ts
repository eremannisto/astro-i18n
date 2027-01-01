import { expect, test } from "@playwright/test"

import { COOKIE_AGE } from "../../src/constants"

test.describe("cookie script", () => {
  test("stores the locale of the page for one year", async ({ page, context }) => {
    await page.goto("/fi/about")
    const locale = async () => (await context.cookies()).find((cookie) => cookie.name === "locale")
    await expect.poll(async () => (await locale())?.value).toBe("fi")
    const cookie = await locale()
    expect(cookie).toMatchObject({ path: "/", sameSite: "Lax", secure: false })
    const expires = Date.now() / 1000 + COOKIE_AGE
    expect(cookie?.expires).toBeGreaterThan(expires - 60)
    expect(cookie?.expires).toBeLessThan(expires + 60)
  })
})
