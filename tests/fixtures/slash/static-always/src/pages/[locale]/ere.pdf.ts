import { Locale } from "@mannisto/astro-i18n/runtime"
import type { APIRoute } from "astro"

export const getStaticPaths = () => {
  return Locale.supported.map((code) => {
    return {
      params: {
        locale: code,
      },
    }
  })
}

export const GET: APIRoute = ({ params }) => new Response(`ere.pdf ${params.locale}`)
