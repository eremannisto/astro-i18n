// src/constants.ts
const NAME = "@mannisto/astro-i18n";
/**
* The lifetime of the locale cookie in seconds: one year.
*/
const COOKIE_AGE = 31536e3;
/**
* The route pattern of the injected on-demand catch-all route.
*/
const FALLBACK_PATTERN = "/[...i18nFallback]";
// src/lib/paths.ts
function isLocale(config, segment) {
	return config.locales.some((locale) => locale.code === segment);
}
const Paths = {
	/**
	* Removes the Astro base from a pathname: /docs/fi/about becomes /fi/about.
	*/
	strip(pathname, base) {
		if (!base) return pathname;
		if (pathname === base) return "/";
		if (pathname.startsWith(`${base}/`)) return pathname.slice(base.length);
		return pathname;
	},
	/**
	* Adds the Astro base to a path: /fi/about becomes /docs/fi/about.
	*/
	add(path, base) {
		return `${base}${path}`;
	},
	/**
	* Adds or removes the slash at the end of a path, the same as the Astro trailingSlash
	* option. With "ignore", the path stays unchanged. The root and a file, for example
	* /rss.xml, also stay unchanged.
	*/
	slash(path, trailingSlash) {
		if (trailingSlash !== "always" && trailingSlash !== "never") return path;
		if (path === "/" || path.split("/").pop()?.includes(".")) return path;
		if (trailingSlash === "always") return path.endsWith("/") ? path : `${path}/`;
		let end = path.length;
		while (end > 1 && path[end - 1] === "/") end--;
		return path.slice(0, end);
	},
	/**
	* Returns the locale code of the prefix of a pathname, or undefined when the
	* pathname has no locale prefix. The pathname can start with the Astro base.
	*/
	locale(config, pathname) {
		const first = Paths.strip(pathname, config.base).split("/")[1];
		return isLocale(config, first) ? first : void 0;
	},
	/**
	* Returns the path of a page in a locale, with the Astro base. The path can have
	* a base and a locale prefix: the function replaces them. The default locale has
	* no prefix when prefixDefaultLocale is false. The slash at the end follows
	* the Astro trailingSlash option.
	*/
	localize(config, locale, path) {
		const clean = Paths.strip(path.startsWith("/") ? path : `/${path}`, config.base);
		const segments = clean.split("/");
		const stripped = isLocale(config, segments[1]) ? `/${segments.slice(2).join("/")}` : clean;
		if (locale === config.defaultLocale && !config.prefixDefaultLocale) return Paths.slash(Paths.add(stripped, config.base), config.trailingSlash);
		const prefixed = stripped === "/" ? `/${locale}/` : `/${locale}${stripped}`;
		return Paths.slash(Paths.add(prefixed, config.base), config.trailingSlash);
	}
};
export { NAME as i, COOKIE_AGE as n, FALLBACK_PATTERN as r, Paths as t };
