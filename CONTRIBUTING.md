# Contributing

## Setup

```bash
pnpm install                          # Install the dependencies
pnpm exec playwright install chromium # Install the browser for the e2e tests
```

## Development

```bash
pnpm build  # Build the package, then check it with publint and attw
pnpm format # Format the code
pnpm lint   # Check the format, the lint rules and the types
pnpm check  # Fix the format and the lint problems that have a safe fix
```

Commit the `dist` folder after a build. CI makes a new build and fails if `dist` is different.

## Tests

```bash
pnpm test          # Run all tests
pnpm test:unit     # Run the unit tests
pnpm test:types    # Check the public types, also with generated types
pnpm test:build    # Build the fixtures, then check their output and their servers
pnpm test:e2e      # Build the fixtures, then run the browser tests
pnpm test:package  # Pack the package, then build a site with it
pnpm test:coverage # Run the unit tests with a coverage report
```

Each script runs alone. The coverage report must stay above the thresholds in `vitest.config.ts`.

The folder of a test tells what it checks:

| Folder | Content |
|---|---|
| `tests/unit/` | One module, with mock data. No Astro build and no server. |
| `tests/types/` | The public types. `strict/` and `loose/` check them with the types that the integration generates, with `translations.strict` on and off. |
| `tests/build/` | The HTML and the files of the fixture builds, and HTTP checks with `fetch`: status codes, redirects and cookies |
| `tests/e2e/` | Only behavior that needs a browser: the client redirects, the language switcher and the cookie script |
| `tests/package/` | The packed package in a site outside the workspace |
| `tests/fixtures/` | The sites that the build and e2e tests use |
| `tests/lib/` | The shared test helpers |

The fixtures:

| Folder | Content |
|---|---|
| `static/`, `server/`, `hybrid/` | One site for each rendering mode, with a `prefixed` and an `unprefixed` version |
| `base/` | Sites with the Astro `base` option set to `/docs` |
| `slash/` | Sites with other `trailingSlash` and `build.format` options: `never`, `always`, `file` and `preserve` |
| `options/` | Sites with header detection, a cookie name, a `lang` and the `site` option |
| `translations/` | The translation files that all sites use |
| `cli/` | Sites that a test builds or starts itself |

The build and e2e tests build all fixtures at the same time before they start. A fixture builds again only when the fixture or the package changed after its last build. Each server starts one time and gets a free port.

The build tests run all routing checks on the `server/` sites. The other sites run only the checks whose code is different, for example the prerendered pages of a hybrid site. In dev, the tests check only the sites whose middleware or routes are different in dev.

CI runs each group of tests in a separate job. The build and e2e jobs run on the newest Astro 7 and on Astro 6.4.6, the lowest version that the package supports.

## Publishing

```bash
# Switch to main and make sure that it is up to date
git checkout main
git fetch origin
git pull origin main

# Run all tests
pnpm test

# Change the version number, then create and push a version tag
git tag vX.Y.Z
git push origin vX.Y.Z

# Publish to npm
pnpm publish --access public
```

The `prepublishOnly` script runs `pnpm build` before it publishes.
