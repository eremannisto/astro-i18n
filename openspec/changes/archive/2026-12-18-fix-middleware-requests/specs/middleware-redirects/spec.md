## ADDED Requirements

### Requirement: File paths without a prefix

When `prefixDefaultLocale` is true, the middleware SHALL not redirect a locale route request without a locale prefix whose last path segment contains a dot. It SHALL show the 404 page with the status 404.

#### Scenario: Favicon
- **WHEN** a visitor opens `/favicon.ico` and the file is not in `public/`
- **THEN** the response is the 404 page with the status 404 and no `Location` header

#### Scenario: File with a locale prefix
- **WHEN** a visitor opens `/fi/feed.xml`
- **THEN** the middleware calls `next()`

## MODIFIED Requirements

### Requirement: Redirect to a locale with a prefix

When `prefixDefaultLocale` is true, the middleware SHALL answer a locale route request whose first path segment is not a locale code with a redirect. The status SHALL be 302 for GET and HEAD requests, and 307 for other methods. The target SHALL be the same path with the prefix of the detected locale, the Astro base, the trailingSlash rule and the original query.

#### Scenario: No cookie
- **WHEN** a visitor without a locale cookie opens `/about`
- **THEN** the response is a 302 to `/en/about`

#### Scenario: Cookie
- **WHEN** a visitor with the cookie `locale=fi` opens `/about`
- **THEN** the response is a 302 to `/fi/about`

#### Scenario: Unknown cookie value
- **WHEN** the cookie has the value `de` and `de` is not a locale
- **THEN** the response is a 302 to the default locale

#### Scenario: Query
- **WHEN** a visitor opens `/about?id=12`
- **THEN** the response is a 302 to `/en/about?id=12`

#### Scenario: Base
- **WHEN** the Astro base is `/docs` and a visitor opens `/docs/about`
- **THEN** the response is a 302 to `/docs/en/about`

#### Scenario: trailingSlash never
- **WHEN** `trailingSlash` is `never` and a visitor opens `/about/`
- **THEN** the response is a 302 to `/en/about`

#### Scenario: Unknown path
- **WHEN** a visitor opens `/banana`
- **THEN** the response is a 302 to `/en/banana`, which then gives the 404 page

#### Scenario: POST request
- **WHEN** a form sends a POST request to `/about`
- **THEN** the response is a 307 to `/en/about`, and the browser keeps the method and the body
