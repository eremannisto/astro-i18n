## MODIFIED Requirements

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

## ADDED Requirements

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
