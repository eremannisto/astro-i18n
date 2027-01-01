import { Locale } from "@mannisto/astro-i18n/runtime"
import { defineAction } from "astro:actions"

export const server = {
  locale: defineAction({
    handler: (_input, context) => Locale.use(context).code,
  }),
  localeForm: defineAction({
    accept: "form",
    handler: (_input, context) => Locale.use(context).code,
  }),
}
