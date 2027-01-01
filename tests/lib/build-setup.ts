import type { TestProject } from "vitest/node"

import { type Fixture, Fixtures } from "./fixtures"
import { KINDS, MODES } from "./modes"
import { freePorts } from "./port"
import { type ServerKind, Servers } from "./servers"

/**
 * The servers that the build tests send requests to: each output in dev and in the build,
 * and the build of the fixtures for the base path, the trailing slash and the options.
 */
const BUILD_SERVERS: [Fixture, ServerKind][] = [
  ...MODES.flatMap((fixture) => KINDS.map((kind): [Fixture, ServerKind] => [fixture, kind])),
  ["base/server-prefixed", "build"],
  ["base/hybrid-unprefixed", "build"],
  ["slash/server-unprefixed", "build"],
  ["slash/static-prefixed", "dev"],
  ["slash/static-always", "dev"],
  ["slash/static-file", "dev"],
  ["slash/static-preserve", "dev"],
  ["slash/server-always", "build"],
  ["slash/server-always", "dev"],
  ["slash/hybrid-always", "build"],
  ["options/server-prefixed", "build"],
]

declare module "vitest" {
  export interface ProvidedContext {
    /** The URL of each server, with the key "<fixture> <kind>", for example "server/prefixed build". */
    servers: Record<string, string>
  }
}

/**
 * Builds the fixtures and starts the servers one time for all build tests.
 */
export default async function setup(project: TestProject) {
  await Fixtures.build()
  const ports = await freePorts("ASTRO_I18N_BUILD_PORTS", BUILD_SERVERS.length)
  const results = await Promise.allSettled(
    BUILD_SERVERS.map(([fixture, kind], index) => Servers.start(fixture, kind, ports[index]))
  )
  const servers = results.flatMap((result) => (result.status === "fulfilled" ? [result.value] : []))
  const stop = () => {
    for (const server of servers) server.stop()
  }
  const failure = results.find((result) => result.status === "rejected")
  if (failure) {
    stop()
    throw failure.reason
  }
  project.provide(
    "servers",
    Object.fromEntries(
      BUILD_SERVERS.map(([fixture, kind], index) => [
        `${fixture} ${kind}`,
        `http://localhost:${ports[index]}`,
      ])
    )
  )
  return stop
}
