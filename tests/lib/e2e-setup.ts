import { Fixtures } from "./fixtures"

/**
 * Builds the package and the fixtures before Playwright starts the servers of the projects.
 */
export default async function setup() {
  await Fixtures.build()
}
