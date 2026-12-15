# Astro Internationalization

![banner](./docs/banner.png)

![Astro](https://img.shields.io/badge/astro-%232C2052.svg?style=for-the-badge&logo=astro&logoColor=white)
![npm version](https://img.shields.io/npm/v/@mannisto/astro-i18n?style=for-the-badge)
![Astro version](https://img.shields.io/npm/dependency-version/@mannisto/astro-i18n/peer/astro?style=for-the-badge&label=astro)
![license](https://img.shields.io/badge/license-MIT-green?style=for-the-badge)

Locale routing, locale detection and translations for Astro. An alternative to the native i18n of Astro, for static, hybrid and server sites.

## Install

```bash
npm install @mannisto/astro-i18n
```

The integration needs Astro 6.4.6 or later, or Astro 7.

## Usage

Add the integration to the Astro config:

```typescript
// astro.config.ts
import i18n from "@mannisto/astro-i18n"
import { defineConfig } from "astro/config"

export default defineConfig({
  integrations: [
    i18n({
      locales: [
        {
          code: "en",
          name: "English",
          endonym: "English",
          phrase: "In English",
        },
        {
          code: "fi",
          name: "Finnish",
          endonym: "Suomi",
          phrase: "Suomeksi",
        },
      ],
      defaultLocale: "en",
      prefixDefaultLocale: false,
      translations: "./src/translations",
    }),
  ],
})
```

Then [add pages for each language](https://docs.mannisto.io/astro-i18n/setup/add-pages), [add a 404 page](https://docs.mannisto.io/astro-i18n/setup/add-404-page), [translate the text](https://docs.mannisto.io/astro-i18n/setup/translate-text) and [add the cookie and hreflang links](https://docs.mannisto.io/astro-i18n/setup/cookie-and-hreflang).

In browser scripts, import `Locale` from `@mannisto/astro-i18n/client`. It has no translations, so the browser gets less code.

## Documentation

Read the full documentation at [docs.mannisto.io](https://docs.mannisto.io/astro-i18n/overview):

- [Set up](https://docs.mannisto.io/astro-i18n/setup/add-pages): pages for each language, the 404 page, translations, the cookie and hreflang links
- Guides: [language switcher](https://docs.mannisto.io/astro-i18n/guides/language-switcher), [detect the language](https://docs.mannisto.io/astro-i18n/guides/detect-language), [numbers and dates](https://docs.mannisto.io/astro-i18n/guides/format-numbers-and-dates), [typed keys](https://docs.mannisto.io/astro-i18n/guides/type-translation-keys) and [sitemap](https://docs.mannisto.io/astro-i18n/guides/sitemap)
- [How routing works](https://docs.mannisto.io/astro-i18n/concepts/routing), [SEO and redirects](https://docs.mannisto.io/astro-i18n/concepts/seo-and-redirects), [caches and CDNs](https://docs.mannisto.io/astro-i18n/concepts/caching-and-cdns)
- [Configuration](https://docs.mannisto.io/astro-i18n/reference/configuration), [Locale](https://docs.mannisto.io/astro-i18n/reference/locale) and [components](https://docs.mannisto.io/astro-i18n/reference/components)
- [Migrate from v2](https://docs.mannisto.io/astro-i18n/migrate-from-v2)

## Contributing

Read [CONTRIBUTING.md](./CONTRIBUTING.md) for the setup and the test commands. Report bugs and ideas in [GitHub issues](https://github.com/eremannisto/astro-i18n/issues).

## License

MIT © [Ere Männistö](https://github.com/eremannisto)
