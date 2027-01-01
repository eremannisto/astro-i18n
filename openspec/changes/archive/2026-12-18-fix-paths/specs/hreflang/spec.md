## ADDED Requirements

### Requirement: Links on the same site

Each `href` of `Locale.hreflang()` SHALL have the origin of `site`, also when the pathname of the page starts with two slashes.

#### Scenario: Pathname with two slashes
- **WHEN** the page URL is `https://example.com//evil.com/x` and the site is `https://example.com`
- **THEN** each link has the origin `https://example.com`
