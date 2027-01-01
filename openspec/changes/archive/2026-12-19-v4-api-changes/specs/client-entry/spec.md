## MODIFIED Requirements

### Requirement: Language switcher

`Locale.switch()` from the client entry SHALL store the locale in the cookie with the name and the `maxAge` of the `cookie` option when the cookie has an effect, and SHALL open the page in that locale with the Astro base.

#### Scenario: Switcher with a base
- **WHEN** the base is `/docs` and a visitor at `/docs/en/` switches to `fi`
- **THEN** the browser opens `/docs/fi/`
