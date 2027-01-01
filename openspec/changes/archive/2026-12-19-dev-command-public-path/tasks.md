## 1. Code

- [x] 1.1 Add `dev` and `format` to the resolved configuration, and set them from the Astro command and `build.format`.
- [x] 1.2 Read `config.dev` in the middleware.
- [x] 1.3 Add `Paths.page()` and `Paths.withoutHtml()`, and use them in `Locale.use()`, `Paths.locale()` and `Locale.hreflang()`.

## 2. Tests

- [x] 2.1 Unit tests of the dev value, `Paths.page()`, `Paths.withoutHtml()`, `path` and the `.html` build URLs.
- [x] 2.2 A build test with `DEV=1` in the environment, and build and dev tests of `path` for `always`, `never`, `ignore` and `build.format: "file"`.
- [x] 2.3 Remove the `DEV` workaround from the test helper.

## 3. Check

- [x] 3.1 Run all test projects, the lint and the package build.
