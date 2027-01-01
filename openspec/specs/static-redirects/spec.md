# static-redirects Specification

## Purpose

Send a visitor of a static site to a locale without a server. The capability covers the root detection page that the build writes, the inline redirect script, and the 404 page that gets the script.

## Requirements

### Requirement: Root detection page

A static build with `prefixDefaultLocale: true` and no own root page SHALL write `index.html` at the root of the output. The page SHALL have the `lang` of the default locale, a title with the locale names, the inline redirect script, and a `noscript` list with a link to the home page of each locale. With the Astro `site` option, the page SHALL also have the hreflang links of the home page.

#### Scenario: Page content
- **WHEN** a static build has the locales `en` and `fi` and `prefixDefaultLocale: true`
- **THEN** `index.html` has `<html lang="en">`, the title `English, Suomi`, and links to `/en/` and `/fi/` inside `noscript`

#### Scenario: Without the site option
- **WHEN** the Astro config has no `site`
- **THEN** the page has no hreflang links

#### Scenario: Escaped names
- **WHEN** a locale name contains `<` or `"`
- **THEN** the page escapes it

#### Scenario: Own root page or adapter
- **WHEN** the site has an own root page or an adapter
- **THEN** the build writes no detection page

### Requirement: Inline redirect script

The redirect script SHALL run only when the first path segment after the base is not a locale code. It SHALL select the locale with the methods of the detection option in order, and SHALL use the default locale without a match. It SHALL open the path with the locale prefix, the base, the trailingSlash rule of `Locale.url()`, the query and the hash, with `location.replace`. The script SHALL escape `<` in its JSON options.

#### Scenario: No cookie
- **WHEN** a visitor without a cookie opens `/`
- **THEN** the browser opens `/en/`

#### Scenario: Cookie
- **WHEN** the cookie `locale=fi` exists
- **THEN** the browser opens `/fi/`

#### Scenario: Query and hash
- **WHEN** a visitor opens `/?a=1#x`
- **THEN** the browser opens `/en/?a=1#x`

#### Scenario: Browser languages
- **WHEN** the detection is `["cookie", "header"]`, there is no cookie, and the browser language is Finnish
- **THEN** the browser opens `/fi/`

#### Scenario: Header detection before the cookie
- **WHEN** the detection is `["header", "cookie"]`
- **THEN** the script reads the browser languages before the cookie

#### Scenario: trailingSlash never
- **WHEN** `trailingSlash` is `never` and a visitor opens `/`
- **THEN** the browser opens `/en`

#### Scenario: Script text in a value
- **WHEN** an option value contains `</script>`
- **THEN** the script text contains `</script>` and the script element does not end early

### Requirement: Files in the redirect script

The redirect script SHALL get only the regular expressions of the file routes, not the other routes. It SHALL not redirect a path that a file route matches. It SHALL use the same file rule as the server.

#### Scenario: Page with a dot
- **WHEN** `trailingSlash` is `always` and a visitor opens `/blog/v4.0` on a static host
- **THEN** the browser opens `/en/blog/v4.0/`

#### Scenario: File
- **WHEN** the site has `src/pages/[locale]/ere.pdf.ts` and a visitor opens `/ere.pdf`
- **THEN** the browser opens `/en/ere.pdf`, without a slash at the end

### Requirement: Redirect script in the 404 page

A static build without an adapter and with `prefixDefaultLocale: true` SHALL add the inline redirect script to the end of the head of `404.html`. A static host shows this page for a path without a locale prefix. When the output has no `404.html` with a head element, the build SHALL warn.

#### Scenario: Path without a prefix on a static host
- **WHEN** a visitor opens `/about` and the host shows `404.html`
- **THEN** the browser opens `/en/about`, or the locale of the cookie

#### Scenario: Unknown path
- **WHEN** a visitor opens `/banana`
- **THEN** the browser opens `/en/banana`, where the 404 page shows and no second redirect occurs

#### Scenario: 404 page without a head
- **WHEN** the 404 page of the site has no head element
- **THEN** the build warns that a static host cannot redirect paths without a locale prefix

### Requirement: Injected 404 page

When a site without an adapter has `prefixDefaultLocale: true` and no `404` page in the pages folder, the integration SHALL inject a minimal 404 page at `/404`. The page SHALL have the `lang` of the locale and a head element.

#### Scenario: Site without a 404 page
- **WHEN** a static site with a prefix for each locale has no `src/pages/404.astro`
- **THEN** the build output has `404.html` with the redirect script

#### Scenario: Own 404 page
- **WHEN** the site has `src/pages/404.astro` or `src/pages/404.md`
- **THEN** the integration injects no 404 page
