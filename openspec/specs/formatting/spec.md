# formatting Specification

## Purpose

Format numbers and dates in the language of the request with thin wrappers of `Intl`, from `Locale.use(Astro).format`.

## Requirements

### Requirement: Number format

`format.number(value, options)` SHALL format a number or a bigint with `Intl.NumberFormat` in the `lang` of the locale, with the given options.

#### Scenario: Finnish number
- **WHEN** a page at `/fi/` calls `format.number(1234.5)`
- **THEN** the result is `1 234,5` with a no-break space

#### Scenario: Options
- **WHEN** a page at `/en/` calls `format.number(0.25, { style: "percent" })`
- **THEN** the result is `25%`

### Requirement: Date format

`format.date(value, options)` SHALL format a `Date` or a timestamp in milliseconds with `Intl.DateTimeFormat` in the `lang` of the locale, with the given options.

#### Scenario: Finnish date
- **WHEN** a page at `/fi/` formats 2 January 2026 with `{ dateStyle: "long", timeZone: "UTC" }`
- **THEN** the result is `2. tammikuuta 2026`

#### Scenario: Timestamp
- **WHEN** the value is the same date as a number
- **THEN** the result is the same text

### Requirement: Language of the formatters

The formatters and the plural rules SHALL use the `lang` of the locale, or the code. The tag SHALL be a valid BCP 47 tag, because `Config.validate` stops the build for a tag that is not valid.

#### Scenario: lang
- **WHEN** the locale `en` has `lang: "en-GB"`
- **THEN** the formatters use `en-GB`

#### Scenario: Invalid tag at run time
- **WHEN** the locale code is `kids` and the locale has no `lang`
- **THEN** the build stops before the runtime gets the tag
