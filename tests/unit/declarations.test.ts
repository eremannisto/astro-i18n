import { describe, expect, it } from "vitest"

import { Declarations } from "../../src/lib/declarations"
import { Files, Virtual } from "../lib/unit"

/**
 * The translations of the generated types in `tests/types/strict` and `tests/types/loose`.
 */
const TRANSLATIONS = {
  "nav.home": "Home",
  "items.one": "{{count}} item",
  "items.other": "{{count}} items",
}

describe("Declarations.keys", () => {
  it("returns the keys and the plural groups, in order", () => {
    expect(Declarations.keys(TRANSLATIONS)).toEqual([
      "items",
      "items.one",
      "items.other",
      "nav.home",
    ])
  })

  it("does not add a group without the other form", () => {
    expect(Declarations.keys({ "items.one": "item" })).toEqual(["items.one"])
  })
})

describe("Declarations.content", () => {
  it.each([
    [true, "tests/types/strict"],
    [false, "tests/types/loose"],
  ])("with strictTypes: %s, writes the file of %s", (strictTypes, folder) => {
    const content = Declarations.content({ ...Virtual.defaults, strictTypes }, TRANSLATIONS)
    expect(content).toBe(Files.read(folder, "register.d.ts"))
  })

  it("writes the keys as JSON strings, so quotes in a key stay in the type", () => {
    expect(Declarations.content(Virtual.defaults, { 'say "hi"': "Hi" })).toContain(
      'translationKey: "say \\"hi\\""'
    )
  })

  it("writes no translation keys without translations", () => {
    expect(Declarations.content(Virtual.defaults)).not.toContain("translationKey")
  })
})
