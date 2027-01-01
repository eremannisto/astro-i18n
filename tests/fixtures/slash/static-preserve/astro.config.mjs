import i18n from "@mannisto/astro-i18n"
import { defineConfig } from "astro/config"

export default defineConfig({
  site: "https://example.com",
  build: { format: "preserve" },
  integrations: [
    i18n({
      locales: [
        { code: "en", name: "English", endonym: "English" },
        { code: "fi", name: "Finnish", endonym: "Suomi", phrase: "Suomeksi" },
      ],
      defaultLocale: "en",
      prefixDefaultLocale: false,
      translations: "../../translations",
    }),
  ],
})
