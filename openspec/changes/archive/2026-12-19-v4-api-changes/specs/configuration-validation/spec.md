## MODIFIED Requirements

### Requirement: Other option checks

The integration SHALL throw for a `direction` other than `ltr` and `rtl`, for a cookie name that is empty or has characters other than letters, numbers, hyphens and underscores, for a cookie `maxAge` that is not an integer more than 0, for a detection method other than `cookie` and `header`, for a detection method that is in the list two times, and for the removed options `strictTypes` and `cookieName`. An empty detection list SHALL be valid.

#### Scenario: Invalid direction
- **WHEN** a locale has `direction: "btt"`
- **THEN** the integration throws `Locale "en" has an invalid direction "btt". Must be "ltr" or "rtl".`

#### Scenario: Invalid cookie name
- **WHEN** the config has `cookie: { name: "my locale" }`
- **THEN** the integration throws `The cookie name "my locale" is not a valid cookie name. Use letters, numbers, hyphens and underscores.`

#### Scenario: Unknown detection method
- **WHEN** the config has `detection: ["browser"]`
- **THEN** the integration throws `The detection method "browser" is not valid. Use "cookie" or "header".`

#### Scenario: Detection method two times
- **WHEN** the config has `detection: ["cookie", "cookie"]`
- **THEN** the integration throws `The detection method "cookie" is in the list two times.`

#### Scenario: Removed strictTypes option
- **WHEN** the config has `strictTypes: false`
- **THEN** the integration throws that version 4 moved the option, and gives `translations: { strict: false }`

#### Scenario: Invalid cookie lifetime
- **WHEN** the config has `cookie: { maxAge: 0 }`
- **THEN** the integration throws `The cookie maxAge "0" is not valid. Use a number of seconds that is an integer and more than 0.`

#### Scenario: Removed cookieName option
- **WHEN** the config has `cookieName: "language"`
- **THEN** the integration throws `Version 4 moved the cookieName option into the cookie option. Change it to cookie: { name: "language" }.`

### Requirement: Defaults

The integration SHALL use these defaults: `defaultLocale` is the first locale, `prefixDefaultLocale` is false, `detection` is `["cookie"]`, the cookie name is `locale`, the cookie `maxAge` is one year, and `translations.strict` is true. It SHALL take the base without the slash at the end, the trailingSlash option and the site option from the Astro config.

#### Scenario: Minimum config
- **WHEN** the config is `{ locales: [{ code: "en" }, { code: "fi" }] }`
- **THEN** the default locale is `en`, the default locale has no prefix, the detection is `["cookie"]`, the cookie name is `locale`, and the translation keys are strict
