import node from "@astrojs/node"
import i18n from "@mannisto/astro-i18n"
import { defineConfig } from "astro/config"

export default defineConfig({
  site: "https://example.com",
  output: "server",
  adapter: node({ mode: "standalone" }),
  integrations: [
    i18n({
      locales: [
        { code: "en", name: "English", endonym: "English", lang: "en-GB" },
        { code: "fi", name: "Finnish", endonym: "Suomi", phrase: "Suomeksi" },
      ],
      defaultLocale: "en",
      prefixDefaultLocale: true,
      translations: "../../translations",
      detection: ["cookie", "header"],
      cookie: { name: "language", maxAge: 86_400 },
    }),
  ],
})
