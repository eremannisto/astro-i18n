## Why

`Paths.isFile` said that a path with a dot in the last segment is a file. Astro makes normal pages from `blog/v4.0.astro` and `team/j.smith.astro`. So with `prefixDefaultLocale: true`, an on-demand site sent a 404 for `/blog/v4.0`, not a redirect. The server sent a 404 for `/ere.pdf`, but the script of the 404 page opened `/en/ere.pdf`. `/rss.xml/` went to `/en/rss.xml/`, which is a 404. With `trailingSlash: "always"`, `Locale.url()` added no slash to a page with a dot.

## What Changes

- The integration reads the routes in the `astro:routes:resolved` hook. A file route is an endpoint whose pattern ends in a file extension, the same rule as the Astro router. The virtual module gets the regular expressions of these routes as `fileRoutes`.
- In dev, Astro runs the hook again when a route changes. The integration then loads the virtual module again.
- `Paths.isFile` tests a path against the file routes. `Paths.slash` removes the slash at the end of a file, and follows `trailingSlash` for all other paths, also for a page with a dot.
- The middleware sends a 404 only for a path that a file route matches, for example `/rss.xml/`. All other paths without a prefix get a redirect, also `/favicon.ico` without a file.
- The redirect script of the 404 page gets only the file routes. It uses the same rules as the server.

## Capabilities

### New Capabilities

### Modified Capabilities

- `routing`: the trailing slash rule for files, and the file routes from the Astro routes.
- `middleware-redirects`: the 404 for file paths without a prefix.
- `static-redirects`: the redirect script uses the file routes.

## Impact

- `src/index.ts`, `src/lib/paths.ts`, `src/lib/script.ts`, `src/lib/hreflang.ts`, `src/middleware.ts`, `src/lib/config.ts`, `src/types.ts`.
- Tests: unit tests, `tests/build/dots.test.ts`, `tests/build/routes.test.ts`, `tests/e2e/dots.test.ts`, the fixtures `slash/static-always` and `cli/routes`, and dot routes in `server/prefixed`.
- Behavior change: `/favicon.ico` without a file in `public/` gets a redirect to `/en/favicon.ico` and then the 404 page. Before, it got the 404 page at once.
- Astro limit: with `trailingSlash: "always"` and on-demand pages, Astro sends a 404 for `/fi/blog/v4.0` without the slash. Plain Astro does the same.
