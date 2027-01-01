## 1. Code

- [x] 1.1 In `src/index.ts`, in a build with an adapter, set `prerender = false` for `src/pages/404.*` in the `astro:route:setup` hook.
- [x] 1.2 In `Locale.use()`, read the locale prefix of `Astro.originPathname` when `Astro.url` has no prefix.
- [x] 1.3 Change the JSDoc of `notFound` in `src/middleware.ts`.

## 2. Tests

- [x] 2.1 Unit tests of the hook: adapter and build give `prerender = false`. Dev and no adapter give no change. Other pages do not change. The hook uses the Astro `srcDir`.
- [x] 2.2 Unit tests of `Locale.use()` with an origin pathname.
- [x] 2.3 Build tests: the build of `hybrid/*` has no `404.html`, and `/fi/old-page` gives the 404 page with `lang="fi"` on each adapter fixture, in dev and in the build.

## 3. Check

- [x] 3.1 Run the unit, type, build and lint checks.
- [x] 3.2 Run the end-to-end and package tests.
- [x] 3.3 Check the Node, Vercel and Netlify adapter harnesses: `/fi/old-page` gives the 404 page body and `<html lang="fi">`.
