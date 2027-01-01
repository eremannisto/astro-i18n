## Why

On Vercel and Netlify, a 404 response of a site with `output: "static"` and an adapter has an empty body. Astro gets a prerendered `404.html` with an HTTP request to the site itself, and that request fails without `security.allowedDomains`. A real build with the Vercel harness and the Netlify function gave `/fi/old-page -> 404, bytes=0`. Node and Cloudflare read the file from the disk, so they work. Also, the 404 page always has the default locale, because `Locale.use()` reads only `Astro.url`, which is `/404`.

## What Changes

- In a build with an adapter, the integration renders `src/pages/404.*` on demand with the `astro:route:setup` hook. The function renders the page itself, with no HTTP request. Dev does not change, because a rewrite from an on-demand page to a prerendered page is forbidden in dev.
- The build with an adapter has no `404.html` file. An `export const prerender = true` in the 404 page gets an override.
- `Locale.use()` reads the locale prefix of `Astro.url`. When the URL has no prefix, it reads the prefix of `Astro.originPathname`, the path before a rewrite. So the 404 page of `/fi/old-page` has the locale `fi`.

## Capabilities

### New Capabilities

### Modified Capabilities

- `middleware-redirects`: a new requirement for the on-demand 404 page, and the 404 handling without a 404 page.
- `locale-api`: `Locale.use()` reads the path before a rewrite.

## Impact

- `src/index.ts`: the `astro:route:setup` hook and the `notFoundPagePrefix` function.
- `src/lib/locale.ts`, `src/types.ts`: `Locale.use()` and the `originPathname` field of `AstroContext`.
- `src/middleware.ts`: the JSDoc of `notFound`.
- Tests: `tests/unit/integration.test.ts`, `tests/unit/locale.test.ts`, `tests/build/not-found.test.ts`, `tests/lib/http.ts`, `tests/lib/unit.ts`.
- Docs (not in this repo): tell users that a build with an adapter has no `404.html`, and that the 404 page renders on demand.
