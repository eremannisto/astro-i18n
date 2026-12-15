import { config } from "virtual:astro-i18n/config";
import { n as COOKIE_AGE } from "../paths-4e00b000.js";
import { t as Detection } from "../detection-aee08d30.js";
import { Locale } from "../runtime.js";
// src/routes/detect.ts
const prerender = false;
/**
* The root route when the site has a server adapter and prefixDefaultLocale is true.
* Sends the browser to the detected locale, or to the default locale.
*
* With header detection, the cookie stores only a stored or a detected locale. The default
* locale is not stored, so a later visit with other browser languages gets a new detection.
*/
const GET = ({ cookies, redirect, request, url }) => {
	const { code, source } = Detection.locale(cookies, request);
	if (config.detection.includes("cookie") && (source !== "default" || !config.detection.includes("header"))) cookies.set(config.cookieName, code, {
		path: "/",
		maxAge: COOKIE_AGE,
		sameSite: "lax"
	});
	return Detection.redirect(redirect(Locale.url(code) + url.search, 302));
};
export { GET, prerender };
