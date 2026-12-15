import { describe, expect, it } from "vitest"

import { createVitePlugin, RESOLVED_ID } from "../../src/lib/vite"
import { Mock, Virtual } from "../lib/unit"

const plugin = createVitePlugin(
  () => Virtual.defaults,
  () => Mock.translations
)

describe("createVitePlugin", () => {
  it("resolves only the virtual module", () => {
    expect(plugin.resolveId("virtual:astro-i18n/config")).toBe(RESOLVED_ID)
    expect(plugin.resolveId("astro")).toBeUndefined()
  })

  it("loads only the virtual module", () => {
    expect(plugin.load("/src/pages/index.astro", { ssr: true })).toBeUndefined()
  })

  it("gives the server the configuration and the translations", () => {
    const code = plugin.load(RESOLVED_ID, { ssr: true })
    expect(code).toContain(`export const config = ${JSON.stringify(Virtual.defaults)}`)
    expect(code).toContain(`export const translations = ${JSON.stringify(Mock.translations)}`)
  })

  it.each([{ ssr: false }, undefined])(
    "does not give the browser the translations, with the options %o",
    (options) => {
      const code = plugin.load(RESOLVED_ID, options)
      const { translations: _, ...config } = Virtual.defaults
      expect(code).toContain(`export const config = ${JSON.stringify(config)}`)
      expect(code).toContain("export const translations = {}")
      expect(code).not.toContain("Etusivu")
      expect(code).not.toContain("./src/translations")
    }
  )
})
