import { APIRoute } from "astro";
export declare const prerender = false;
/**
 * The root route when the site has a server adapter and prefixDefaultLocale is true.
 * Sends the browser to the detected locale, or to the default locale.
 *
 * With header detection, the cookie stores only a stored or a detected locale. The default
 * locale is not stored, so a later visit with other browser languages gets a new detection.
 */
export declare const GET: APIRoute;