## MODIFIED Requirements

### Requirement: Locale URLs

`Locale.url(code, path)` SHALL return the path of a page in a locale, with the Astro base. It SHALL throw for an unknown code. It SHALL replace a base and a locale prefix that the path already has. The default `path` SHALL be `/`. The default locale SHALL get no prefix when `prefixDefaultLocale` is false. The home page of a prefixed locale SHALL end with a slash before the trailingSlash rule applies.

#### Scenario: Path of another locale
- **WHEN** the code calls `Locale.url("en", "/fi/about")` with `prefixDefaultLocale: true`
- **THEN** the result is `/en/about`

#### Scenario: Default locale without a prefix
- **WHEN** the code calls `Locale.url("en", "/fi/about")` with `prefixDefaultLocale: false`
- **THEN** the result is `/about`

#### Scenario: Base
- **WHEN** the Astro base is `/docs` and the code calls `Locale.url("fi", "/about")`
- **THEN** the result is `/docs/fi/about`

#### Scenario: Home page of a locale
- **WHEN** the code calls `Locale.url("fi")`
- **THEN** the result is `/fi/`

#### Scenario: Unknown code
- **WHEN** the code calls `Locale.url("de", "/about")` and `de` is not a locale
- **THEN** the function throws `@mannisto/astro-i18n Locale "de" not found.`
