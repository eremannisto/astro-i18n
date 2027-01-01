## ADDED Requirements

### Requirement: Known locale code

`Locale.has(code)` SHALL return true when `code` is a locale code of the configuration, and false for all other strings. It SHALL be a type guard: after a true result, TypeScript SHALL treat `code` as a `LocaleCode`.

#### Scenario: Known code
- **WHEN** the locales are `en` and `fi` and the code calls `Locale.has("fi")`
- **THEN** the result is true

#### Scenario: Unknown code
- **WHEN** the code calls `Locale.has("de")` or `Locale.has("")`
- **THEN** the result is false

#### Scenario: Type guard
- **WHEN** the code has `const value: string` and calls `if (Locale.has(value))`
- **THEN** inside the block, `value` has the type `LocaleCode`
