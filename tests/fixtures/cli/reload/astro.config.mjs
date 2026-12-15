import i18n from "@mannisto/astro-i18n"
import { defineConfig } from "astro/config"

// The test gives the translations folder, so it can change the files
export default defineConfig({
  integrations: [
    i18n({
      locales: [
        { code: "en", name: "English", endonym: "English" },
        { code: "fi", name: "Finnish", endonym: "Suomi" },
      ],
      translations: process.env.I18N_TRANSLATIONS,
    }),
  ],
})
