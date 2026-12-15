import type { Fixture } from "./fixtures"
import type { ServerKind } from "./servers"

/**
 * The fixtures of the three outputs, each with and without a prefix for the default locale.
 */
export const MODES = [
  "static/prefixed",
  "static/unprefixed",
  "hybrid/prefixed",
  "hybrid/unprefixed",
  "server/prefixed",
  "server/unprefixed",
] as const satisfies Fixture[]

export const KINDS = ["build", "dev"] as const satisfies ServerKind[]
