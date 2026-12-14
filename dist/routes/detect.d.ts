import { APIRoute } from "astro";
/**
 * Injected at `/` when a server adapter is configured and prefixDefaultLocale is true.
 *
 * Reads the locale cookie for a stored preference, falls back to `defaultLocale`
 * — never infers locale from `Accept-Language` or other headers. Sets the cookie
 * and redirects to the appropriate `/[locale]/` URL.
 */
export declare const prerender = false;
export declare const GET: APIRoute;