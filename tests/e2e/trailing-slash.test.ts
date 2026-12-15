import { expect, test } from "@playwright/test"

test.describe("trailingSlash: never with prefixDefaultLocale: true in a static build", () => {
  test("opens the default locale from the root", async ({ page }) => {
    await page.goto("/")
    await expect(page).toHaveURL("/en")
    await expect(page.getByTestId("title")).toHaveText("Home")
  })

  test("opens a path without a prefix in the default locale", async ({ page }) => {
    await page.goto("/about")
    await expect(page).toHaveURL("/en/about")
    await expect(page.getByTestId("title")).toHaveText("About")
  })
})
