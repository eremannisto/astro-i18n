## Why

The code audit found dead code, a type that users cannot import, JSDoc in the wrong place, and two places that own one value. These make the code harder to read and to change. The behaviour of a valid site does not change.

## What Changes

- Export the type `HreflangLink` from the main entry. `Locale.hreflang()` returns it (N5).
- Move the JSDoc "The options of the i18n() integration." to `I18nConfig`, and add JSDoc to `LocaleConfig` and its fields (N6).
- Delete `Language.forIntl`. `Config.validate` stops the build for a tag that is not valid, so the function always returned its argument. `buildTranslator`, `buildFormat` and `Plurals.forms` take a `string` (N7).
- `Config.resolve` is the only owner of `translations` and `detectRoot`. It gets the translations folder and the root page as facts of the project. `Translations.directory` reads the string and the object form of the option (N8).
- Delete the warning about the `ignore` option. Version 3 removed the option (N9).
- `LocaleHreflang` passes `site` as it is. `site.toString()` runs one time (C-b, done in `fix-hreflang`).
- `LocaleCookie` gets the cookie lifetime from the virtual module, not from the literal `31536000` (C-c).
- Remove `export` from `DetectionSource` and `HreflangConfig`, which only their own files use (C-d).
- Rename the local `NAME` in `src/lib/vite.ts` to `PLUGIN_NAME` (C-e).
- The root detection route uses `Paths.localize`, not the full runtime `Locale` (C-g).
- The type test expects `defaultLocale?: string`, the same as `src/types.ts` (T2).
- Not done: C-a. A spread of the browser `Locale` into the runtime `Locale` removes `readonly` from `supported`, `defaultLocale` and `all`, and removes their JSDoc from `dist/runtime.d.ts`. The types do not stay the same.

## Capabilities

### New Capabilities

### Modified Capabilities

- `formatting`: the runtime does not get a tag that is not valid.
- `configuration-validation`: no warning for the `ignore` option.
- `types`: the main entry exports `HreflangLink`.

## Impact

- `src/index.ts`, `src/types.ts`, `src/lib/config.ts`, `src/lib/translations.ts`, `src/lib/language.ts`, `src/lib/plurals.ts`, `src/lib/locale.ts`, `src/lib/detection.ts`, `src/lib/hreflang.ts`, `src/lib/vite.ts`, `src/routes/detect.ts`, `src/components/LocaleCookie.astro`, `env.d.ts`.
- Tests: `tests/unit/config.test.ts`, `tests/unit/translations.test.ts`, `tests/unit/integration.test.ts`, `tests/unit/vite.test.ts`, `tests/types/types.test-d.ts`.
