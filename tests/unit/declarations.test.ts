import { describe, expect, it } from "vitest"

import { Declarations } from "../../src/lib/declarations"
import { Files, Virtual } from "../lib/unit"

/**
 * The translations of the generated types in `tests/types/strict` and `tests/types/loose`.
 */
const TRANSLATIONS = {
  "nav.home": "Home",
  hello: "Hello {{name}}",
  "items.one": "{{count}} item",
  "items.other": "{{count}} items in {{ place }}",
}

describe("Declarations.keys", () => {
  it("returns the keys and the plural groups, in order", () => {
    expect(Declarations.keys(TRANSLATIONS)).toEqual([
      "hello",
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

describe("Declarations.values", () => {
  it("gives each key the names of its placeholders, and a plural group a count", () => {
    expect(Declarations.values(TRANSLATIONS)).toEqual([
      "hello: { name: string | number }",
      "items: { count: number; place: string | number }",
      '"items.one": { count: string | number }',
      '"items.other": { count: string | number; place: string | number }',
      '"nav.home": {}',
    ])
  })

  it("writes a placeholder one time, also when the text has it two times", () => {
    expect(Declarations.values({ echo: "{{word}} {{ word }}" })).toEqual([
      "echo: { word: string | number }",
    ])
  })

  it("gives a key with a count placeholder but no plural forms a count of any value", () => {
    expect(Declarations.values({ total: "{{count}} in total" })).toEqual([
      "total: { count: string | number }",
    ])
  })

  it("writes a name that is not an identifier as a JSON string", () => {
    expect(Declarations.values({ "say-hi": "Hi {{1st}}" })).toEqual([
      '"say-hi": { "1st": string | number }',
    ])
  })
})

describe("Declarations.content", () => {
  it.each([
    [true, "tests/types/strict"],
    [false, "tests/types/loose"],
  ])("with strict keys %s, writes the file of %s", (strictKeys, folder) => {
    const content = Declarations.content({ ...Virtual.defaults, strictKeys }, TRANSLATIONS)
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

  it("writes no values without strict keys, without translations or without keys", () => {
    const loose = { ...Virtual.defaults, strictKeys: false }
    const strict = { ...Virtual.defaults, strictKeys: true }
    expect(Declarations.content(loose, TRANSLATIONS)).not.toContain("translationValues")
    expect(Declarations.content(strict)).not.toContain("translationValues")
    expect(Declarations.content(strict, {})).not.toContain("translationValues")
  })
})
