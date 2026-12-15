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
 * Code that compiles with version 3.0. Without strictTypes, it must still compile.
 */
const LOOSE_CHECK = [
  'import { Locale } from "@mannisto/astro-i18n/runtime"',
  'const { t } = Locale.use({ url: new URL("https://example.com/fi/") })',
  "const name: string = String(Date.now())",
  "t(`nav.${name}`)",
  "const known: boolean = Locale.supported.includes(name)",
  "export { known }",
  "",
].join("\n")

/**
 * With strictTypes, the codes are a union and an unknown key is a type error.
 */
const STRICT_CHECK = [
  'import { Locale } from "@mannisto/astro-i18n/runtime"',
  'const code: "en" | "fi" = Locale.defaultLocale',
  'const { t } = Locale.use({ url: new URL("https://example.com/fi/") })',
  't("nav.home")',
  "// @ts-expect-error The key is not in the translations",
  't("nav.homer")',
  "export { code }",
  "",
].join("\n")

/**
 * Runs the TypeScript compiler of the package in a site.
 */
function typecheck(site: string) {
  return Command.run(path.join(ROOT, "node_modules/.bin/tsc"), ["--noEmit"], { cwd: site })
}

describe("packed package", () => {
  beforeAll(() => Fixtures.buildPackage(), 60_000)

  it("builds a site with the packed package", async () => {
    const folder = Files.folder()
    const site = path.join(folder, "fixtures", "site")

    const pack = await Command.run("pnpm", ["pack", "--pack-destination", folder], { cwd: ROOT })
    expect(pack.exitCode, pack.output).toBe(0)
    const tarball = fs.readdirSync(folder).find((file) => file.endsWith(".tgz"))

    fs.cpSync(Fixtures.path(FIXTURE, "src"), path.join(site, "src"), { recursive: true })
    fs.cpSync(Fixtures.path(FIXTURE, "astro.config.mjs"), path.join(site, "astro.config.mjs"))
    fs.cpSync(Fixtures.path("translations"), path.join(folder, "translations"), {
      recursive: true,
    })
    Files.write(
      site,
      "package.json",
      JSON.stringify({
        name: "astro-i18n-packed",
        private: true,
        type: "module",
        dependencies: {
          "@mannisto/astro-i18n": `file:${path.join(folder, String(tarball))}`,
          astro: installedVersion("astro"),
          "@astrojs/node": installedVersion("@astrojs/node"),
        },
        packageManager: readJson(path.join(ROOT, "package.json")).packageManager,
      })
    )
    Files.write(site, "pnpm-workspace.yaml", "onlyBuiltDependencies:\n  - esbuild\n  - sharp\n")

    const install = await Command.run("pnpm", ["install", "--prefer-offline"], { cwd: site })
    expect(install.exitCode, install.output).toBe(0)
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
    Files.write(site, "src/types-check.ts", LOOSE_CHECK)
    const loose = await typecheck(site)
    expect(loose.exitCode, loose.output).toBe(0)

    const config = fs.readFileSync(path.join(site, "astro.config.mjs"), "utf8")
    const strict = config.replace(
      "prefixDefaultLocale: true,",
      "prefixDefaultLocale: true,\n      strictTypes: true,"
    )
    expect(strict).not.toBe(config)
    Files.write(site, "astro.config.mjs", strict)
    const sync = await Command.run("pnpm", ["astro", "sync"], { cwd: site })
    expect(sync.exitCode, sync.output).toBe(0)
    Files.write(site, "src/types-check.ts", STRICT_CHECK)
    const checked = await typecheck(site)
    expect(checked.exitCode, checked.output).toBe(0)
  })
})
