import { expect, test as base } from "@playwright/test"

/**
 * The root of the site and the home page of the default locale. Each dev project sets them.
 */
const test = base.extend<{ root: string; home: string }>({
  root: ["/", { option: true }],
  home: ["/en/", { option: true }],
})

test.describe("server redirect in dev", () => {
  test("opens the default locale from the root", async ({ page, root, home }) => {
    await page.goto(root)
    await expect(page).toHaveURL(home)
    await expect(page.getByTestId("title")).toHaveText("Home")
  })
})
