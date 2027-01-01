## ADDED Requirements

### Requirement: Slash redirect of a page with a dot

With `trailingSlash: "always"`, the middleware SHALL send a request for a path without the end slash, whose last segment has a dot, to the path with the slash when a page has that path. A page in `[locale]` SHALL count only after a locale code. Without a default locale prefix, the default locale page SHALL also count. A GET request SHALL get a 301, and other methods a 308. A file route SHALL never get this redirect.

#### Scenario: Page with a dot on a server
- **WHEN** a server site with `trailingSlash: "always"` has `src/pages/[locale]/blog/v4.0.astro`, and a GET request asks for `/fi/blog/v4.0?page=2`
- **THEN** the response is a 301 to `/fi/blog/v4.0/?page=2`

#### Scenario: Other method
- **WHEN** a POST request asks for `/fi/blog/v4.0`
- **THEN** the response is a 308 to `/fi/blog/v4.0/`

#### Scenario: Default locale without a prefix
- **WHEN** `prefixDefaultLocale` is false and a GET request asks for `/blog/v4.0`
- **THEN** the response is a 301 to `/blog/v4.0/`

#### Scenario: File route
- **WHEN** the site has `src/pages/[locale]/ere.pdf.ts` and a request asks for `/fi/ere.pdf`
- **THEN** the endpoint answers, without a redirect

#### Scenario: Path without a locale prefix
- **WHEN** `prefixDefaultLocale` is true and a GET request asks for `/ere.pdf` or `/blog/v4.0`
- **THEN** the response is one 302 to `/en/ere.pdf` or `/en/blog/v4.0/`
