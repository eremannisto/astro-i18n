import { expect, test } from "@playwright/test"

test.describe("language switcher with prefixDefaultLocale: true", () => {
  test("switches the locale and stores it for the next visit to /", async ({ page }) => {
    await page.goto("/en/")
    await page.getByTestId("switch-fi").click()
    await expect(page).toHaveURL("/fi/")
    await page.goto("/")
    await expect(page).toHaveURL("/fi/")
  })
})
