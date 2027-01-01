## ADDED Requirements

### Requirement: Locale prefix of a request

`Locale.use(Astro)` SHALL read the locale prefix of `Astro.url`. When `Astro.url` has no locale prefix, it SHALL read the locale prefix of `Astro.originPathname`, the path before a rewrite. Without a prefix in both, it SHALL use the default locale.

#### Scenario: 404 page after a rewrite
- **WHEN** a visitor opens `/fi/old-page` and the 404 page calls `Locale.use(Astro)` with `Astro.url` at `/404`
- **THEN** the result has the code `fi`

#### Scenario: URL prefix wins
- **WHEN** `Astro.url` is `/en/about` and `Astro.originPathname` is `/fi/promo`
- **THEN** the result has the code `en`

#### Scenario: No prefix
- **WHEN** `Astro.url` is `/404` and `Astro.originPathname` is `/old-page`
- **THEN** the result has the code of the default locale

## MODIFIED Requirements

### Requirement: Locale of a request

`Locale.use(Astro)` SHALL return the locale of the request with the fields `code`, `name`, `endonym`, `phrase`, `direction`, `lang`, `t` and `format`. The `direction` SHALL default to `ltr`. The `lang` SHALL be the `lang` of the configuration, or the code. The members SHALL work after destructuring.

#### Scenario: Prefixed URL
- **WHEN** a page at `/fi/about` calls `Locale.use(Astro)`
- **THEN** the result has the code `fi` and the fields of the `fi` configuration

#### Scenario: Default values
- **WHEN** the locale configuration has no `direction` and no `lang`
- **THEN** `direction` is `ltr` and `lang` is the code

#### Scenario: Destructured members
- **WHEN** the page calls `const { t, format } = Locale.use(Astro)`
- **THEN** `t()` and `format.number()` work without `this`
