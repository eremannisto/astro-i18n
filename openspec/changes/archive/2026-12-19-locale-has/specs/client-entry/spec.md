## MODIFIED Requirements

### Requirement: Browser members

The client `Locale` SHALL have only the members `supported`, `defaultLocale`, `all`, `has`, `get`, `fromURL`, `url` and `switch`. Each member SHALL give the same result as the member of the runtime `Locale` with the same name.

#### Scenario: Members
- **WHEN** a test lists the keys of the client `Locale`
- **THEN** the keys are `all`, `defaultLocale`, `fromURL`, `get`, `has`, `supported`, `switch` and `url`

#### Scenario: Same results
- **WHEN** the code calls `Locale.url("en", "/fi/about")` from the client entry and from the runtime entry
- **THEN** both results are the same

### Requirement: Small bundle

A switcher script that imports the client entry SHALL not contain translation text, the error texts of `t()`, or the hreflang code.

#### Scenario: Switcher size
- **WHEN** the static build bundles a switcher script with `Locale.switch()`
- **THEN** the script does not contain `x-default`, the Finnish translations or the text `translations are not configured`
