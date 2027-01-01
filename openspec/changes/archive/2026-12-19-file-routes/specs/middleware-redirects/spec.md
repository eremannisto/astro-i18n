## MODIFIED Requirements

### Requirement: File paths without a prefix

When `prefixDefaultLocale` is true, the middleware SHALL not redirect a locale route request without a locale prefix when a file route matches its path. It SHALL show the 404 page with the status 404. A path with a dot that no file route matches SHALL get a redirect, and the target SHALL follow the rules of `Locale.url()`.

#### Scenario: Favicon
- **WHEN** a visitor opens `/favicon.ico`, the file is not in `public/` and no file route matches it
- **THEN** the response is a 302 to `/en/favicon.ico`, which then gives the 404 page

#### Scenario: File with a locale prefix
- **WHEN** a visitor opens `/fi/feed.xml`
- **THEN** the middleware calls `next()`

#### Scenario: File route with a slash
- **WHEN** the site has the endpoint `src/pages/rss.xml.ts` and a visitor opens `/rss.xml/`
- **THEN** the response is the 404 page with the status 404 and no `Location` header

#### Scenario: Page with a dot
- **WHEN** the site has `src/pages/[locale]/blog/v4.0.astro` and a visitor opens `/blog/v4.0`
- **THEN** the response is a 302 to `/en/blog/v4.0`

#### Scenario: Locale file without a prefix
- **WHEN** the site has `src/pages/[locale]/ere.pdf.ts` and a visitor opens `/ere.pdf/`
- **THEN** the response is a 302 to `/en/ere.pdf`, without a slash at the end
