## ADDED Requirements

### Requirement: Form of the links in dev

The hreflang links of a prerendered page SHALL have the form of its build output, the same as the `path` of `Locale.use()`. The result SHALL be the same in dev and in the build. The links of a page that renders on demand SHALL keep the form of the request.

#### Scenario: Static page in dev
- **WHEN** a static site with `trailingSlash: "ignore"` and `build.format: "directory"` runs `astro dev`, and `/fi/about` calls `Locale.hreflang(Astro.url)`
- **THEN** the links are `/about/` and `/fi/about/`, the same as in the build

#### Scenario: Index page with preserve
- **WHEN** a site with `build.format: "preserve"` has `src/pages/[locale]/team/index.astro`, and `/fi/team` calls `Locale.hreflang(Astro.url)` in dev
- **THEN** the links are `/team/` and `/fi/team/`

#### Scenario: Page on demand
- **WHEN** a page that renders on demand gets the request `/fi/about`
- **THEN** the links are `/about` and `/fi/about`
