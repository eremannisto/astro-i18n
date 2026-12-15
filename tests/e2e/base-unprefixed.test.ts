import { expect, test } from "@playwright/test"

test.describe("base with prefixDefaultLocale: false", () => {
  test("switches to another locale and back to the default locale", async ({ page }) => {
    await page.goto("/docs/")
    await page.getByTestId("switch-fi").click()
    await page.waitForURL("/docs/fi/")
    await page.getByTestId("switch-en").click()
    await expect(page).toHaveURL("/docs/")
    await expect(page.getByTestId("title")).toHaveText("Home")
  })
})
