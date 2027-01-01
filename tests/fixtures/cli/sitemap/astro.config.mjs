import fs from "node:fs"
import i18n from "@mannisto/astro-i18n"
import { Sitemap } from "@mannisto/astro-i18n/sitemap"
import { defineConfig } from "astro/config"

// This integration calls Sitemap.serialize() as @astrojs/sitemap does: after the build, with the page URLs
const sitemap = {
  name: "sitemap-urls",
  hooks: {
    "astro:build:done": ({ dir, pages }) => {
      const urls = pages.map(({ pathname }) => {
        const item = Sitemap.serialize({ url: new URL(pathname, "https://example.com/").href })
        return item.url
      })
      fs.writeFileSync(new URL("sitemap-urls.json", dir), JSON.stringify(urls.sort()))
    },
  },
}

export default defineConfig({
  integrations: [
    i18n({
      locales: [
        { code: "en", name: "English", endonym: "English" },
        { code: "fi", name: "Finnish", endonym: "Suomi" },
      ],
      prefixDefaultLocale: false,
    }),
    sitemap,
  ],
})
