## Why

`Locale.url()` can return a URL to another site. For the default locale without a prefix, `Locale.url("en", "//evil.com/x")` returns `//evil.com/x`, which a browser reads as a URL on `evil.com`. A static host can show the 404 page for `https://site.com//evil.com/x`, and a language switcher on that page then sends the visitor to `evil.com`. `Locale.hreflang()` also makes `https://evil.com/x` from such a path.

`Locale.url()` also breaks a path with a query or a hash. With `trailingSlash: "always"`, `/about?x=1` gives `/fi/about?x=1/`. `Locale.url("en", "/fi#top")` gives `/fi#top`, not `/#top`. `Locale.switch()` drops the query and the hash of the current page.

## What Changes

- `Paths.localize` changes each backslash to a slash, and each run of slashes to one slash, before all other steps. The result is always a path on the same site. `Locale.url()`, `Locale.switch()` and `Locale.hreflang()` use it.
- `Paths.localize` splits the path into the pathname, the query and the hash. It changes only the pathname, and then adds the query and the hash again.
- `Locale.switch()` without a path uses the current pathname with `location.search` and `location.hash`.

## Capabilities

### New Capabilities

### Modified Capabilities

- `routing`: locale URLs stay on the site and keep the query and the hash.
- `language-cookie`: the switcher keeps the query and the hash.
- `hreflang`: the links stay on the site.

## Impact

- `src/lib/paths.ts`: `Paths.localize`, and the new functions `split` and `normalize`.
- `src/lib/client.ts`: `Locale.switch()` and the JSDoc of `Locale.url()`.
- `src/lib/locale.ts`: the JSDoc of `Locale.url()` and `Locale.switch()`.
- Tests: `tests/unit/paths.test.ts`, `tests/unit/locale.test.ts`.
