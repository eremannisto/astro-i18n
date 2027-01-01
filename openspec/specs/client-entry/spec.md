# client-entry Specification

## Purpose

Give browser scripts a small `Locale` from `@mannisto/astro-i18n/client`, without translations, hreflang or `use()`, for language switchers and locale URLs.

## Requirements

### Requirement: Browser members

The client `Locale` SHALL have only the members `supported`, `defaultLocale`, `all`, `has`, `get`, `fromURL`, `url` and `switch`. Each member SHALL give the same result as the member of the runtime `Locale` with the same name.

#### Scenario: Members
- **WHEN** a test lists the keys of the client `Locale`
- **THEN** the keys are `all`, `defaultLocale`, `fromURL`, `get`, `has`, `supported`, `switch` and `url`

#### Scenario: Same results
- **WHEN** the code calls `Locale.url("en", "/fi/about")` from the client entry and from the runtime entry
- **THEN** both results are the same

### Requirement: Small bundle

A switcher script that imports the client entry SHALL not contain translation text, the error texts of `t()`, or the hreflang code.

#### Scenario: Switcher size
- **WHEN** the static build bundles a switcher script with `Locale.switch()`
- **THEN** the script does not contain `x-default`, the Finnish translations or the text `translations are not configured`

### Requirement: Runtime entry in the browser

A browser script that imports `@mannisto/astro-i18n/runtime` SHALL get the full `Locale`, but SHALL get no translation text.

#### Scenario: Runtime in a script
- **WHEN** a page script imports the runtime entry
- **THEN** the bundle contains `x-default` and does not contain the Finnish translations

### Requirement: Language switcher

`Locale.switch()` from the client entry SHALL store the locale in the cookie with the name and the `maxAge` of the `cookie` option when the cookie has an effect, and SHALL open the page in that locale with the Astro base.

#### Scenario: Switcher with a base
- **WHEN** the base is `/docs` and a visitor at `/docs/en/` switches to `fi`
- **THEN** the browser opens `/docs/fi/`
