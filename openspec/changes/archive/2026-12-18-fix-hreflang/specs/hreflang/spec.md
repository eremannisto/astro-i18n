## ADDED Requirements

### Requirement: Pages without locale versions

`Locale.hreflang(url, site, locales)` SHALL return an empty list when the pathname after the Astro base is `/404`, `/404/` or `/404.html`. When `prefixDefaultLocale` is true, it SHALL also return an empty list for a URL without a locale prefix.

#### Scenario: 404 page
- **WHEN** the 404 page calls `Locale.hreflang(Astro.url, site)` with `Astro.url` at `/404`
- **THEN** the result is an empty list

#### Scenario: Page outside the locale folder with a prefix for each locale
- **WHEN** `prefixDefaultLocale` is true and the URL is `https://example.com/privacy`
- **THEN** the result is an empty list

#### Scenario: URL without a prefix when the default locale has no prefix
- **WHEN** `prefixDefaultLocale` is false and the URL is `https://example.com/about`
- **THEN** the result has the links of the default locale page `/about`

## MODIFIED Requirements

### Requirement: LocaleHreflang component

`LocaleHreflang` SHALL render one `<link rel="alternate">` element with `href` and `hreflang` for each link of `Locale.hreflang()` with its `url`, `site` and `locales` props. The `site` prop SHALL be optional, and the default SHALL be `Astro.site`. The component SHALL render nothing when `Astro.routePattern` does not start with `/[locale]`. On a locale page without a site, the component SHALL throw an error that tells the user to set the Astro `site` option.

#### Scenario: Layout
- **WHEN** a layout has `<LocaleHreflang url={Astro.url} site="https://example.com" />`
- **THEN** the page head has the alternate links of the page

#### Scenario: Site option
- **WHEN** the Astro `site` option is `https://example.com` and a layout has `<LocaleHreflang url={Astro.url} />`
- **THEN** each link starts with `https://example.com/`

#### Scenario: Page outside the locale folder
- **WHEN** the layout of `/privacy` or of the 404 page has `<LocaleHreflang url={Astro.url} />`
- **THEN** the page has no hreflang links

#### Scenario: No site
- **WHEN** a locale page has `<LocaleHreflang url={Astro.url} />` and the Astro `site` option is not set
- **THEN** the build stops with the error `@mannisto/astro-i18n LocaleHreflang needs the Astro site option`, and no page has a link to `localhost`
