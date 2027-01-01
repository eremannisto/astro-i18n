## MODIFIED Requirements

### Requirement: Pages without locale versions

`Locale.hreflang(url, site, locales)` SHALL return an empty list when the pathname after the Astro base is `/404`, `/404/` or `/404.html`. It SHALL also return an empty list for a page outside the `[locale]` folder: when `prefixDefaultLocale` is true, for each URL without a locale prefix, and when it is false, for a URL without a prefix that a page route outside `[locale]` matches. The integration SHALL get these routes from `astro:routes:resolved`.

#### Scenario: 404 page
- **WHEN** the 404 page calls `Locale.hreflang(Astro.url, site)` with `Astro.url` at `/404`
- **THEN** the result is an empty list

#### Scenario: Page outside the locale folder with a prefix for each locale
- **WHEN** `prefixDefaultLocale` is true and the URL is `https://example.com/privacy`
- **THEN** the result is an empty list

#### Scenario: URL without a prefix when the default locale has no prefix
- **WHEN** `prefixDefaultLocale` is false and the URL is `https://example.com/about`
- **THEN** the result has the links of the default locale page `/about`

#### Scenario: Page outside the locale folder without a default locale prefix
- **WHEN** `prefixDefaultLocale` is false, the site has `src/pages/privacy.astro`, and the page calls `Locale.hreflang(Astro.url)`
- **THEN** the result is an empty list, in dev and in the build
