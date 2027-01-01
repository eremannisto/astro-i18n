## MODIFIED Requirements

### Requirement: Locale of a URL

`Locale.fromURL(url)` SHALL return the locale code of the first path segment after the Astro base. The `.html` at the end of a build URL SHALL have no effect. A URL without a known locale prefix SHALL give the default locale.

#### Scenario: Prefixed URL
- **WHEN** the code calls `Locale.fromURL(new URL("https://example.com/fi/about"))`
- **THEN** the result is `fi`

#### Scenario: URL without a prefix
- **WHEN** the URL is `https://example.com/about`
- **THEN** the result is the default locale code

#### Scenario: URL with the base
- **WHEN** the Astro base is `/docs` and the URL is `https://example.com/docs/fi/about`
- **THEN** the result is `fi`

#### Scenario: Build URL with build.format file
- **WHEN** the URL is `https://example.com/fi.html`
- **THEN** the result is `fi`

### Requirement: Public path of a request

The `path` field SHALL be the public path of the page, for a canonical link, from the pathname that gave the locale: the URL, the path before a rewrite, or the page in the Referer header. It SHALL be the same in dev and in the build. `"always"` SHALL add the slash at the end, and `"never"` SHALL remove it. The root and the files SHALL stay unchanged.

#### Scenario: Default locale without a prefix in a static build
- **WHEN** `prefixDefaultLocale` is false and the build renders `src/pages/[locale]/about.astro` for `en`
- **THEN** `path` is `/about/`, not `/en/about/`

#### Scenario: Server island
- **WHEN** a server island loads on the page `/fi/about`
- **THEN** `path` is `/fi/about`

#### Scenario: Page without a locale
- **WHEN** the 404 page renders on demand for `/404` without a rewrite
- **THEN** `path` is `/404`

#### Scenario: Same value in dev
- **WHEN** a visitor opens `/about` in `astro dev` on a static site with `prefixDefaultLocale: false`
- **THEN** `path` is `/about/`

#### Scenario: trailingSlash never
- **WHEN** `trailingSlash` is `never` and a page renders `/fi/about`
- **THEN** `path` is `/fi/about` in dev and in the build

## ADDED Requirements

### Requirement: Public path with trailingSlash ignore

With `trailingSlash: "ignore"`, a prerendered page SHALL get the form of its build output: no slash with `build.format: "file"`, and a slash with the other formats. A page that renders on demand SHALL keep the form of the request. The `.html` of a build URL SHALL have no effect on the locale and on `path`.

#### Scenario: build.format file
- **WHEN** the site has `build.format: "file"` and the build renders `/fi/about.html` and `/fi.html`
- **THEN** `path` is `/fi/about` and `/fi`, the locale is `fi`, and dev gives the same paths

#### Scenario: Page on demand
- **WHEN** a server page renders for the request `/about/`
- **THEN** `path` is `/about/`
