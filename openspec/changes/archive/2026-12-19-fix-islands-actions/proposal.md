## Why

A server island and an Action that a script calls have their own URL, `/_server-islands/<name>` and `/_actions/<name>`. On `/fi/`, `Locale.use()` gives them the default locale, because their URL and their origin path have no locale prefix. A real build with the Node adapter showed `en` for both on `/fi/`. Also, with `prefixDefaultLocale: false`, a form Action on `/` or `/about` does not run. The middleware uses `context.rewrite()`, and Astro does not run the Actions after this rewrite.

## What Changes

- `Locale.use()` reads the locale prefix of the `Referer` header for a request to a server island or to an Action. It reads only a `Referer` from the same origin, and only after the URL and the origin path. The Astro docs recommend the `Referer` header to get the page URL in a server island.
- The integration reads the server island prefix from the Astro option `serverIslands.routePrefix`. The default is `/_server-islands/`.
- The middleware renders the default locale page with `next(path)`, not with `context.rewrite()`. Astro then runs the Actions of a form.

## Capabilities

### New Capabilities

### Modified Capabilities

- `locale-api`: `Locale.use()` reads the `Referer` header for the server islands and the Actions.
- `middleware-redirects`: the rewrite to the default locale keeps the Actions of a form.

## Impact

- `src/lib/locale.ts`, `src/lib/config.ts`, `src/index.ts`, `src/types.ts`: the `Referer` check and the `internalRoutes` field.
- `src/middleware.ts`: the rewrite with `next(path)`.
- Tests: `tests/build/islands.test.ts`, the island and the Actions in the `server/*` fixtures, unit tests.
- Docs (not in this repo): tell users that a server island and an Action get the locale from the `Referer` header, and that a strict `Referrer-Policy` removes it.
