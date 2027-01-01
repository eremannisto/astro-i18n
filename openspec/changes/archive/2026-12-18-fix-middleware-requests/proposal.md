## Why

With `prefixDefaultLocale: true` and an adapter, the middleware redirects each path without a locale prefix. A request for `/favicon.ico` or `/robots.txt` that is not in `public/` gets a 302 to `/en/favicon.ico`, and then a 404. Bots and browsers make two requests. A POST to `/about` also gets a 302, and the browser changes it to a GET and drops the body. A `curl` on the built `server/prefixed` fixture showed `/favicon.ico 302 /en/favicon.ico` and `POST /about 302`.

## What Changes

- The middleware does not redirect a path whose last segment has a dot, for example `/favicon.ico`. It shows the 404 page with the status 404.
- The locale redirect uses the status 302 for GET and HEAD requests, and 307 for all other methods. A 307 keeps the method and the body.
- A new function `Paths.isFile` has the file check. `Paths.slash` and the middleware use it.

## Capabilities

### New Capabilities

### Modified Capabilities

- `middleware-redirects`: the redirect status and the file paths.

## Impact

- `src/middleware.ts`: the prefix branch and `redirect`.
- `src/lib/paths.ts`: `Paths.isFile`.
- Tests: `tests/unit/middleware.test.ts`, `tests/unit/paths.test.ts`, `tests/build/requests.test.ts`, and `Site.request` in `tests/lib/http.ts`.
- A page in `[locale]` with a dot in its last segment, for example `/[locale]/feed.xml`, gets no redirect from `/feed.xml`. The open item C12 (a dot in a slug) uses the same check.
