# configuration-validation Specification

## Purpose

Check the options of `i18n()` when Astro sets up the integration, stop the build with a clear error for an invalid configuration, warn about options that have no effect, and add the defaults.

## Requirements

### Requirement: Locale checks

The integration SHALL throw when `locales` is empty, when a locale has no code, when a code has characters other than letters, numbers and hyphens, when two locales have the same code, and when `defaultLocale` is not a locale code.

#### Scenario: No locales
- **WHEN** the config has `locales: []`
- **THEN** the integration throws `@mannisto/astro-i18n No locales defined.`

#### Scenario: Code with a space
- **WHEN** a locale has the code `en US`
- **THEN** the integration throws that the code contains invalid characters

#### Scenario: Duplicate code
- **WHEN** two locales have the code `en`
- **THEN** the integration throws `@mannisto/astro-i18n Duplicate locale codes: en.`

#### Scenario: Unknown default locale
- **WHEN** the locales are `en` only and `defaultLocale` is `fi`
- **THEN** the integration throws `@mannisto/astro-i18n defaultLocale "fi" not found in locales.`

### Requirement: Language tag checks

The `lang` of a locale SHALL be a valid BCP 47 language tag. A locale without a `lang` SHALL have a code that is a valid BCP 47 language tag. A locale with the version 3 field `hreflang` SHALL give an error that tells the user to rename it to `lang`.

#### Scenario: Invalid lang
- **WHEN** a locale has `lang: "en_GB"`
- **THEN** the integration throws that `en_GB` is not a valid BCP 47 language tag

#### Scenario: Invalid code without lang
- **WHEN** a locale has the code `kids` and no `lang`
- **THEN** the build stops with `Locale code "kids" is not a valid BCP 47 language tag.`

#### Scenario: Invalid code with a valid lang
- **WHEN** a locale is `{ code: "en-USA", lang: "en-US" }`
- **THEN** the configuration is valid

#### Scenario: Version 3 field
- **WHEN** a locale has `hreflang: "en-GB"`
- **THEN** the build stops with an error that says to change it to `{ code: "en", lang: "en-GB" }`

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

### Requirement: Warnings

The integration SHALL warn when the Astro config has its own `i18n` key. It SHALL not stop the build for this warning. It SHALL not warn about the `ignore` option, which version 3 removed.

#### Scenario: Built-in i18n of Astro
- **WHEN** the Astro config has an `i18n` key
- **THEN** the integration warns "Astro's built-in i18n is configured. Remove the i18n key from astro.config to avoid conflicts."

#### Scenario: Removed ignore option
- **WHEN** the config has `ignore: ["/api"]`
- **THEN** the integration does not warn about it

### Requirement: Defaults

The integration SHALL use these defaults: `defaultLocale` is the first locale, `prefixDefaultLocale` is false, `detection` is `["cookie"]`, the cookie name is `locale`, the cookie `maxAge` is one year, and `translations.strict` is true. It SHALL take the base without the slash at the end, the trailingSlash option and the site option from the Astro config.

#### Scenario: Minimum config
- **WHEN** the config is `{ locales: [{ code: "en" }, { code: "fi" }] }`
- **THEN** the default locale is `en`, the default locale has no prefix, the detection is `["cookie"]`, the cookie name is `locale`, and the translation keys are strict
