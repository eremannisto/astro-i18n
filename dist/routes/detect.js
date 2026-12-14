import { config } from "virtual:astro-i18n/config";
import { t as COOKIE_AGE } from "../constants-8fa4b529.js";
import { Locale } from "../runtime.js";
// src/routes/detect.ts
/**
* Injected at `/` when a server adapter is configured and prefixDefaultLocale is true.
*
* Reads the locale cookie for a stored preference, falls back to `defaultLocale`
* — never infers locale from `Accept-Language` or other headers. Sets the cookie
* and redirects to the appropriate `/[locale]/` URL.
*/
const prerender = false;
const GET = ({ cookies, redirect, url }) => {
	const supported = config.locales.map((localeConfig) => localeConfig.code);
	const stored = cookies.get("locale")?.value;
	const locale = stored && supported.includes(stored) ? stored : config.defaultLocale;
	cookies.set("locale", locale, {
		path: "/",
		maxAge: COOKIE_AGE,
		sameSite: "lax"
	});
	return redirect(Locale.url(locale) + url.search, 302);
};
export { GET, prerender };
