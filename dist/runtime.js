import { config, translations } from "virtual:astro-i18n/config";
import { r as NAME, t as COOKIE_AGE } from "./constants-8fa4b529.js";
import { t as Paths } from "./paths-02d2b368.js";
// src/lib/locale.ts
/**
* Sets a cookie using the Cookie Store API if available, otherwise falls back to document.cookie.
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
* Returns a translation lookup function for the given locale.
* A missing key logs an error and returns the key name.
* Throws at call time if translations are not configured.
*/
function buildTranslator(code) {
	if (!config.translations) return (key) => {
		throw new Error(`${NAME} t("${key}") was called but translations are not configured. Add a translations path to your i18n config to enable translations. In the browser, t() is not available: pass the translated text as a prop.`);
	};
	const record = translations[code];
	if (!record) throw new Error(`${NAME} No translations found for locale "${code}".`);
	return (key, values = {}) => {
		if (!Object.hasOwn(record, key)) {
			console.error(`${NAME} Missing translation key "${key}" in ${code}.json`);
			return key;
		}
		return interpolate(record[key], values, key);
	};
}
/**
* Replaces {{name}} placeholders with values.
* A placeholder without a value logs an error and stays in the text.
*/
function interpolate(text, values, key) {
	return text.replace(/\{\{\s*(\w+)\s*\}\}/g, (placeholder, name) => {
		if (Object.hasOwn(values, name)) return String(values[name]);
		console.error(`${NAME} Missing value "${name}" for translation key "${key}"`);
		return placeholder;
	});
}
/**
* Locale utilities for managing i18n locale detection, URL generation, and switching.
* Works with the virtual module configuration injected at build time.
*/
const Locale = {
	/**
	* Returns an array of all supported locale codes.
	*/
	get supported() {
		return config.locales.map((localeConfig) => localeConfig.code);
	},
	/**
	* Returns the default locale code from the configuration.
	*/
	get defaultLocale() {
		return config.defaultLocale;
	},
	/**
	* Extracts the locale code from a URL pathname.
	* Falls back to the default locale if no valid locale prefix is found.
	*/
	fromURL(url) {
		const first = Paths.strip(url.pathname).split("/")[1];
		return config.locales.map((localeConfig) => localeConfig.code).includes(first) ? first : config.defaultLocale;
	},
	/**
	* Generates the URL path of a page in the specified locale, with the Astro base.
	* Strips any existing base and locale prefix and prepends the specified locale.
	* The default locale has no prefix when prefixDefaultLocale is false.
	* The slash at the end follows the Astro trailingSlash option.
	*/
	url(locale, path = "/") {
		const codes = config.locales.map((localeConfig) => localeConfig.code);
		const clean = Paths.strip(path.startsWith("/") ? path : `/${path}`);
		const segments = clean.split("/");
		const stripped = codes.includes(segments[1]) ? `/${segments.slice(2).join("/")}` : clean;
		if (locale === config.defaultLocale && !config.prefixDefaultLocale) return Paths.slash(Paths.add(stripped));
		return Paths.slash(Paths.add(stripped === "/" ? `/${locale}/` : `/${locale}${stripped}`));
	},
	/**
	* Switches the current locale and navigates to the new locale URL.
	* Sets a cookie to persist the preference and redirects the browser.
	* Only available in browser context.
	*/
	switch(locale, path) {
		if (typeof window === "undefined") {
			console.warn(`${NAME} Locale.switch() can only be called in the browser.`);
			return;
		}
		if (!Locale.supported.includes(locale)) {
			console.error(`${NAME} Locale.switch() got an unknown locale "${locale}".`);
			return;
		}
		setCookie("locale", locale);
		window.location.assign(Locale.url(locale, path ?? window.location.pathname));
	},
	/**
	* Returns locale configuration by code, or all locales if no code is provided.
	* Throws if the specified locale code is not found.
	*/
	get: getLocale,
	/**
	* Accepts the full Astro context and returns a request-scoped instance.
	* All instance members are bound at creation time and safe to destructure.
	*/
	use(astro) {
		const code = Locale.fromURL(astro.url);
		const localeConfig = getLocale(code);
		return {
			code,
			name: localeConfig.name,
			endonym: localeConfig.endonym,
			phrase: localeConfig.phrase,
			direction: localeConfig.direction ?? "ltr",
			t: buildTranslator(code)
		};
	},
	/**
	* Generates hreflang link objects for all supported locales, plus an x-default entry.
	* Useful for rendering <link rel="alternate"> tags for SEO.
	*/
	hreflang(url, site) {
		const base = typeof site === "string" ? site : site.href;
		return [...config.locales.map((localeConfig) => ({
			href: new URL(Locale.url(localeConfig.code, url.pathname), base).href,
			hreflang: localeConfig.code
		})), {
			href: new URL(Locale.url(config.defaultLocale, url.pathname), base).href,
			hreflang: "x-default"
		}];
	}
};
export { Locale };
