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
    }),
  ],
})
```

Then [add pages for each language](https://docs.mannisto.io/astro-i18n/routing), [add a 404 page](https://docs.mannisto.io/astro-i18n/redirects#404-page), [translate the text](https://docs.mannisto.io/astro-i18n/translations) and [add the hreflang links](https://docs.mannisto.io/astro-i18n/seo). The integration adds the cookie script.

In browser scripts, import `Locale` from `@mannisto/astro-i18n/client`. It has no translations, so the browser gets less code.

## Documentation

Read the full documentation at [docs.mannisto.io](https://docs.mannisto.io/astro-i18n/overview):

- [Quick start](https://docs.mannisto.io/astro-i18n/quick-start): a site with two languages
- Guides: [routing](https://docs.mannisto.io/astro-i18n/routing), [redirects](https://docs.mannisto.io/astro-i18n/redirects), [translations](https://docs.mannisto.io/astro-i18n/translations), [SEO](https://docs.mannisto.io/astro-i18n/seo), [language switcher](https://docs.mannisto.io/astro-i18n/language-switcher), [formatting](https://docs.mannisto.io/astro-i18n/formatting) and [hosting](https://docs.mannisto.io/astro-i18n/hosting)
- Reference: [configuration](https://docs.mannisto.io/astro-i18n/reference/configuration), [Locale](https://docs.mannisto.io/astro-i18n/reference/locale) and [components](https://docs.mannisto.io/astro-i18n/reference/components)
- [Migrate to v4](https://docs.mannisto.io/astro-i18n/migration)
- [Changelog](./CHANGELOG.md): the changes in each version

## Contributing

Read [CONTRIBUTING.md](./CONTRIBUTING.md) for the setup and the test commands. Report bugs and ideas in [GitHub issues](https://github.com/eremannisto/astro-i18n/issues).

## License

MIT © [Ere Männistö](https://github.com/eremannisto)
