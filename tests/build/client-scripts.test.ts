import fs from "node:fs"
import path from "node:path"
import { parse } from "node-html-parser"
import { describe, expect, it } from "vitest"

import { Command } from "../lib/command"
import { type Fixture, FIXTURES, Fixtures, ROOT } from "../lib/fixtures"
import { Files } from "../lib/unit"

/**
 * The browsers of the Vite default build target. Vite adds no polyfills for newer APIs.
 */
const BROWSERS = "chrome >= 107, edge >= 107, firefox >= 104, safari >= 16"

/**
 * Returns the client scripts of a built fixture: the JavaScript files in _astro, and the
 * scripts in the HTML files. Astro puts small scripts in the HTML.
 */
function clientScripts(fixture: Fixture): string[] {
  const client = Fixtures.client(fixture)
  const files = fs.readdirSync(client, { recursive: true, encoding: "utf8" })
  const bundles = files
    .filter((file) => file.split(path.sep).includes("_astro") && file.endsWith(".js"))
    .map((file) => fs.readFileSync(path.join(client, file), "utf8"))
  const inline = files
    .filter((file) => file.endsWith(".html"))
    .flatMap((file) => {
      const html = fs.readFileSync(path.join(client, file), "utf8")
      return parse(html)
        .querySelectorAll("script")
        .map((script) => script.rawText)
    })
  return [...bundles, ...inline].filter((script) => script.trim() !== "")
}

// A server fixture renders its pages on demand, so its build output has no HTML
const PRERENDERED = Fixtures.names().filter((fixture) => FIXTURES[fixture] !== "server")

describe.each(PRERENDERED)("client scripts of %s", (fixture) => {
  it("gives the browser the locales but not the translations and the page routes", () => {
    const code = clientScripts(fixture).join("\n")
    expect(code).toContain("Suomeksi")
    expect(code).not.toContain("Kaikki oikeudet pidätetään")
    expect(code).not.toContain("../../translations")
    expect(code).not.toMatch(/pageRoutes["']?\s*:/)
  })

  it("works in the browsers of the Vite build target", async () => {
    const folder = Files.folder()
    const scripts = clientScripts(fixture)
    for (const [index, script] of scripts.entries()) Files.write(folder, `${index}.js`, script)
    const check = await Command.run(
      "pnpm",
      [
        "exec",
        "es-check",
        "checkBrowser",
        `${folder}/*.js`,
        "--module",
        "--checkFeatures",
        "--browserslistQuery",
        BROWSERS,
      ],
      { cwd: ROOT }
    )
    expect(check.output).toMatch(new RegExp(`checking ${scripts.length} files?\\b`))
    expect(check.exitCode, check.output).toBe(0)
  })
})
