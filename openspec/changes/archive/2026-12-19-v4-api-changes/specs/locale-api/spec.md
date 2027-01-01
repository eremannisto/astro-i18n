## MODIFIED Requirements

### Requirement: Locale of a request

`Locale.use(Astro)` SHALL return the locale of the request with the fields `code`, `name`, `endonym`, `phrase`, `direction`, `lang`, `path`, `t` and `format`. The `direction` SHALL default to `ltr`. The `lang` SHALL be the `lang` of the configuration, or the code. The members SHALL work after destructuring.

#### Scenario: Prefixed URL
- **WHEN** a page at `/fi/about` calls `Locale.use(Astro)`
- **THEN** the result has the code `fi` and the fields of the `fi` configuration

#### Scenario: Default values
- **WHEN** the locale configuration has no `direction` and no `lang`
- **THEN** `direction` is `ltr` and `lang` is the code

#### Scenario: Destructured members
- **WHEN** the page calls `const { t, format } = Locale.use(Astro)`
- **THEN** `t()` and `format.number()` work without `this`

## ADDED Requirements

### Requirement: Public path of a request

The `path` field SHALL be the public path of the page, for a canonical link. It SHALL be `Locale.url(code, pathname)` of the pathname that gave the locale: the URL, the path before a rewrite, or the page in the Referer header. Without a locale pathname, it SHALL be the pathname of the URL.

#### Scenario: Default locale without a prefix in a static build
- **WHEN** `prefixDefaultLocale` is false and the build renders `src/pages/[locale]/about.astro` for `en`
- **THEN** `path` is `/about/`, not `/en/about/`

#### Scenario: Server island
- **WHEN** a server island loads on the page `/fi/about`
- **THEN** `path` is `/fi/about`

#### Scenario: Page without a locale
- **WHEN** the 404 page renders for `/404` without a rewrite
- **THEN** `path` is `/404`
