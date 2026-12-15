import { expect, test } from "@playwright/test"

test.describe("root detection page of a static build", () => {
  test("opens the default locale without a cookie", async ({ page }) => {
    await page.goto("/")
    await expect(page).toHaveURL("/en/")
  })

  test("opens the locale of the cookie", async ({ page, context }) => {
    await context.addCookies([{ name: "locale", value: "fi", domain: "localhost", path: "/" }])
    await page.goto("/")
    await expect(page).toHaveURL("/fi/")
  })

  test("opens the default locale when the cookie has an unknown locale", async ({
    page,
    context,
  }) => {
    await context.addCookies([{ name: "locale", value: "de", domain: "localhost", path: "/" }])
    await page.goto("/")
    await expect(page).toHaveURL("/en/")
  })

  test("keeps the query and the hash", async ({ page }) => {
    await page.goto("/?a=1#x")
    await expect(page).toHaveURL("/en/?a=1#x")
  })

  test("opens the locale of the last visited page on a return visit", async ({ page }) => {
    await page.goto("/fi/")
    await page.goto("/")
    await expect(page).toHaveURL("/fi/")
  })
})
