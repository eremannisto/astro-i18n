# sitemap Specification

## Purpose

Give `@astrojs/sitemap` the `Sitemap.serialize` function from `@mannisto/astro-i18n/sitemap` that changes the URLs of the default locale to the URLs that the site serves.

## Requirements

### Requirement: Serialize function

`Sitemap.serialize(item)` SHALL change `item.url` and each `url` in `item.links` with the same rules as `Locale.url()`, and SHALL keep the other fields. A URL without a locale prefix SHALL stay unchanged. The query of a URL SHALL stay.

#### Scenario: Default locale without a prefix
- **WHEN** `prefixDefaultLocale` is false and the item URL is `https://example.com/en/about/`
- **THEN** the result URL is `https://example.com/about/`

#### Scenario: Prefix for each locale
- **WHEN** `prefixDefaultLocale` is true
- **THEN** the URLs stay unchanged

#### Scenario: Base
- **WHEN** the base is `/docs/` and the URL is `https://example.com/docs/en/about/`
- **THEN** the result URL is `https://example.com/docs/about/`

#### Scenario: Links
- **WHEN** the item has `links` with the URLs of each locale
- **THEN** the function changes each link URL and keeps its `lang`

### Requirement: Configuration from the integration

`Sitemap.serialize` SHALL use the configuration of the `i18n()` integration of the same Astro config. It SHALL throw when the integration did not run.

#### Scenario: No integration
- **WHEN** `Sitemap.serialize` runs before the integration sets up
- **THEN** it throws `@mannisto/astro-i18n Sitemap.serialize() needs the i18n() integration in the integrations of the Astro config.`

#### Scenario: Build
- **WHEN** a build with `prefixDefaultLocale: false` serializes its page URLs
- **THEN** the URLs are `/`, `/about/`, `/fi/` and `/fi/about/`
