import i18n from "@mannisto/astro-i18n"
import { defineConfig } from "astro/config"

// Version 4 renamed the hreflang field of a locale to lang
export default defineConfig({
  integrations: [
    i18n({
      locales: [{ code: "en", hreflang: "en-GB" }, { code: "fi" }],
    }),
  ],
})
