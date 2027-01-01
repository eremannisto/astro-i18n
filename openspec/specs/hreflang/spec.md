# hreflang Specification

## Purpose

Give search engines the locale versions of a page: absolute alternate links for each locale and an `x-default` link, from `Locale.hreflang()` and the `LocaleHreflang` component.

## Requirements

### Requirement: Alternate links

`Locale.hreflang(url, site?, locales?)` SHALL return one link for each locale in `locales`, in the order of the configuration. The `href` SHALL be the absolute URL of `Locale.url(code, url.pathname)` on `site`, and the `hreflang` SHALL be the `lang` of the locale, or the code. The default `locales` SHALL be all locales. The `site` SHALL be a string, a URL or undefined.

#### Scenario: All locales with a prefix
- **WHEN** a page at `/fi/` calls `Locale.hreflang(Astro.url, "https://example.com")` with `prefixDefaultLocale: true`
- **THEN** the links are `en` to `https://example.com/en/`, `fi` to `https://example.com/fi/` and `x-default` to `https://example.com/en/`

#### Scenario: Default locale without a prefix
- **WHEN** `prefixDefaultLocale` is false
- **THEN** the links are `en` to `/`, `fi` to `/fi/` and `x-default` to `/`, as absolute URLs

#### Scenario: lang
- **WHEN** the locale `en` has `lang: "en-GB"`
- **THEN** its link has `hreflang="en-GB"`

#### Scenario: Base and trailing slash
- **WHEN** the base is `/docs` and `trailingSlash` is `always`
- **THEN** each `href` has the base and ends with a slash

### Requirement: x-default link

The links SHALL have an `x-default` link to the default locale version of the page when `locales` contains the default locale, and SHALL have no `x-default` link when it does not. When the integration owns the root page and the detection contains `header`, the `x-default` link of the home page SHALL go to the root `/` with the base.

#### Scenario: Page without the default locale
- **WHEN** the code calls `Locale.hreflang(url, site, ["fi"])`
- **THEN** the result has only the `fi` link

#### Scenario: Header detection home page
- **WHEN** a static site has `prefixDefaultLocale: true`, no own root page and `detection: ["cookie", "header"]`
- **THEN** the `x-default` link of the home page goes to `https://example.com/`

### Requirement: Unknown locales

`Locale.hreflang()` SHALL throw for a code in `locales` that is not a locale.

#### Scenario: Unknown code
- **WHEN** the code calls `Locale.hreflang(url, site, ["de"])`
- **THEN** the function throws `@mannisto/astro-i18n Locale.hreflang() got an unknown locale "de".`

### Requirement: LocaleHreflang component

`LocaleHreflang` SHALL render one `<link rel="alternate">` element for each link of `Locale.hreflang()`. Its props `url`, `site` and `locales` SHALL be optional, and the defaults SHALL be `Astro.url`, `Astro.site` and all locales. The component SHALL render nothing when `Astro.routePattern` does not start with `/[locale]`.

#### Scenario: Layout
- **WHEN** a layout has `<LocaleHreflang />` and the Astro `site` option is set
- **THEN** the page head has the alternate links of the page

#### Scenario: Site option
- **WHEN** the Astro `site` option is `https://example.com` and a layout has `<LocaleHreflang url={Astro.url} />`
- **THEN** each link starts with `https://example.com/`

#### Scenario: Page outside the locale folder
- **WHEN** the layout of `/privacy` or of the 404 page has `<LocaleHreflang />`
- **THEN** the page has no hreflang links

#### Scenario: No site
- **WHEN** a locale page has `<LocaleHreflang url={Astro.url} />` and the Astro `site` option is not set
- **THEN** the build stops with the error `@mannisto/astro-i18n Locale.hreflang() needs the Astro site option`, and no page has a link to `localhost`

### Requirement: Links on the same site

Each `href` of `Locale.hreflang()` SHALL have the origin of `site`, also when the pathname of the page starts with two slashes.

