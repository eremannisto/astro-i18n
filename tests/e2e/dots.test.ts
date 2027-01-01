import { expect, test } from "@playwright/test"

test.describe("dots in the paths of a static build with trailingSlash: always", () => {
  for (const [path, target, title] of [
    ["/blog/v4.0", "/en/blog/v4.0/", "v4.0"],
    ["/team/j.smith", "/en/team/j.smith/", "j.smith"],
  ]) {
    test(`opens the page ${path} at ${target}`, async ({ page }) => {
      await page.goto(path)
      await expect(page).toHaveURL(target)
      await expect(page.getByTestId("title")).toHaveText(title)
    })
  }

  test("opens the file /ere.pdf at /en/ere.pdf, without a slash", async ({ page, baseURL }) => {
    const download = page.waitForEvent("download")
    await page.goto("/ere.pdf", { waitUntil: "commit" })
    expect((await download).url()).toBe(`${baseURL}/en/ere.pdf`)
  })
})
