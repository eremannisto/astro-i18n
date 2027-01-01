## ADDED Requirements

### Requirement: Redirect script in the 404 page

A static build without an adapter and with `prefixDefaultLocale: true` SHALL add the inline redirect script to the end of the head of `404.html`. A static host shows this page for a path without a locale prefix. When the output has no `404.html` with a head element, the build SHALL warn.

#### Scenario: Path without a prefix on a static host
- **WHEN** a visitor opens `/about` and the host shows `404.html`
- **THEN** the browser opens `/en/about`, or the locale of the cookie

#### Scenario: Unknown path
- **WHEN** a visitor opens `/banana`
- **THEN** the browser opens `/en/banana`, where the 404 page shows and no second redirect occurs

#### Scenario: 404 page without a head
- **WHEN** the 404 page of the site has no head element
- **THEN** the build warns that a static host cannot redirect paths without a locale prefix

### Requirement: Injected 404 page

When a site without an adapter has `prefixDefaultLocale: true` and no `404` page in the pages folder, the integration SHALL inject a minimal 404 page at `/404`. The page SHALL have the `lang` of the locale and a head element.

#### Scenario: Site without a 404 page
- **WHEN** a static site with a prefix for each locale has no `src/pages/404.astro`
- **THEN** the build output has `404.html` with the redirect script

#### Scenario: Own 404 page
- **WHEN** the site has `src/pages/404.astro` or `src/pages/404.md`
- **THEN** the integration injects no 404 page

## REMOVED Requirements

### Requirement: LocaleRedirect component

**Reason**: The build adds the redirect script to the 404 page, and injects a 404 page when the site has none. In dev, the server redirects.
**Migration**: Remove `<LocaleRedirect>` and its import from the 404 page.
