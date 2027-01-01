## ADDED Requirements

### Requirement: Cookie option

The `cookie` option SHALL set the `name` and the `maxAge` of the cookie. The default name SHALL be `locale`, and the default `maxAge` SHALL be one year in seconds. The server detection, the browser scripts and `Locale.switch` SHALL use the same name and lifetime. The cookie SHALL have `path=/` and `SameSite=Lax`, and SHALL have `Secure` on HTTPS.

#### Scenario: Name and lifetime
- **WHEN** the config has `cookie: { name: "language", maxAge: 86400 }`
- **THEN** the detection reads `language` and does not read `locale`, and the root route sets `language=<code>` with `Max-Age=86400`

#### Scenario: HTTPS
- **WHEN** the page or the root route runs on HTTPS
- **THEN** the cookie has the `Secure` flag

### Requirement: Cookie script

When the cookie has an effect, the integration SHALL add an inline script to the head of each page with `injectScript("head-inline")`. The script SHALL store the locale of the URL prefix after the base. A page without a locale prefix SHALL not change the cookie.

#### Scenario: Page visit
- **WHEN** a visitor opens `/fi/about` on a site with `prefixDefaultLocale: true`
- **THEN** the browser stores `locale=fi`, and a later visit to `/` opens `/fi/`

#### Scenario: Page without a prefix
- **WHEN** a visitor opens `/privacy`
- **THEN** the script does not change the cookie

## MODIFIED Requirements

### Requirement: Cookie from the switcher

`Locale.switch(code, path)` SHALL throw for an unknown code before it changes the cookie. It SHALL warn and do nothing outside the browser. When the cookie has an effect, it SHALL store the locale in the cookie. Then it SHALL open the page in that locale. Without a path, it SHALL use the current pathname with the current query and hash.

#### Scenario: Switch
- **WHEN** a visitor at `/about` calls `Locale.switch("fi")`
- **THEN** the cookie is `fi` and the browser opens `/fi/about`

#### Scenario: Unknown locale
- **WHEN** the code calls `Locale.switch("de")`
- **THEN** the function throws `@mannisto/astro-i18n Locale "de" not found.` and nothing changes

#### Scenario: Server
- **WHEN** server code calls `Locale.switch("fi")`
- **THEN** the console gets the warning "Locale.switch() can only be called in the browser." and nothing changes

#### Scenario: Query and hash
- **WHEN** a visitor at `/en/about?id=12#top` calls `Locale.switch("fi")`
- **THEN** the browser opens `/fi/about?id=12#top`

### Requirement: Cookie from the root route

The on-demand root route SHALL set the cookie with `Path=/`, `SameSite=Lax`, the `maxAge` of the cookie option, and `Secure` on HTTPS, when the cookie has an effect. With header detection, it SHALL not store the default locale that no method found.

#### Scenario: Detected locale
- **WHEN** the detection is `["cookie", "header"]`, the cookie name is `language` with `maxAge: 86400`, and the browser sends `fi-FI` over HTTP
- **THEN** the route sets `language=fi; Max-Age=86400; Path=/; SameSite=Lax`

### Requirement: Cookie only with a prefix for each locale

The cookie SHALL have an effect only when `prefixDefaultLocale` is true and the detection reads the cookie. When it has no effect, the site SHALL not set it: no cookie script, no cookie from the switcher and no cookie from the root route.

#### Scenario: Default locale without a prefix
- **WHEN** `prefixDefaultLocale` is false and the cookie is `fi`
- **THEN** `/about` still shows the default locale, and the pages and the switcher set no cookie

## REMOVED Requirements

### Requirement: Cookie name

**Reason**: The `cookie` option replaces the `cookieName` option.
**Migration**: Change `cookieName: "language"` to `cookie: { name: "language" }`.

### Requirement: LocaleCookie component

**Reason**: The integration adds the cookie script to each page when the cookie has an effect.
**Migration**: Remove `<LocaleCookie>` and its import from the layouts.
