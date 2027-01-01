## ADDED Requirements

### Requirement: Locale of a server island or an Action

For a request to an internal Astro route, `Locale.use(Astro)` SHALL read the locale prefix of the path in the `Referer` header when the URL and the origin path have no locale prefix. The internal routes SHALL be the server island prefix of the Astro option `serverIslands.routePrefix` and `/_actions/`, after the Astro base. A `Referer` from another origin, or a `Referer` that is not a URL, SHALL have no effect. Other routes SHALL not read the `Referer`.

#### Scenario: Server island
- **WHEN** the page `/fi/about` loads a `server:defer` island, and the island calls `Locale.use(Astro)`
- **THEN** the result has the code `fi`

#### Scenario: Action that a script calls
- **WHEN** a script on `/fi/` calls `actions.subscribe()`, and the handler calls `Locale.use(context)`
- **THEN** the result has the code `fi`

#### Scenario: Referer from another origin
- **WHEN** the island request has the `Referer` `https://example.org/fi/about` and the site is `https://example.com`
- **THEN** the result has the code of the default locale

#### Scenario: Page outside the internal routes
- **WHEN** the page `/privacy` gets a request with the `Referer` `https://example.com/fi/`
- **THEN** the result has the code of the default locale
