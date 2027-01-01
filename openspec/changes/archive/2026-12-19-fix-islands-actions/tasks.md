## 1. Code

- [x] 1.1 In `Locale.use()`, read the locale prefix of a same-origin `Referer` header for a request to an internal Astro route, after the URL and the origin path.
- [x] 1.2 Add the `internalRoutes` field to the resolved configuration, with the island prefix of the Astro config.
- [x] 1.3 In the middleware, render the default locale page with `next(path)`.

## 2. Tests

- [x] 2.1 Unit tests of `Locale.use()` with a `Referer` header, and of the rewrite with `next()`.
- [x] 2.2 A server island and two Actions in the `server/*` fixtures.
- [x] 2.3 Build tests in build and in dev: the island, the Action of a script and the form Action get the locale of the page.

## 3. Check

- [x] 3.1 Run the unit and build tests. Check that the new tests fail with the old code.
