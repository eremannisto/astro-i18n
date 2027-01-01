## ADDED Requirements

### Requirement: File routes

The integration SHALL read the routes of the site in the `astro:routes:resolved` hook. A file route SHALL be an endpoint whose pattern ends in a file extension, for example `/rss.xml` or `/[locale]/ere.pdf`. A page with a dot, for example `/blog/v4.0`, SHALL not be a file route. A path SHALL be a file when the regular expression of a file route matches it without the slashes at the end. In dev, when the file routes change, the integration SHALL load the virtual module again.

#### Scenario: Page with a dot
- **WHEN** the site has `src/pages/[locale]/blog/v4.0.astro`
- **THEN** `/fi/blog/v4.0` is not a file

#### Scenario: Endpoint with a file extension
- **WHEN** the site has `src/pages/[locale]/ere.pdf.ts`
- **THEN** `/fi/ere.pdf` and `/fi/ere.pdf/` are files

#### Scenario: Endpoint added in dev
- **WHEN** the dev server runs and the user adds `src/pages/[locale]/data.json.ts`
- **THEN** `Locale.url("fi", "/data.json")` changes from `/fi/data.json/` to `/fi/data.json` with `trailingSlash: "always"`

## MODIFIED Requirements

### Requirement: Trailing slash

The locale paths SHALL follow the Astro `trailingSlash` option. With `always`, a path SHALL end with a slash. With `never`, a path SHALL have no slash at the end, and all slashes at the end SHALL go. With `ignore`, the path SHALL stay unchanged. The root path SHALL stay unchanged. A file path SHALL have no slash at the end with each option, the same as in the Astro router.

#### Scenario: always
- **WHEN** `trailingSlash` is `always` and the code calls `Locale.url("fi", "/about")`
- **THEN** the result is `/fi/about/`

#### Scenario: never
- **WHEN** `trailingSlash` is `never` and the code calls `Locale.url("fi", "/about///")`
- **THEN** the result is `/fi/about`

#### Scenario: File path
- **WHEN** `trailingSlash` is `always`, the site has the endpoint `src/pages/[locale]/ere.pdf.ts` and the path is `/ere.pdf`
- **THEN** `Locale.url("fi", "/ere.pdf")` is `/fi/ere.pdf`

#### Scenario: Page with a dot
- **WHEN** `trailingSlash` is `always` and the code calls `Locale.url("fi", "/blog/v4.0")`
- **THEN** the result is `/fi/blog/v4.0/`
