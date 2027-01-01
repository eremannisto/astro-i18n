## MODIFIED Requirements

### Requirement: Cookie from the switcher

`Locale.switch(locale, path)` SHALL store the locale in the cookie for one year with `path=/` and `SameSite=Lax`, and then open the page in that locale. Without a path, it SHALL use the current pathname with the current query and hash. It SHALL log an error and do nothing for an unknown locale. It SHALL warn and do nothing outside the browser.

#### Scenario: Switch
- **WHEN** a visitor at `/about` calls `Locale.switch("fi")`
- **THEN** the cookie is `fi` and the browser opens `/fi/about`

#### Scenario: Unknown locale
- **WHEN** the code calls `Locale.switch("de")`
- **THEN** the console gets an error and nothing changes

#### Scenario: Server
- **WHEN** server code calls `Locale.switch("fi")`
- **THEN** the console gets the warning "Locale.switch() can only be called in the browser." and nothing changes

#### Scenario: Query and hash
- **WHEN** a visitor at `/en/about?id=12#top` calls `Locale.switch("fi")`
- **THEN** the browser opens `/fi/about?id=12#top`
