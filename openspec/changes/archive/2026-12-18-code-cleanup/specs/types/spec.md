## ADDED Requirements

### Requirement: Exported types

The main entry `@mannisto/astro-i18n` SHALL export the type `HreflangLink`, the return type of each item of `Locale.hreflang()`.

#### Scenario: Import of HreflangLink
- **WHEN** the code has `import type { HreflangLink } from "@mannisto/astro-i18n"`
- **THEN** `Locale.hreflang()` returns `HreflangLink[]`, and the type is `{ href: string; hreflang: string }`
