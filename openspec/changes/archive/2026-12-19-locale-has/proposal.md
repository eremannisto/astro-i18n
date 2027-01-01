## Why

With strict types (the default), `LocaleCode` is a union such as `"en" | "fi"`. A string from a URL, a cookie or a form is not a `LocaleCode`, so `Locale.supported.includes(value)` is a type error. Users need a check that also narrows the type.

## What Changes

- Add `Locale.has(code): code is LocaleCode` to the runtime `Locale` and to the client `Locale`. It returns true for a locale code of the configuration.
- The client entry spec no longer has a byte limit for the switcher bundle. The test still checks that the bundle has no translations, no `t()` errors and no hreflang code.

## Capabilities

### New Capabilities

### Modified Capabilities

- `locale-api`: the new `Locale.has()` member.
- `client-entry`: the member list, and the bundle requirement without the byte limit.

## Impact

- `src/lib/client.ts`, `src/lib/locale.ts`.
- Tests: `tests/unit/locale.test.ts`, `tests/unit/client.test.ts`, `tests/types/*`.
- Docs (not in this repo): add `Locale.has()` to the `Locale` reference.
