## 1. Code

- [x] 1.1 Set the version to 4.0.0.
- [x] 1.2 Generate the placeholder values of each key with the strict option, and type `t()` with them.
- [x] 1.3 Keep the page routes in `astro:routes:resolved` with the render time, the index flag and the shared flag. Remove the separate shared route list. Do not give the page routes to the browser.
- [x] 1.4 Use the index flag in `Paths.page()` for `build.format: "preserve"`.
- [x] 1.5 Give the hreflang links of a prerendered page the form of `Paths.page()`.
- [x] 1.6 Redirect a page path with a dot to the path with the slash with `trailingSlash: "always"`.

## 2. Tests

- [x] 2.1 Unit tests of the declarations, `Paths.page()`, `Paths.routes()`, `Locale.use()`, `Locale.hreflang()`, the routes hook, the Vite module and the middleware.
- [x] 2.2 Type tests of the placeholder values, strict and loose, and a check in the packed site.
- [x] 2.3 Build tests of the slash redirect (server and hybrid, in dev and in the build), of `path` and the hreflang links with `preserve`, and of the hreflang links of `/about` and `/fi/about` in dev and in the build.
- [x] 2.4 Manual builds of the server site without a default locale prefix and the hybrid site with a prefix.

## 3. Check

- [x] 3.1 Run all test projects, the lint, the package build and the OpenSpec validation.
