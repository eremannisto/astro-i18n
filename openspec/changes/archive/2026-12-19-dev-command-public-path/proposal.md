## Why

The middleware read `import.meta.env.DEV`. Astro fills this value from a `DEV` environment variable, so a build with `DEV=1` in the shell ran the middleware on prerendered pages, and `404.html` became a redirect page. The `path` field of `Locale.use()` followed the form of `Astro.url`, so it was `/about` in dev and `/about/` in a static build. With `build.format: "file"`, the build URL ends in `.html`: `path` was `/about.html`, and the page `/fi.html` got the default locale.

## What Changes

- The integration sets `dev` in the virtual configuration from the Astro command. The middleware reads `config.dev`, not `import.meta.env.DEV`.
- The configuration also gets the Astro `build.format` option as `format`.
- `path` follows `trailingSlash` and is the same in dev and in the build. With `"ignore"`, a prerendered page gets the form of its build output, and a page that renders on demand keeps the form of the request. The root and the files stay unchanged.
- The `.html` of a build URL with `build.format: "file"` has no effect on the locale, on `path`, on `Locale.fromURL()` and on the hreflang links.

## Capabilities

### New Capabilities

### Modified Capabilities

- `middleware-redirects`: the dev value comes from the Astro command.
- `locale-api`: the public path rules, and the locale of a build URL with `.html`.
- `hreflang`: the links of a build URL with `.html`.

## Impact

- Code: `src/types.ts`, `src/lib/config.ts`, `src/index.ts`, `src/middleware.ts`, `src/lib/paths.ts`, `src/lib/locale.ts`.
- Tests: unit tests, `tests/build/dev-variable.test.ts`, `tests/build/path.test.ts`, `tests/build/modes.test.ts`, the new fixtures `cli/dev-variable` and `slash/static-file`.
- Docs (not in this repo): the `path` field in the `Locale` reference and the SEO page.
