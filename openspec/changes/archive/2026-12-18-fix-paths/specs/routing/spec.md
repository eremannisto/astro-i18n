## ADDED Requirements

### Requirement: Locale URLs on the same site

`Locale.url(locale, path)` SHALL return a path on the same site for each input. Before all other steps, it SHALL change each backslash to a slash, and each run of slashes in the pathname to one slash.

#### Scenario: Two slashes at the start
- **WHEN** the code calls `Locale.url("en", "//evil.com/x")` with `prefixDefaultLocale: false`
- **THEN** the result is `/evil.com/x`

#### Scenario: Backslash
- **WHEN** the code calls `Locale.url("en", "/\evil.com/x")` with `prefixDefaultLocale: false`
- **THEN** the result is `/evil.com/x`

#### Scenario: Absolute URL
- **WHEN** the code calls `Locale.url("fi", "https://evil.com/x")`
- **THEN** the result is `/fi/https:/evil.com/x`, a path on the same site

### Requirement: Query and hash of locale URLs

`Locale.url(locale, path)` SHALL change only the pathname of `path`. The query and the hash SHALL stay unchanged after the pathname, and the trailingSlash rule SHALL apply to the pathname only.

#### Scenario: Query with always
- **WHEN** `trailingSlash` is `always` and the code calls `Locale.url("fi", "/about?x=1")`
- **THEN** the result is `/fi/about/?x=1`

#### Scenario: Hash on a locale home page
- **WHEN** the code calls `Locale.url("en", "/fi#top")` with `prefixDefaultLocale: false`
- **THEN** the result is `/#top`

#### Scenario: Query on a locale home page
- **WHEN** the code calls `Locale.url("fi", "/fi?x=1")`
- **THEN** the result is `/fi/?x=1`
