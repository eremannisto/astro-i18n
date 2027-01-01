## 1. Code

- [x] 1.1 `Paths.isFile()` also tests the path with the default locale prefix when the default locale has no prefix.
- [x] 1.2 Keep the shared page routes in `astro:routes:resolved`, and load the virtual module again in dev when they change.
- [x] 1.3 `Hreflang.hasLinks()` returns false for a path without a prefix that a shared route matches.

## 2. Tests

- [x] 2.1 Unit tests of `Locale.url()` in both entries, `Paths.isFile()`, `Locale.hreflang()` with shared routes, and the routes hook.
- [x] 2.2 A dev and a build test of the file links of each locale, and a build test of `Locale.hreflang()` on `/privacy`.

## 3. Check

- [x] 3.1 Run all test projects, the lint and the package build.
