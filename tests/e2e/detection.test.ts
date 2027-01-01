import { type BrowserContext, expect, test } from "@playwright/test"

test.describe("header detection in a static build, browser in Finnish", () => {
  test.use({ locale: "fi-FI" })

  test("opens the Finnish home page from the root", async ({ page }) => {
    await page.goto("/")
    await expect(page).toHaveURL("/fi/")
    await expect(page.getByTestId("title")).toHaveText("Etusivu")
  })

  test("opens a path without a prefix in Finnish with the script of the 404 page", async ({
    page,
  }) => {
    await page.goto("/about?id=12")
    await expect(page).toHaveURL("/fi/about?id=12")
    await expect(page.getByTestId("title")).toHaveText("Tietoa")
  })

  test("opens the locale of the cookie before the language of the browser", async ({
    page,
    context,
  }) => {
    await context.addCookies([{ name: "language", value: "en", domain: "localhost", path: "/" }])
    await page.goto("/")
    await expect(page).toHaveURL("/en/")
  })
})

test.describe("header detection in a static build, browser in German", () => {
  test.use({ locale: "de-DE" })

  test("opens the default locale when no locale matches", async ({ page }) => {
    await page.goto("/")
    await expect(page).toHaveURL("/en/")
  })
})

/**
 * Returns the cookies of the context as "name=value".
 */
async function cookies(context: BrowserContext) {
  return (await context.cookies()).map((cookie) => `${cookie.name}=${cookie.value}`)
}

test.describe("cookie option", () => {
  test("the cookie script stores the locale in the cookie with the option name", async ({
    page,
    context,
  }) => {
    await page.goto("/fi/about")
    await expect.poll(() => cookies(context)).toEqual(["language=fi"])
  })

  test("the switcher of the client entry stores the locale in the cookie with the option name", async ({
    page,
    context,
  }) => {
    await page.goto("/fi/")
    await page.getByTestId("switch-en").click()
    await expect(page).toHaveURL("/en/")
    await expect.poll(() => cookies(context)).toEqual(["language=en"])
  })
})
