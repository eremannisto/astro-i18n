import type { APIRoute } from "astro"

export const GET: APIRoute = ({ params }) => new Response(`ere.pdf ${params.locale}`)
