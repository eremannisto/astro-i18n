# locale-api Specification

## Purpose

Give Astro pages one `Locale` namespace object from `@mannisto/astro-i18n/runtime`. It gives the locales of the configuration, the locale of a URL, and the locale of a request with its translations and formatters.

## Requirements

### Requirement: Locale lists

`Locale.supported` SHALL return all locale codes, `Locale.all` SHALL return all locale configurations, and `Locale.defaultLocale` SHALL return the default locale code. The lists SHALL keep the order of the configuration.

#### Scenario: Codes and configurations
- **WHEN** the configuration has the locales `en` and `fi` and no `defaultLocale`
- **THEN** `Locale.supported` is `["en", "fi"]`, `Locale.all` has the two configurations in that order, and `Locale.defaultLocale` is `en`

### Requirement: One locale configuration

`Locale.get(code)` SHALL return the configuration of one locale. It SHALL throw for an unknown code.

#### Scenario: Known code
- **WHEN** the code calls `Locale.get("fi")`
- **THEN** the result is the configuration of `fi`

#### Scenario: Unknown code
- **WHEN** the code calls `Locale.get("de")` and `de` is not a locale
- **THEN** the function throws `@mannisto/astro-i18n Locale "de" not found.`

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

### Requirement: Locale of a server island or an Action

For a request to an internal Astro route, `Locale.use(Astro)` SHALL read the locale prefix of the path in the `Referer` header when the URL and the origin path have no locale prefix. The internal routes SHALL be the server island prefix of the Astro option `serverIslands.routePrefix` and `/_actions/`, after the Astro base. A `Referer` from another origin, or a `Referer` that is not a URL, SHALL have no effect. Other routes SHALL not read the `Referer`.

#### Scenario: Server island
- **WHEN** the page `/fi/about` loads a `server:defer` island, and the island calls `Locale.use(Astro)`
- **THEN** the result has the code `fi`

#### Scenario: Action that a script calls
- **WHEN** a script on `/fi/` calls `actions.subscribe()`, and the handler calls `Locale.use(context)`
- **THEN** the result has the code `fi`

#### Scenario: Referer from another origin
- **WHEN** the island request has the `Referer` `https://example.org/fi/about` and the site is `https://example.com`
- **THEN** the result has the code of the default locale

#### Scenario: Page outside the internal routes
- **WHEN** the page `/privacy` gets a request with the `Referer` `https://example.com/fi/`
- **THEN** the result has the code of the default locale

### Requirement: Known locale code

`Locale.has(code)` SHALL return true when `code` is a locale code of the configuration, and false for all other strings. It SHALL be a type guard: after a true result, TypeScript SHALL treat `code` as a `LocaleCode`.

#### Scenario: Known code
- **WHEN** the locales are `en` and `fi` and the code calls `Locale.has("fi")`
- **THEN** the result is true

#### Scenario: Unknown code
- **WHEN** the code calls `Locale.has("de")` or `Locale.has("")`
- **THEN** the result is false

#### Scenario: Type guard
- **WHEN** the code has `const value: string` and calls `if (Locale.has(value))`
- **THEN** inside the block, `value` has the type `LocaleCode`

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
