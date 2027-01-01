## Why

The docs job found two bugs. With `prefixDefaultLocale: false` and `trailingSlash: "always"`, `Locale.url("en", "/rss.xml")` gave `/rss.xml/` for an endpoint in `[locale]`, but `/fi/rss.xml` for Finnish. With `prefixDefaultLocale: false`, `Locale.hreflang(Astro.url)` gave links on a page outside `[locale]`, for example `/privacy`, so the docs told users to pass `hreflang={[]}` to `<Metadata>` on such pages.

## What Changes

- A path of the default locale without a prefix is a file when the path with the default locale prefix matches a file route. This applies to the server entry and the client entry.
- The integration keeps the regular expressions of the pages outside `[locale]` from `astro:routes:resolved`. `Locale.hreflang()` returns `[]` for a path without a locale prefix that one of these routes matches. The signature does not change: `Locale.hreflang(Astro.url)`.

## Capabilities

### New Capabilities

### Modified Capabilities

- `routing`: files of the default locale without a prefix.
- `hreflang`: no links on a page outside `[locale]` without a default locale prefix.

## Impact

- Code: `src/lib/paths.ts`, `src/lib/hreflang.ts`, `src/lib/locale.ts`, `src/lib/config.ts`, `src/types.ts`, `src/index.ts`.
- Tests: unit tests, `tests/build/routes.test.ts`, `tests/build/modes.test.ts`, the privacy pages of the unprefixed fixtures.
- Docs (not in this repo): remove the `hreflang={[]}` workaround.
