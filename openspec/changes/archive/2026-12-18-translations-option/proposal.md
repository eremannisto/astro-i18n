## Why

The option `strictTypes` has a name that does not say what it controls. It only matters for translation keys, so it belongs with the other translation setting. The locale codes do not need the option: all inputs already accept any string, and the codes are always known from the config.

## What Changes

- **BREAKING**: Remove the `strictTypes` option. The integration throws when the config has it, and the error gives the new form.
- `translations` accepts a string (the folder) or an object `{ directory, strict }`.
- `strict` (default `true`): `t()` accepts only the known keys. With `false`, `t()` accepts any string, and the editor still completes the known keys.
- **BREAKING**: `LocaleCode` is always the union of the codes, also with `strict: false`.

## Capabilities

### New Capabilities

### Modified Capabilities

- `types`: the switch moves to `translations.strict` and controls only the keys.
- `translations`: the option accepts a string or an object.
- `configuration-validation`: the defaults and a new check for the removed option.

## Impact

- `src/types.ts`, `src/lib/config.ts`, `src/lib/declarations.ts`, `src/index.ts`.
- Unit and type tests.
- Docs: Configuration reference, the TypeScript part of Translations, and Migration.
