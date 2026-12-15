import { describe, expect, it, onTestFinished } from "vitest"

import { Command } from "../lib/command"
import { Fixtures } from "../lib/fixtures"
import { Html } from "../lib/http"
import { freePort } from "../lib/port"
import { Files } from "../lib/unit"

describe("translation reload in dev", () => {
  it("reloads the translations and keeps them when a file has invalid JSON", async () => {
    const translations = Files.folder({
      "en.json": '{"nav.home":"Home"}',
      "fi.json": '{"nav.home":"Etusivu"}',
    })
    const port = await freePort("ASTRO_I18N_RELOAD_PORT")
    const server = Command.start("node_modules/.bin/astro", ["dev", "--port", String(port)], {
      cwd: Fixtures.path("cli/reload"),
      env: { I18N_TRANSLATIONS: translations },
    })
    onTestFinished(() => server.stop())
    const title = async () => {
      const response = await fetch(`http://localhost:${port}/`)
      return Html.text(await response.text(), "title")
    }

    await server.waitFor("ready in")
    expect(await title()).toBe("Home")

    Files.write(translations, "en.json", '{"nav.home":"Start"}')
    await expect.poll(title, { timeout: 10_000 }).toBe("Start")

    Files.write(translations, "en.json", "{")
    await expect.poll(server.output, { timeout: 10_000 }).toContain("Failed to reload translations")
    expect(await title()).toBe("Start")
  })
})
