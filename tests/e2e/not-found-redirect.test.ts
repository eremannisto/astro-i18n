import { expect, test } from "@playwright/test"

test.describe("redirect script on the 404 page of a static build", () => {
  test("opens a path without a prefix in the default locale", async ({ page }) => {
    await page.goto("/about")
    await expect(page).toHaveURL("/en/about")
    await expect(page.getByTestId("title")).toHaveText("About")
  })

  test("keeps the query", async ({ page }) => {
    await page.goto("/about?id=12")
    await expect(page).toHaveURL("/en/about?id=12")
    await expect(page.getByTestId("title")).toHaveText("About")
  })

  test("opens a path without a prefix in the locale of the cookie", async ({ page, context }) => {
    await context.addCookies([{ name: "locale", value: "fi", domain: "localhost", path: "/" }])
    await page.goto("/about")
    await expect(page).toHaveURL("/fi/about")
    await expect(page.getByTestId("title")).toHaveText("Tietoa")
  })

  test("opens an unknown path in the default locale, where it shows the 404 page", async ({
    page,
  }) => {
    await page.goto("/banana")
    await expect(page).toHaveURL("/en/banana")
    await expect(page.getByTestId("not-found")).toHaveText("404")
  })
})
