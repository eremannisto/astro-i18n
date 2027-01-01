## ADDED Requirements

### Requirement: Files in the redirect script

The redirect script SHALL get only the regular expressions of the file routes, not the other routes. It SHALL not redirect a path that a file route matches. It SHALL use the same file rule as the server.

#### Scenario: Page with a dot
- **WHEN** `trailingSlash` is `always` and a visitor opens `/blog/v4.0` on a static host
- **THEN** the browser opens `/en/blog/v4.0/`

#### Scenario: File
- **WHEN** the site has `src/pages/[locale]/ere.pdf.ts` and a visitor opens `/ere.pdf`
- **THEN** the browser opens `/en/ere.pdf`, without a slash at the end

## MODIFIED Requirements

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
