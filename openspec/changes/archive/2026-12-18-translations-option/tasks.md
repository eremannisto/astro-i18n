## 1. Code

- [x] 1.1 In `src/types.ts`, change the `translations` option to `string | { directory?: string; strict?: boolean }`, and remove `strictTypes`.
- [x] 1.2 Make `LocaleCode` always the registered union, and make only `TranslationKey` depend on `strict`.
- [x] 1.3 In `src/lib/config.ts`, resolve the folder and `strict`, and throw for `strictTypes`.
- [x] 1.4 In `src/lib/declarations.ts`, write `strictKeys: true` in the register when `strict` is on.

## 2. Tests

- [x] 2.1 Update the unit tests of the config and the declarations.
- [x] 2.2 Update the strict and loose type tests.

## 3. Docs

- [x] 3.1 Update the Configuration reference, the Translations page and the Migration page.
