import { config } from "virtual:astro-i18n/config";
import { i as NAME, n as COOKIE_AGE, t as Paths } from "./paths-4e00b000.js";
// src/lib/client.ts
/**
* Sets a cookie with the Cookie Store API. A browser without the API gets document.cookie.
*/
function setCookie(name, value) {
	if ("cookieStore" in window) {
		window.cookieStore.set({
			name,
			value,
			path: "/",
			sameSite: "lax",
			expires: Date.now() + COOKIE_AGE * 1e3
		});
		return;
	}
	document.cookie = `${name}=${value}; path=/; SameSite=Lax; Max-Age=${COOKIE_AGE}`;
}
function getLocale(code) {
	if (code) {
		const found = config.locales.find((localeConfig) => localeConfig.code === code);
		if (!found) throw new Error(`${NAME} Locale "${code}" not found.`);
		return found;
	}
	return config.locales;
}
/**
* The browser part of `Locale`: it reads the locale of a URL, makes locale URLs and
* switches the locale. It has no translations, so the browser gets less code.
*/
const Locale = {
	/**
	* The codes of all locales, in the order of the configuration.
	*/
	get supported() {
		return config.locales.map((localeConfig) => localeConfig.code);
	},
	/**
	* The code of the default locale.
	*/
	get defaultLocale() {
		return config.defaultLocale;
	},
	/**
	* Returns the locale code of a URL. A URL without a known locale prefix
	* gets the default locale.
	*/
	fromURL(url) {
		return Paths.locale(config, url.pathname) ?? config.defaultLocale;
	},
	/**
	* Returns the path of a page in a locale, with the Astro base. The path can have
	* a base and a locale prefix: the function replaces them. The default locale has
	* no prefix when prefixDefaultLocale is false. The slash at the end follows
	* the Astro trailingSlash option.
	*/
	url(locale, path = "/") {
		return Paths.localize(config, locale, path);
	},
	/**
	* Stores the locale in the locale cookie and opens the page in that locale.
	* Without a path, the function uses the current page. It works only in the browser.
	*/
	switch(locale, path) {
		if (typeof window === "undefined") {
			console.warn(`${NAME} Locale.switch() can only be called in the browser.`);
			return;
		}
		if (!config.locales.some((localeConfig) => localeConfig.code === locale)) {
			console.error(`${NAME} Locale.switch() got an unknown locale "${locale}".`);
			return;
		}
		setCookie(config.cookieName, locale);
		window.location.assign(Locale.url(locale, path ?? window.location.pathname));
	},
	/**
	* Returns the configuration of one locale, or of all locales without a code.
	* Throws for an unknown code.
	*/
	get: getLocale
};
export { Locale };
