import { Command, type CommandProcess, FOREGROUND } from "./command"
import { type Fixture, FIXTURES, Fixtures } from "./fixtures"

/**
 * "build" serves the build output of a fixture, and "dev" runs `astro dev`.
 */
export type ServerKind = "build" | "dev"

export type ServerCommand = {
  command: string
  args: string[]
  cwd: string
  env: Record<string, string>
}

export const Servers = {
  /**
   * Returns the command that serves a fixture on a port. A build with an adapter runs
   * the Node server of the build output, as in production.
   */
  command(fixture: Fixture, kind: ServerKind, port: number): ServerCommand {
    const cwd = Fixtures.path(fixture)
    const env = { ...FOREGROUND, HOST: "localhost", PORT: String(port) }
    if (kind === "dev") {
      return { command: "node_modules/.bin/astro", args: ["dev", "--port", `${port}`], cwd, env }
    }
    if (FIXTURES[fixture] === "static") {
      return {
        command: "node_modules/.bin/astro",
        args: ["preview", "--port", `${port}`],
        cwd,
        env,
      }
    }
    return { command: "node", args: ["dist/server/entry.mjs"], cwd, env }
  },

  /**
   * Starts the server of a fixture and waits until it listens.
   */
  async start(fixture: Fixture, kind: ServerKind, port: number): Promise<CommandProcess> {
    const { command, args, cwd, env } = Servers.command(fixture, kind, port)
    const server = Command.start(command, args, { cwd, env })
    const astroCommand = kind === "dev" || FIXTURES[fixture] === "static"
    await server.waitFor(astroCommand ? "ready in" : "Server listening")
    return server
  },
}
