## ADDED Requirements

### Requirement: Links of a build URL with .html

`Locale.hreflang()` SHALL ignore the `.html` at the end of a build URL with `build.format: "file"`, so the links are the same as the paths of `Locale.url()`.

#### Scenario: build.format file
- **WHEN** the build renders `/fi/about.html` and calls `Locale.hreflang(Astro.url)`
- **THEN** the links are `https://example.com/en/about` and `https://example.com/fi/about`
