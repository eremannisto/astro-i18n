import { expect, test } from "@playwright/test"

test.describe("base with prefixDefaultLocale: true in a static build", () => {
  test("opens the default locale from the base", async ({ page }) => {
    await page.goto("/docs/")
    await expect(page).toHaveURL("/docs/en/")
    await expect(page.getByTestId("title")).toHaveText("Home")
  })

  test("opens a path without a prefix in the default locale", async ({ page }) => {
    await page.goto("/docs/about")
    await expect(page).toHaveURL("/docs/en/about")
    await expect(page.getByTestId("title")).toHaveText("About")
  })

  test("opens a path without a prefix in the locale of the cookie", async ({ page, context }) => {
    await context.addCookies([{ name: "locale", value: "fi", domain: "localhost", path: "/" }])
    await page.goto("/docs/about")
    await expect(page).toHaveURL("/docs/fi/about")
    await expect(page.getByTestId("title")).toHaveText("Tietoa")
  })

  test("switches the locale with the language switcher", async ({ page }) => {
    await page.goto("/docs/en/")
    await page.getByTestId("switch-fi").click()
    await expect(page).toHaveURL("/docs/fi/")
  })
})
