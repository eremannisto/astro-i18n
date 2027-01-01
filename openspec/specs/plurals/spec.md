# plurals Specification

## Purpose

Select the plural form of a translation from a `count` value with the rules of `Intl.PluralRules`, and warn at build time about plural forms that a language needs but a file does not have.

## Requirements

### Requirement: Plural form selection

When a file has no key with the exact name but has `<key>.other`, `t(key, { count })` with a number `count` SHALL use the form `<key>.<category>` that `Intl.PluralRules` selects for the `lang` of the locale. A missing form SHALL use `<key>.other`. A key with the exact name SHALL win over the plural forms.

#### Scenario: English one and other
- **WHEN** `en.json` has `items.one` and `items.other`, and a page calls `t("items", { count: 1 })`
- **THEN** the result is the text of `items.one` with the count

#### Scenario: Polish few
- **WHEN** the locale is `pl` and the page calls `t("items", { count: 3 })`
- **THEN** the result is the text of `items.few`

#### Scenario: Missing form
- **WHEN** the selected form does not exist in the file
- **THEN** the result is the text of `items.other`

#### Scenario: Exact key
- **WHEN** the file has `items` and `items.other`
- **THEN** `t("items", { count: 2 })` returns the text of `items`

### Requirement: Plural errors in t()

For a missing key that has plural forms, the error of `t()` SHALL tell what is wrong. Without an `other` form, the error SHALL say that each plural needs it. With an `other` form and without a number `count`, the error SHALL say that the key needs a number count.

#### Scenario: No other form
- **WHEN** a file has `items.one` only and the page calls `t("items", { count: 2 })`
- **THEN** the result is `items`, and the error says that the plural "items" has no "items.other" form

### Requirement: Plural groups

A plural group SHALL be a key name with an `other` form. A key with a plural category name but without an `other` form SHALL be a normal key. The generated types SHALL accept the group name as a key.

#### Scenario: Group name in the types
- **WHEN** `en.json` has `items.one` and `items.other`
- **THEN** the generated `TranslationKey` contains `items`, `items.one` and `items.other`

### Requirement: Plural warnings at build time

For each group of the default locale with two or more forms, the integration SHALL warn when a locale file has no `other` form, and when a locale file misses a form that the language of the locale uses. A group with only an `other` form SHALL get no plural check.

#### Scenario: Missing other form
- **WHEN** `fi.json` has `items.one` only
- **THEN** the integration warns `The plural "items" has no "items.other" form in fi.json.`

#### Scenario: Missing forms of the language
- **WHEN** `pl.json` has `items.one` and `items.other` only
- **THEN** the integration warns that `pl.json` has no `"items.few"` and `"items.many"`

#### Scenario: Language without the one form
- **WHEN** `ja.json` has only `items.other`
- **THEN** the integration logs no warning

#### Scenario: Plural rules of lang
- **WHEN** a locale has a `lang`
- **THEN** the check uses the plural rules of the `lang`, the same as `t()`
