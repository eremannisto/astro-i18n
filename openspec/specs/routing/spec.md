# routing Specification

## Purpose

Give each page in the `src/pages/[locale]` folder one URL for each locale, and make the locale URLs of a page. The capability covers the URL shapes, the Astro base, the Astro trailingSlash option and the build output of the default locale.

## Requirements

### Requirement: One URL for each locale from the locale folder

The integration SHALL treat each route whose pattern starts with `/[locale]` as a locale page. A route outside that folder SHALL keep its own URL and SHALL get no locale handling.

#### Scenario: Page in the locale folder
- **WHEN** the site has `src/pages/[locale]/about.astro` and the locales `en` and `fi`, with `prefixDefaultLocale: true`
- **THEN** the page renders at `/en/about` and at `/fi/about`

#### Scenario: Page outside the locale folder
- **WHEN** the site has `src/pages/privacy.astro`
- **THEN** `/privacy` renders the page with the status 200 in all rendering modes

### Requirement: Default locale without a prefix

When `prefixDefaultLocale` is false (the default), the default locale SHALL have no URL prefix, and the other locales SHALL have their code as the prefix. A path with the default locale code as the prefix SHALL give the 404 page.

#### Scenario: Default locale page
- **WHEN** a visitor opens `/about` on a site with the default locale `en` and `prefixDefaultLocale: false`
- **THEN** the site shows the `en` page of `[locale]/about` with the status 200

#### Scenario: Other locale page
- **WHEN** a visitor opens `/fi/about`
- **THEN** the site shows the `fi` page with the status 200

#### Scenario: Default locale code as a prefix
- **WHEN** a visitor opens `/en/` or `/en/about`
- **THEN** the site shows the 404 page with the status 404 and no redirect

#### Scenario: Unknown locale prefix
- **WHEN** a visitor opens `/de/about` and `de` is not a locale
- **THEN** the site shows the 404 page with the status 404

### Requirement: Default locale with a prefix

When `prefixDefaultLocale` is true, each locale SHALL have its code as the prefix, and a locale path with a known code SHALL render without a redirect.

#### Scenario: Prefixed paths
- **WHEN** a visitor opens `/en/about` or `/fi/about`
- **THEN** the page renders with the status 200 and no `Location` header

#### Scenario: Missing page in a known locale
- **WHEN** a visitor opens `/fi/banana` and no page matches
- **THEN** the site shows the 404 page with the status 404

### Requirement: Build output of the default locale without a prefix

When `prefixDefaultLocale` is false, the build SHALL move the prerendered files of the default locale from the `<code>/` folder to the root of the output. For a site that renders on demand, the move SHALL happen in the client output folder. The build SHALL stop with an error when a target file already exists.

#### Scenario: Move of the default locale pages
- **WHEN** a static build writes `en/about/index.html`
- **THEN** the output has `about/index.html` and has no `en` folder

#### Scenario: Home page with build.format file
- **WHEN** Astro writes the home page of the default locale as `en.html`
- **THEN** the build moves it to `index.html`

#### Scenario: Two pages with the same URL
- **WHEN** the site has `src/pages/about.astro` and `src/pages/[locale]/about.astro` with `prefixDefaultLocale: false`
- **THEN** the build stops with the error "Cannot move en/about/index.html to about/index.html: the file already exists. Two pages have the same URL."

### Requirement: Own root page

A root page of the user (`index.astro`, `index.md`, `index.mdx`, `index.html`, `index.ts` or `index.js` in the pages folder of the Astro `srcDir`) SHALL replace the locale detection at `/` when `prefixDefaultLocale` is true. When `prefixDefaultLocale` is false, the integration SHALL throw an error for a root page.

#### Scenario: Root page with a prefix for each locale
- **WHEN** the site has `src/pages/index.astro` and `prefixDefaultLocale: true`
- **THEN** the integration logs "src/pages/index.astro replaces the locale detection at /." and does not add the root detection

#### Scenario: Root page without a prefix for the default locale
- **WHEN** the site has `src/pages/index.astro` and `prefixDefaultLocale: false`
- **THEN** the integration throws "src/pages/index.astro has the same URL as the default locale home page. Remove it, or set prefixDefaultLocale to true."

#### Scenario: Other srcDir
- **WHEN** the Astro `srcDir` is `app` and the site has `app/pages/index.astro`
- **THEN** the integration uses `app/pages/index.astro` as the root page and ignores `src/pages/index.astro`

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

### Requirement: Files of the default locale

When `prefixDefaultLocale` is false, a path without a prefix SHALL be a file when the same path with the default locale prefix matches a file route. `Locale.url()` of the server entry and of the client entry SHALL then give no slash at the end in all locales.

#### Scenario: Endpoint in the locale folder with always
- **WHEN** `trailingSlash` is `always`, the site has `src/pages/[locale]/rss.xml.ts`, and the code calls `Locale.url("en", "/rss.xml")` and `Locale.url("fi", "/rss.xml")`
- **THEN** the results are `/rss.xml` and `/fi/rss.xml`
