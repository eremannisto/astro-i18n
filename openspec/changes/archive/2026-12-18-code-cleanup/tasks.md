## 1. Code

- [x] 1.1 Export `HreflangLink` from `src/index.ts` (N5).
- [x] 1.2 Move the JSDoc of `I18nConfig`, and add JSDoc to `LocaleConfig` and its fields (N6).
- [x] 1.3 Delete `Language.forIntl` and pass the tag as it is (N7).
- [x] 1.4 Give `Config.resolve` the translations folder and the root page, and remove the second writes in `src/index.ts` (N8).
- [x] 1.5 Delete the `ignore` warning (N9).
- [x] 1.6 Pass `site` as it is in `LocaleHreflang` (C-b).
- [x] 1.7 Export `cookieAge` from the server virtual module, and use it in `LocaleCookie` (C-c).
- [x] 1.8 Remove `export` from `DetectionSource` and `HreflangConfig` (C-d).
- [x] 1.9 Rename `NAME` in `src/lib/vite.ts` to `PLUGIN_NAME` (C-e).
- [x] 1.10 Use `Paths.localize` in `src/routes/detect.ts` (C-g).
- [x] 1.11 Try C-a, compare `dist/runtime.d.ts`, and keep the old code because the types change.

## 2. Tests

- [x] 2.1 Expect `defaultLocale?: string` in the type test (T2), and test the `HreflangLink` export.
- [x] 2.2 Change the `Config.resolve` tests to the project argument, and test `detectRoot`.
- [x] 2.3 Test the object form in `Translations.directory`.
- [x] 2.4 Test `cookieAge` in the server virtual module.
- [x] 2.5 Remove the tests of the `ignore` warning and of `Language.forIntl` at run time.

## 3. Check

- [x] 3.1 Run the unit, type, build and lint checks.
- [x] 3.2 Run the end-to-end and package tests.
