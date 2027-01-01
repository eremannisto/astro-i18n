import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { Command } from "./command"

/**
 * The root folder of the package.
 */
export const ROOT = fileURLToPath(new URL("../../", import.meta.url))

/**
 * The fixture sites that the tests build, and the Astro output of each site:
 * "static" without an adapter, "hybrid" for static output with an adapter, or "server".
 */
export const FIXTURES = {
  "static/prefixed": "static",
  "static/unprefixed": "static",
  "server/prefixed": "server",
  "server/unprefixed": "server",
  "hybrid/prefixed": "hybrid",
  "hybrid/unprefixed": "hybrid",
  "base/static-prefixed": "static",
  "base/server-prefixed": "server",
  "base/hybrid-unprefixed": "hybrid",
  "slash/static-prefixed": "static",
  "slash/static-always": "static",
  "slash/static-file": "static",
  "slash/static-preserve": "static",
  "slash/server-unprefixed": "server",
  "slash/server-always": "server",
  "slash/hybrid-always": "hybrid",
  "options/static-prefixed": "static",
  "options/server-prefixed": "server",
} as const

export type Fixture = keyof typeof FIXTURES

function isFixture(name: string): name is Fixture {
  return name in FIXTURES
}

/**
 * Returns the time of the newest change of a file in the given paths.
 * It does not look into node_modules and into the output of Astro.
 */
function newestChange(paths: string[]): number {
  let newest = 0
  for (const entry of paths) {
    if (!fs.existsSync(entry)) continue
    const stat = fs.statSync(entry)
    if (stat.isDirectory()) {
      const children = fs
        .readdirSync(entry)
        .filter((child) => !["node_modules", "dist", ".astro"].includes(child))
        .map((child) => path.join(entry, child))
      newest = Math.max(newest, newestChange(children))
    } else {
      newest = Math.max(newest, stat.mtimeMs)
    }
  }
  return newest
}

/**
 * Returns true when the newest file in the output is older than a change in the inputs.
 */
function isStale(output: string, inputs: string[]): boolean {
  if (!fs.existsSync(output)) return true
  const outputFiles = fs
    .readdirSync(output, { recursive: true, encoding: "utf8" })
    .map((file) => path.join(output, file))
  return newestChange(outputFiles) < newestChange(inputs)
}

/**
 * Builds a fixture when the fixture or the package changed after the last build.
 * A failed build removes the output, so the next run builds the fixture again.
 */
async function buildFixture(fixture: Fixture): Promise<void> {
  const inputs = [
    Fixtures.path(fixture),
    Fixtures.path("translations"),
    path.join(ROOT, "src"),
    path.join(ROOT, "dist"),
    path.join(ROOT, "pnpm-lock.yaml"),
  ]
  const output = Fixtures.path(fixture, "dist")
  if (!isStale(output, inputs)) return
  const build = await Command.run("node_modules/.bin/astro", ["build"], {
    cwd: Fixtures.path(fixture),
  })
  if (build.exitCode !== 0) {
    fs.rmSync(output, { recursive: true, force: true })
    throw new Error(`The build of ${fixture} failed:\n${build.output}`)
  }
}

export const Fixtures = {
  /**
   * Returns the names of all fixtures that the tests build.
   */
  names(): Fixture[] {
    return Object.keys(FIXTURES).filter(isFixture)
  },

  /**
   * Returns the absolute path of a file in the fixtures folder.
   */
  path(fixture: string, ...files: string[]): string {
    return path.join(ROOT, "tests/fixtures", fixture, ...files)
  },

  /**
   * Returns the absolute path of the files that the browser gets from a built fixture.
   * With an adapter, Astro puts them in `dist/client`.
   */
  client(fixture: Fixture): string {
    return FIXTURES[fixture] === "static"
      ? Fixtures.path(fixture, "dist")
      : Fixtures.path(fixture, "dist", "client")
  },

  /**
   * Reads a file that the browser gets from a built fixture, for example "fi/index.html".
   */
  read(fixture: Fixture, file: string): string {
    return fs.readFileSync(path.join(Fixtures.client(fixture), file), "utf8")
  },

  /**
   * Builds the package when its source changed after the last build.
   */
  async buildPackage(): Promise<void> {
    const inputs = ["src", "tsdown.config.ts", "package.json"].map((file) => path.join(ROOT, file))
    if (!isStale(path.join(ROOT, "dist"), inputs)) return
    const build = await Command.run("pnpm", ["build"], { cwd: ROOT })
    if (build.exitCode !== 0) throw new Error(`The package build failed:\n${build.output}`)
  },

  /**
   * Builds the package, then all fixtures at the same time.
   * It skips each build whose output is newer than its source.
   */
  async build(): Promise<void> {
    await Fixtures.buildPackage()
    await Promise.all(Fixtures.names().map((fixture) => buildFixture(fixture)))
  },
}
