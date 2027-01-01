## MODIFIED Requirements

### Requirement: Public path with trailingSlash ignore

With `trailingSlash: "ignore"`, a prerendered page SHALL get the form of its build output: a slash for a folder with an `index.html` file, and no slash for an `.html` file. With `build.format: "preserve"`, only an index page SHALL get the slash. A page that renders on demand SHALL keep the form of the request. The `.html` of a build URL SHALL have no effect on the locale and on `path`.

#### Scenario: build.format file
- **WHEN** the site has `build.format: "file"` and the build renders `/fi/about.html` and `/fi.html`
- **THEN** `path` is `/fi/about` and `/fi`, the locale is `fi`, and dev gives the same paths

#### Scenario: build.format preserve
- **WHEN** the site has `build.format: "preserve"`, `src/pages/[locale]/about.astro` and `src/pages/[locale]/team/index.astro`
- **THEN** `path` is `/fi/about` for `fi/about.html` and `/fi/team/` for `fi/team/index.html`, and dev gives the same paths

#### Scenario: Page on demand
- **WHEN** a server page renders for the request `/about/`
- **THEN** `path` is `/about/`
