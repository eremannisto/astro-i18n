# Astro Internationalization

![banner](./docs/banner.png)

![Astro](https://img.shields.io/badge/astro-%232C2052.svg?style=for-the-badge&logo=astro&logoColor=white)
![npm version](https://img.shields.io/npm/v/@mannisto/astro-i18n?style=for-the-badge)
![Astro version](https://img.shields.io/npm/dependency-version/@mannisto/astro-i18n/peer/astro?style=for-the-badge&label=astro)
![license](https://img.shields.io/badge/license-MIT-green?style=for-the-badge)

Locale routing, locale detection and translations for Astro. It works with static, hybrid and server sites.

## Install

```bash
npm install @mannisto/astro-i18n
```

## Usage

```typescript
// astro.config.ts
import i18n from "@mannisto/astro-i18n"
import { defineConfig } from "astro/config"

export default defineConfig({
  integrations: [
    i18n({
      locales: [{ code: "en" }, { code: "fi" }],
    }),
  ],
})
```

Put your pages in `src/pages/[locale]/`. Each page then has a URL for each language, for example `/about/` and `/fi/about/`.

## Documentation

Read the full documentation [here](https://docs.mannisto.io/astro-i18n).

## Contributing

Read the contributing guide [here](./CONTRIBUTING.md).

## License

MIT © [Ere Männistö](https://mannisto.io)
