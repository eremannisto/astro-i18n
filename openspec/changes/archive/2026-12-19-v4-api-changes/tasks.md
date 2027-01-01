## 1. Code

- [x] 1.1 Replace `cookieName` with the `cookie` option, with a migration error, `Secure` on HTTPS and the `enabled` condition.
- [x] 1.2 Remove `LocaleCookie`, and add the cookie script with `injectScript("head-inline")`.
- [x] 1.3 Remove `LocaleRedirect`. Add the redirect script to `404.html` in `astro:build:done`, and inject a 404 page when the site has none.
- [x] 1.4 Run the middleware and the on-demand routes in dev for a static site with a prefix.
- [x] 1.5 Add the `path` field to `Locale.use()`.
- [x] 1.6 Make `Locale.url()` and `Locale.switch()` throw for an unknown code, and rename the parameter to `code`.
- [x] 1.7 Make `site` optional in `Locale.hreflang()` and in `LocaleHreflang`.
- [x] 1.8 Export `Sitemap.serialize()`.
- [x] 1.9 Move the middleware and the root route to `./internal/*`, and remove `typesVersions`.

## 2. Tests

- [x] 2.1 Unit tests of the cookie option, the cookie script, the 404 script, `path`, `hreflang` without a site, and the injected routes.
- [x] 2.2 Build tests of the cookie script, the injected 404 page, `path`, and dev redirects of a static site.
- [x] 2.3 E2E tests of the cookie script and the 404 script, and a package test of the injected 404 page.

## 3. Check

- [x] 3.1 Run all test projects, the lint and the package build.