#### Scenario: Pathname with two slashes
- **WHEN** the page URL is `https://example.com//evil.com/x` and the site is `https://example.com`
- **THEN** each link has the origin `https://example.com`

### Requirement: Pages without locale versions

`Locale.hreflang(url, site, locales)` SHALL return an empty list when the pathname after the Astro base is `/404`, `/404/` or `/404.html`. It SHALL also return an empty list for a page outside the `[locale]` folder: when `prefixDefaultLocale` is true, for each URL without a locale prefix, and when it is false, for a URL without a prefix that a page route outside `[locale]` matches. The integration SHALL get these routes from `astro:routes:resolved`.

#### Scenario: 404 page
- **WHEN** the 404 page calls `Locale.hreflang(Astro.url, site)` with `Astro.url` at `/404`
- **THEN** the result is an empty list

#### Scenario: Page outside the locale folder with a prefix for each locale
- **WHEN** `prefixDefaultLocale` is true and the URL is `https://example.com/privacy`
- **THEN** the result is an empty list

#### Scenario: URL without a prefix when the default locale has no prefix
- **WHEN** `prefixDefaultLocale` is false and the URL is `https://example.com/about`
- **THEN** the result has the links of the default locale page `/about`

#### Scenario: Page outside the locale folder without a default locale prefix
- **WHEN** `prefixDefaultLocale` is false, the site has `src/pages/privacy.astro`, and the page calls `Locale.hreflang(Astro.url)`
- **THEN** the result is an empty list, in dev and in the build

### Requirement: Site of the hreflang links

Without a `site` argument, `Locale.hreflang()` SHALL use the Astro `site` option, so `Locale.hreflang(Astro.url, Astro.site)` works when `Astro.site` is undefined in its type. When a page needs links and there is no site, the function SHALL throw an error that tells the user to set the Astro `site` option. A page without links SHALL not throw.

#### Scenario: Undefined site
- **WHEN** the Astro `site` option is `https://example.com` and a page calls `Locale.hreflang(Astro.url, undefined)`
- **THEN** the links start with `https://example.com/`

#### Scenario: No site
- **WHEN** the Astro `site` option is not set and a locale page calls `Locale.hreflang(Astro.url)`
- **THEN** the function throws `@mannisto/astro-i18n Locale.hreflang() needs the Astro site option, because hreflang links must be absolute URLs.`

#### Scenario: Page without links
- **WHEN** the Astro `site` option is not set and the 404 page calls `Locale.hreflang(Astro.url)`
- **THEN** the result is an empty list

### Requirement: Links of a build URL with .html

`Locale.hreflang()` SHALL ignore the `.html` at the end of a build URL with `build.format: "file"`, so the links are the same as the paths of `Locale.url()`.

#### Scenario: build.format file
- **WHEN** the build renders `/fi/about.html` and calls `Locale.hreflang(Astro.url)`
- **THEN** the links are `https://example.com/en/about` and `https://example.com/fi/about`

### Requirement: Form of the links in dev

The hreflang links of a prerendered page SHALL have the form of its build output, the same as the `path` of `Locale.use()`. The result SHALL be the same in dev and in the build. The links of a page that renders on demand SHALL keep the form of the request.

#### Scenario: Static page in dev
- **WHEN** a static site with `trailingSlash: "ignore"` and `build.format: "directory"` runs `astro dev`, and `/fi/about` calls `Locale.hreflang(Astro.url)`
- **THEN** the links are `/about/` and `/fi/about/`, the same as in the build

#### Scenario: Index page with preserve
- **WHEN** a site with `build.format: "preserve"` has `src/pages/[locale]/team/index.astro`, and `/fi/team` calls `Locale.hreflang(Astro.url)` in dev
- **THEN** the links are `/team/` and `/fi/team/`

#### Scenario: Page on demand
- **WHEN** a page that renders on demand gets the request `/fi/about`
- **THEN** the links are `/about` and `/fi/about`
