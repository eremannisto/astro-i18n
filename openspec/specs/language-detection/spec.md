# language-detection Specification

## Purpose

Select the locale for a visitor on a path without a locale prefix, from the locale cookie and from the languages of the browser, in the order of the `detection` option.

## Requirements

### Requirement: Detection order

The detection SHALL run the methods of the `detection` option in order. The first method that finds a known locale SHALL win. Without a match, the result SHALL be the default locale. The default `detection` SHALL be `["cookie"]`.

#### Scenario: Cookie before header
- **WHEN** the detection is `["cookie", "header"]`, the cookie is `en` and the browser sends `fi-FI`
- **THEN** the result is `en`

#### Scenario: Header when no cookie
- **WHEN** the detection is `["cookie", "header"]`, there is no cookie and the browser sends `fi-FI,en;q=0.5`
- **THEN** the result is `fi`

#### Scenario: No match
- **WHEN** the browser sends only `de` and there is no cookie
- **THEN** the result is the default locale

### Requirement: Accept-Language parse

The server SHALL read the `Accept-Language` header as a list of languages from the highest quality to the lowest. Languages with the same quality SHALL keep their order. The parse SHALL remove `*`, the languages with the quality 0, and the languages with a quality that is not a number.

#### Scenario: Quality order
- **WHEN** the header is `en;q=0.8,sv;q=0.8,fi;q=0.9`
- **THEN** the languages are `fi`, `en`, `sv`

#### Scenario: Wildcard
- **WHEN** the header is `*,fi;q=0.5`
- **THEN** the languages are `fi`

#### Scenario: Quality 0 or not a number
- **WHEN** the header is `fi;q=0,en` or `fi;q=abc,en`
- **THEN** the languages are `en`

### Requirement: Language match

A language SHALL match the locale whose tag (the `lang`, or the code) is the same, or is a shorter form of the language, with the longest match first. As the last step, a language SHALL match a tag with the same primary language. The case of the letters SHALL not be important. The browser script SHALL use the same rules.

#### Scenario: Shorter form
- **WHEN** the language is `fi-FI` and a locale has the code `fi`
- **THEN** the match is `fi`

#### Scenario: Longest match
- **WHEN** the locales are `zh` and `zh-Hant` and the language is `zh-Hant-TW`
- **THEN** the match is `zh-Hant`

#### Scenario: Same primary language
- **WHEN** a locale `uk` has `lang: "en-GB"` and the language is `en-US`
- **THEN** the match is `uk`

### Requirement: Detection only with a prefix for each locale

The detection SHALL have an effect only when `prefixDefaultLocale` is true. When the config has a `detection` option and `prefixDefaultLocale` is false, the integration SHALL warn.

#### Scenario: Detection without a prefix
- **WHEN** the config has `detection: ["header"]` and `prefixDefaultLocale: false`
- **THEN** the integration warns "The detection option has no effect without prefixDefaultLocale: true. Paths without a prefix show the default locale."
