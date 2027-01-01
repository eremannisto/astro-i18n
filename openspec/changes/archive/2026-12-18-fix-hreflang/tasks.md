## 1. Code

- [x] 1.1 In `LocaleHreflang`, render nothing when the route is not in the `[locale]` folder.
- [x] 1.2 Make the `site` prop optional with `Astro.site` as the default, and throw a clear error on a locale page without a site.
- [x] 1.3 Add `Hreflang.hasLinks`, and return an empty list from `Locale.hreflang()` for the 404 page, and for a URL without a prefix when each locale has a prefix.

## 2. Tests

- [x] 2.1 Make `Html.hreflang()` compare the full URL, and change the expected values.
- [x] 2.2 Set the Astro `site` option in the fixtures, and remove `Astro.url.origin`.
- [x] 2.3 Build tests: `/privacy` and the 404 page of `/fi/banana` have no hreflang links, on each mode fixture, in dev and in the build.
- [x] 2.4 Build test: a build without a site stops with the error of `LocaleHreflang`.
- [x] 2.5 Unit tests of `Locale.hreflang()` for the 404 page, a URL without a prefix, and the base.

## 3. Check

- [x] 3.1 Run the unit, type, build and lint checks.
- [x] 3.2 Run the end-to-end and package tests.
