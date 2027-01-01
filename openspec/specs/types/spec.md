# types Specification

## Purpose

Give the project TypeScript types for its locale codes and translation keys. The integration writes them to the generated types of Astro, and the public types read them from the `MannistoAstroI18n.Register` interface.

## Requirements

### Requirement: Generated declarations

At `astro:config:done`, the integration SHALL inject `types.d.ts` with a `MannistoAstroI18n.Register` interface. The interface SHALL have `localeCode` as a union of the codes, `translationKey` as a union of the keys and plural groups of the default locale when the site has translations, and `strictKeys: true` when `translations.strict` is on. The keys SHALL be JSON strings.

#### Scenario: Codes and keys
- **WHEN** the locales are `en` and `fi` and `en.json` has `nav.home`
- **THEN** the declarations contain `localeCode: "en" | "fi"` and `translationKey: "nav.home"`

#### Scenario: No translations
- **WHEN** the site has no translations
- **THEN** the declarations have `localeCode` and no `translationKey`

#### Scenario: Quote in a key
- **WHEN** a key is `say "hi"`
- **THEN** the declarations contain `translationKey: "say \"hi\""`

### Requirement: Strict types

`LocaleCode` SHALL be the union of the codes. With `translations.strict` on (the default), `t()` SHALL accept only the known keys and plural groups. With `strict: false`, `t()` SHALL accept any string while the editor still completes the known keys. Without generated types, both SHALL be `string`.

#### Scenario: Unknown key with strict types
- **WHEN** the code calls `t("nav.homer")` with strict keys
- **THEN** TypeScript reports an error

#### Scenario: Template string with loose types
- **WHEN** the code calls `t(\`nav.${name}\`)` with `translations: { strict: false }`
- **THEN** TypeScript reports no error

#### Scenario: Locale code union
- **WHEN** the site has the locales `en` and `fi`, with `strict` on or off
- **THEN** `Locale.supported` has the type `("en" | "fi")[]` and `Locale.fromURL()` returns `"en" | "fi"`

### Requirement: Public types

The package root SHALL export the types `DetectionMethod`, `I18nConfig`, `LocaleCode`, `LocaleConfig`, `LocaleDirection`, `LocaleFormat`, `LocaleInstance`, `TranslationKey` and `TranslationValues`. `I18nConfig` SHALL need only `locales`. A placeholder value SHALL be a string or a number. The `locale` argument of `Locale.url()` SHALL accept any string.

#### Scenario: Minimum config type
- **WHEN** the code writes `{ locales: [{ code: "en" }] }` as `I18nConfig`
- **THEN** TypeScript reports no error

#### Scenario: Placeholder value type
- **WHEN** the code calls `t("welcome", { user: true })`
- **THEN** TypeScript reports an error

### Requirement: Exported types

The main entry `@mannisto/astro-i18n` SHALL export the type `HreflangLink`, the return type of each item of `Locale.hreflang()`.

#### Scenario: Import of HreflangLink
- **WHEN** the code has `import type { HreflangLink } from "@mannisto/astro-i18n"`
- **THEN** `Locale.hreflang()` returns `HreflangLink[]`, and the type is `{ href: string; hreflang: string }`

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
