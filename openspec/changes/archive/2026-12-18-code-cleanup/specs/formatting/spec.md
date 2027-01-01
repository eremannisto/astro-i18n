## MODIFIED Requirements

### Requirement: Language of the formatters

The formatters and the plural rules SHALL use the `lang` of the locale, or the code. The tag SHALL be a valid BCP 47 tag, because `Config.validate` stops the build for a tag that is not valid.

#### Scenario: lang
- **WHEN** the locale `en` has `lang: "en-GB"`
- **THEN** the formatters use `en-GB`

#### Scenario: Invalid tag at run time
- **WHEN** the locale code is `kids` and the locale has no `lang`
- **THEN** the build stops before the runtime gets the tag
