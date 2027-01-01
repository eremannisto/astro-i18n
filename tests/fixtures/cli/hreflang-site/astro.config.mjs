import i18n from "@mannisto/astro-i18n"
import { defineConfig } from "astro/config"

// The site has no site option, so LocaleHreflang cannot make absolute URLs
export default defineConfig({
  integrations: [
    i18n({
      locales: [{ code: "en" }, { code: "fi" }],
      prefixDefaultLocale: true,
    }),
  ],
})
