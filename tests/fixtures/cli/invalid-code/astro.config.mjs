import i18n from "@mannisto/astro-i18n"
import { defineConfig } from "astro/config"

// "kids" is not a BCP 47 language tag, and the locale has no lang
export default defineConfig({
  integrations: [
    i18n({
      locales: [{ code: "en" }, { code: "kids" }],
    }),
  ],
})
