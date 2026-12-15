import { spawn } from "node:child_process"

/**
 * Environment variables that keep `astro dev` and `astro preview` in the foreground.
 * Astro 7 moves the server to the background when it finds an AI agent.
 */
export const FOREGROUND = { ASTRO_DEV_BACKGROUND: "0", ASTRO_PREVIEW_BACKGROUND: "0" }

/**
 * Returns true for the variables that Vitest sets. Astro reads them: with NODE_ENV "test",
 * a build renders the pages as in dev, and with VITEST, the dev server stops.
 */
function isTestRunnerVariable(name: string): boolean {
  return name === "NODE_ENV" || name === "TEST" || name.startsWith("VITEST")
}

export type CommandProcess = {
  output: () => string
  exitCode: Promise<number | null>
  waitFor: (text: string) => Promise<void>
  stop: () => void
}

export const Command = {
  /**
   * Starts a command in its own process group, so stop() also stops the child
   * processes, for example the Astro process that pnpm starts.
   */
  start(
    command: string,
    args: string[],
    options: { cwd: string; env?: Record<string, string> }
  ): CommandProcess {
    const environment = Object.fromEntries(
      Object.entries(process.env).filter(([name]) => !isTestRunnerVariable(name))
    )
    const child = spawn(command, args, {
      cwd: options.cwd,
      detached: true,
      env: { ...environment, ...FOREGROUND, ...options.env },
    })

    let output = ""
    const listeners = new Set<() => void>()
    const collect = (data: Buffer) => {
      output += data.toString()
      for (const listener of listeners) listener()
    }
    child.stdout.on("data", collect)
    child.stderr.on("data", collect)

    const exitCode = new Promise<number | null>((resolve) => {
      child.on("close", (code) => resolve(code))
    })

    return {
      output: () => output,
      exitCode,
      waitFor(text: string) {
        return new Promise((resolve, reject) => {
          const check = () => {
            if (!output.includes(text)) return
            listeners.delete(check)
            resolve()
          }
          listeners.add(check)
          check()
          child.once("close", (code) => {
            reject(new Error(`The command stopped with code ${code} before "${text}":\n${output}`))
          })
        })
      },
      stop() {
        if (child.pid === undefined || child.exitCode !== null || child.signalCode !== null) return
        process.kill(-child.pid, "SIGTERM")
      },
    }
  },

  /**
   * Runs a command to the end and returns its exit code and output.
   */
  async run(
    command: string,
    args: string[],
    options: { cwd: string; env?: Record<string, string> }
  ): Promise<{ exitCode: number | null; output: string }> {
    const started = Command.start(command, args, options)
    const exitCode = await started.exitCode
    return { exitCode, output: started.output() }
  },
}
