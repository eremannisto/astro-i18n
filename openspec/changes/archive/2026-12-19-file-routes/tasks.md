## 1. Code

- [x] 1.1 Keep the regular expressions of the file routes from the `astro:routes:resolved` hook in the resolved configuration.
- [x] 1.2 In dev, load the virtual module again when the file routes change.
- [x] 1.3 Use the file routes in `Paths.isFile`, `Paths.slash`, the middleware and the redirect script.

## 2. Tests

- [x] 2.1 Unit tests of `Paths.isFile`, `Paths.slash`, the middleware, the script and the hook.
- [x] 2.2 Dot pages, a dot endpoint and `rss.xml` in `server/prefixed` and in the new fixture `slash/static-always`.
- [x] 2.3 Build tests of the redirects, the files and the script options. A dev test that adds and removes an endpoint.
- [x] 2.4 Browser tests of the redirect script with dot paths.

## 3. Check

- [x] 3.1 Run the unit, build and browser tests. Check that the dev test fails without the reload.
