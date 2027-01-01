## ADDED Requirements

### Requirement: Placeholder values

With `translations.strict` on (the default), the generated types SHALL have the `{{name}}` placeholders of each key of the default locale. `t()` SHALL need a value for each placeholder of the key, and a value with another name SHALL be a type error. A value SHALL be a string or a number. A plural group SHALL need a `count` that is a number, and the placeholders of all its forms. With `strict: false` or without generated types, `t()` SHALL accept any values.

#### Scenario: Missing placeholder value
- **WHEN** the default locale has `"hello": "Hello {{name}}"` and the code calls `t("hello")` or `t("hello", {})` with strict keys
- **THEN** TypeScript reports an error

#### Scenario: Unknown placeholder value
- **WHEN** the code calls `t("hello", { name: "Ada", user: "Ada" })` or `t("nav.home", { name: "Ada" })` with strict keys
- **THEN** TypeScript reports an error

#### Scenario: Key without placeholders
- **WHEN** the code calls `t("nav.home")` or `t("nav.home", {})` with strict keys
- **THEN** TypeScript reports no error

#### Scenario: Count of a plural group
- **WHEN** the default locale has `items.one` and `items.other`, and the code calls `t("items", { count: "2" })` with strict keys
- **THEN** TypeScript reports an error, and `t("items", { count: 2 })` has no error

#### Scenario: Loose types
- **WHEN** the code calls `t("hello")` or `t("hello", { user: "Ada" })` with `translations: { strict: false }`
- **THEN** TypeScript reports no error
