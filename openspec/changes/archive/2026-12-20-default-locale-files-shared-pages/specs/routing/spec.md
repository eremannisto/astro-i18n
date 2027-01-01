## ADDED Requirements

### Requirement: Files of the default locale

When `prefixDefaultLocale` is false, a path without a prefix SHALL be a file when the same path with the default locale prefix matches a file route. `Locale.url()` of the server entry and of the client entry SHALL then give no slash at the end in all locales.

#### Scenario: Endpoint in the locale folder with always
- **WHEN** `trailingSlash` is `always`, the site has `src/pages/[locale]/rss.xml.ts`, and the code calls `Locale.url("en", "/rss.xml")` and `Locale.url("fi", "/rss.xml")`
- **THEN** the results are `/rss.xml` and `/fi/rss.xml`
