import fs from "node:fs"
import { describe, expect, it, onTestFinished } from "vitest"

import { Command } from "../lib/command"
import { Fixtures } from "../lib/fixtures"
import { Html } from "../lib/http"
import { freePort } from "../lib/port"

/**
 * An endpoint with a file extension for each locale.
 */
const ENDPOINT =
  'export const getStaticPaths = () => [{ params: { locale: "en" } }, { params: { locale: "fi" } }]\n' +
  'export const GET = () => new Response("{}")\n'

/**
 * Writes the endpoint into the fixture, and removes it when the test ends.
 */
function addEndpoint(): string {
  const endpoint = Fixtures.path("cli/routes", "src/pages/[locale]/data.json.ts")
  onTestFinished(() => fs.rmSync(endpoint, { force: true }))
  fs.writeFileSync(endpoint, ENDPOINT)
  return endpoint
}

/**
 * Reads a file of the build output of the fixture.
 */
function read(file: string): string {
  return fs.readFileSync(Fixtures.path("cli/routes", "dist", file), "utf8")
}

describe("file routes in dev", () => {
  it("updates the locale URLs when an endpoint with a file extension is added or removed", async () => {
    const port = await freePort("ASTRO_I18N_ROUTES_PORT")
    const server = Command.start("node_modules/.bin/astro", ["dev", "--port", String(port)], {
      cwd: Fixtures.path("cli/routes"),
    })
    onTestFinished(() => server.stop())
    const links = async () =>
      Promise.all(
        ["/", "/fi/"].map(async (page) => {
          const response = await fetch(`http://localhost:${port}${page}`)
          return Html.attribute(await response.text(), "data", "href")
        })
      )

    await server.waitFor("ready in")
    expect(await links()).toEqual(["/data.json/", "/fi/data.json/"])

    const endpoint = addEndpoint()
    await expect.poll(links, { timeout: 10_000 }).toEqual(["/data.json", "/fi/data.json"])

    fs.rmSync(endpoint)
    await expect.poll(links, { timeout: 10_000 }).toEqual(["/data.json/", "/fi/data.json/"])
  })
})

describe("file routes in a build without a default locale prefix", () => {
  it("links to the file of each locale without a slash at the end", async () => {
    addEndpoint()
    const { exitCode, output } = await Command.run("node_modules/.bin/astro", ["build"], {
      cwd: Fixtures.path("cli/routes"),
    })
    expect(exitCode, output).toBe(0)
    expect(Html.attribute(read("index.html"), "data", "href")).toBe("/data.json")
    expect(Html.attribute(read("fi/index.html"), "data", "href")).toBe("/fi/data.json")
    expect(read("data.json")).toBe("{}")
    expect(read("fi/data.json")).toBe("{}")
  })
})
