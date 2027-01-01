## Why

A shared layout with `<LocaleHreflang>` adds hreflang links to each page. On `/privacy` and on the 404 page, the links go to `/fi/privacy/` and `/fi/404/`, which do not exist. The page `/privacy/` also has no link to itself, so the group of links is not valid.

The docs tell users to write `site={Astro.site ?? Astro.url.origin}`. In a static build without the Astro `site` option, `Astro.url.origin` is `http://localhost:4321`, so the published HTML has hreflang links to localhost. The build test helper `Html.hreflang()` compared only the pathname, so the tests did not see it.

## What Changes

- `LocaleHreflang` renders nothing when `Astro.routePattern` does not start with `/[locale]`. This includes the 404 page and the pages outside the `[locale]` folder.
- The `site` prop of `LocaleHreflang` is optional. The default is `Astro.site`. On a locale page without a site, the component throws: "LocaleHreflang needs the Astro site option".
- `Locale.hreflang()` returns an empty list for the 404 page (`/404`, `/404/`, `/404.html` after the base). When `prefixDefaultLocale` is true, it also returns an empty list for a URL without a locale prefix.
- `Locale.hreflang()` cannot read the route. When `prefixDefaultLocale` is false, `/privacy` and the default locale page `/about` look the same. The function keeps the links for such a URL. The component has the full rule.
- The test fixtures set the Astro `site` option and do not use `Astro.url.origin`. `Html.hreflang()` compares the full URL.

## Capabilities

### New Capabilities

### Modified Capabilities

- `hreflang`: the component and the function give no links for pages without locale versions, and the component needs a site.

## Impact

- `src/components/LocaleHreflang.astro`: the route check, the optional `site` prop and the error.
- `src/lib/hreflang.ts`: `Hreflang.hasLinks`.
- `src/lib/locale.ts`: `Locale.hreflang()`.
- Fixtures: `site: "https://example.com"` in each fixture of the build tests, `<LocaleHreflang url={Astro.url} />` in the pages, and `LocaleHreflang` in `404.astro` and `privacy.astro` of the six mode fixtures. A new fixture `tests/fixtures/cli/hreflang-site` without a site.
- Tests: `tests/lib/http.ts`, `tests/unit/locale.test.ts`, `tests/build/modes.test.ts`, `tests/build/build-errors.test.ts`, and the full URLs in `base`, `detect-page`, `hreflang` and `static-output` tests.
- `pnpm-lock.yaml`: the importer of the new fixture.
- Docs (not in this repo): remove `Astro.url.origin` from the examples, and tell users to set the Astro `site` option.
