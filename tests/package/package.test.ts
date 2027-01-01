import fs from "node:fs"
import path from "node:path"
import { beforeAll, describe, expect, it } from "vitest"

import { Command } from "../lib/command"
import { Fixtures, ROOT } from "../lib/fixtures"
import { Files } from "../lib/unit"

const FIXTURE = "hybrid/prefixed"

function readJson(file: string) {
  return JSON.parse(fs.readFileSync(file, "utf8"))
}

/**
 * Returns the version that the fixture has installed, so the test uses the same Astro version,
 * also when CI installs the lowest supported version.
 */
function installedVersion(dependency: string): string {
  return readJson(Fixtures.path(FIXTURE, "node_modules", dependency, "package.json")).version
}

/**
 * With translations: { strict: false }, t() accepts any string.
 */
const LOOSE_CHECK = [
  'import { Locale } from "@mannisto/astro-i18n/runtime"',
  'const { t } = Locale.use({ url: new URL("https://example.com/fi/") })',
  "const name: string = String(Date.now())",
  "const text: string = t(`nav.${name}`)",
  "export { text }",
  "",
].join("\n")

/**
 * With strict keys, the default, an unknown key is a type error, and the values must match the
 * placeholders of the key. The codes are always a union.
 */
const STRICT_CHECK = [
  'import { Locale } from "@mannisto/astro-i18n/runtime"',
  'const code: "en" | "fi" = Locale.defaultLocale',
  'const { t } = Locale.use({ url: new URL("https://example.com/fi/") })',
  't("nav.home")',
  "// @ts-expect-error The key is not in the translations",
  't("nav.homer")',
  't("items", { count: 2 })',
  "// @ts-expect-error A plural group needs a count",
  't("items")',
  "// @ts-expect-error The key has no placeholder {{name}}",
  't("items", { count: 2, name: "Ada" })',
  "export { code }",
  "",
].join("\n")

/**
 * Runs the TypeScript compiler of the package in a site.
 */
function typecheck(site: string) {
  return Command.run(path.join(ROOT, "node_modules/.bin/tsc"), ["--noEmit"], { cwd: site })
}

/**
 * Packs the package into a folder, copies a fixture site to the folder, and installs the
 * packed package and the dependencies in the site. Returns the path of the site.
 */
async function packedSite(folder: string, fixture: string, dependencies: string[]) {
  const site = path.join(folder, "fixtures", "site")
  const pack = await Command.run("pnpm", ["pack", "--pack-destination", folder], { cwd: ROOT })
  expect(pack.exitCode, pack.output).toBe(0)
  const tarball = fs.readdirSync(folder).find((file) => file.endsWith(".tgz"))

  fs.cpSync(Fixtures.path(fixture, "src"), path.join(site, "src"), { recursive: true })
  fs.cpSync(Fixtures.path(fixture, "astro.config.mjs"), path.join(site, "astro.config.mjs"))
  Files.write(
    site,
    "package.json",
    JSON.stringify({
      name: "astro-i18n-packed",
      private: true,
      type: "module",
      dependencies: {
        "@mannisto/astro-i18n": `file:${path.join(folder, String(tarball))}`,
        ...Object.fromEntries(dependencies.map((name) => [name, installedVersion(name)])),
      },
      packageManager: readJson(path.join(ROOT, "package.json")).packageManager,
    })
  )
  Files.write(site, "pnpm-workspace.yaml", "onlyBuiltDependencies:\n  - esbuild\n  - sharp\n")

  const install = await Command.run("pnpm", ["install", "--prefer-offline"], { cwd: site })
  expect(install.exitCode, install.output).toBe(0)
  return site
}

describe("packed package", () => {
  beforeAll(() => Fixtures.buildPackage(), 60_000)

  it("builds a site with the packed package", async () => {
    const folder = Files.folder()
    fs.cpSync(Fixtures.path("translations"), path.join(folder, "translations"), {
      recursive: true,
    })
    const site = await packedSite(folder, FIXTURE, ["astro", "@astrojs/node"])
    const build = await Command.run("pnpm", ["astro", "build"], { cwd: site })
    expect(build.exitCode, build.output).toBe(0)

    const home = fs.readFileSync(path.join(site, "dist/client/fi/index.html"), "utf8")
    expect(home).toContain('<h1 data-testid="title">Etusivu</h1>')
    expect(home).toContain('hreflang="x-default"')

    // The build writes the generated types to .astro, and the packed types read them
    Files.write(
      site,
      "tsconfig.json",
      JSON.stringify({
        extends: "astro/tsconfigs/strict",
        include: [".astro/types.d.ts", "src/types-check.ts"],
      })
    )
    Files.write(site, "src/types-check.ts", STRICT_CHECK)
    const strict = await typecheck(site)
    expect(strict.exitCode, strict.output).toBe(0)

    const config = fs.readFileSync(path.join(site, "astro.config.mjs"), "utf8")
    const loose = config.replace(
      'translations: "../../translations",',
      'translations: { directory: "../../translations", strict: false },'
    )
    expect(loose).not.toBe(config)
    Files.write(site, "astro.config.mjs", loose)
    const sync = await Command.run("pnpm", ["astro", "sync"], { cwd: site })
    expect(sync.exitCode, sync.output).toBe(0)
    Files.write(site, "src/types-check.ts", LOOSE_CHECK)
    const checked = await typecheck(site)
    expect(checked.exitCode, checked.output).toBe(0)
  })

  it("gives Sitemap.serialize of the sitemap entry the configuration of the integration", async () => {
    const site = await packedSite(Files.folder(), "cli/sitemap", ["astro"])
    const build = await Command.run("pnpm", ["astro", "build"], { cwd: site })
    expect(build.exitCode, build.output).toBe(0)
    expect(readJson(path.join(site, "dist/sitemap-urls.json"))).toContain(
      "https://example.com/about/"
    )
  })

  it("adds its 404 page with the redirect script to a static site without a 404 page", async () => {
    const folder = Files.folder()
    fs.cpSync(Fixtures.path("translations"), path.join(folder, "translations"), {
      recursive: true,
    })
    const site = await packedSite(folder, "slash/static-always", ["astro"])
    const build = await Command.run("pnpm", ["astro", "build"], { cwd: site })
    expect(build.exitCode, build.output).toBe(0)
    const page = fs.readFileSync(path.join(site, "dist/404.html"), "utf8")
    expect(page).toContain("<h1>404</h1>")
    expect(page).toContain("window.location.replace(")
  })
})
