## MODIFIED Requirements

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
