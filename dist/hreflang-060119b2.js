import { NAME } from "./constants-8fa4b529.js";
import { Paths } from "./paths-02d2b368.js";
// src/lib/plurals.ts
/**
* The plural forms of the Unicode CLDR, in the order of `Intl.PluralRules`.
*/
const FORMS = [
	"zero",
	"one",
	"two",
	"few",
	"many",
	"other"
];
const Plurals = {
	/**
	* Returns the plural groups of a translation file. A group is a plural only when it has
	* an "other" form: "items.one" and "items.other" make the group "items". A key such as
	* "steps.one" without "steps.other" is a normal key.
	*/
	groups(record) {
		return Object.keys(record).filter((key) => key.endsWith(".other")).map((key) => key.slice(0, -6));
	},
	/**
	* Returns the plural groups that the build checks: the groups with two or more forms.
	* A group with only an "other" form, for example "category.other": "Other", can be a
	* normal key, so the build does not warn about it.
	*/
	checked(record) {
		return Plurals.groups(record).filter((group) => Plurals.formsOf(record, group).length > 1);
	},
	/**
	* Returns true when a key is a form of one of the plural groups, for example "items.one".
	*/
	isForm(key, groups) {
		const separator = key.lastIndexOf(".");
		return groups.includes(key.slice(0, separator)) && FORMS.includes(key.slice(separator + 1));
	},
	/**
	* Returns the plural forms that a language uses, for example ["one", "other"] for "en".
	*/
	forms(language) {
		const forms = new Intl.PluralRules(language).resolvedOptions().pluralCategories;
		return FORMS.filter((form) => forms.includes(form));
	},
	/**
	* Returns the forms of a key in a translation file, for example ["one"] for "items"
	* when the file has "items.one" only.
	*/
	formsOf(record, key) {
		return FORMS.filter((form) => Object.hasOwn(record, `${key}.${form}`));
	}
};
// src/lib/hreflang.ts
/**
* Returns the path of the x-default link. The root page of a site with a prefix for each
* locale and header detection opens the language of the visitor, so the home page links
* to it. Other pages link to the default locale, the same as without header detection.
*/
function defaultPath(config, pathname) {
	const home = Paths.localize(config, config.defaultLocale, "/");
	const path = Paths.localize(config, config.defaultLocale, pathname);
	if (config.detectRoot && config.detection.includes("header") && path === home) return Paths.slash(config, Paths.add("/", config.base));
	return path;
}
const Hreflang = {
	/**
	* Returns false for a pathname whose page has no locale versions: the 404 page, and a
	* page outside the [locale] folder, for example /privacy. A pathname with a locale prefix
	* always has links. Without a prefix, only the default locale page of a site without a
	* default locale prefix has links. The pathname can start with the Astro base.
	*/
	hasLinks(config, pathname) {
		const path = Paths.strip(pathname, config.base);
		if ([
			"/404",
			"/404/",
			"/404.html"
		].includes(path)) return false;
		if (Paths.locale(config, pathname) !== void 0) return true;
		const routes = Paths.routes(config, Paths.withoutHtml(config, path));
		return !config.prefixDefaultLocale && !routes.some((route) => route.shared);
	},
	/**
	* Returns the hreflang links of a page: one link for each locale of the page, and an
	* x-default link to the default locale. With header detection, the x-default link of the
	* home page goes to the root page. Without the default locale in the locales of the page,
	* there is no x-default link. Throws for an unknown locale code.
	*
	* @param pathname - The pathname of the page in any locale, for example "/fi/about".
	* @param site - The origin of the links, for example "https://example.com".
	* @param locales - The locales that have the page. The default is all locales.
	*/
	links(config, pathname, site, locales = config.locales.map((locale) => locale.code)) {
		const unknown = locales.find((code) => !config.locales.some((locale) => locale.code === code));
		if (unknown !== void 0) throw new Error(`${NAME} Locale.hreflang() got an unknown locale "${unknown}".`);
		const links = config.locales.filter((locale) => locales.includes(locale.code)).map((locale) => ({
			href: new URL(Paths.localize(config, locale.code, pathname), site).href,
			hreflang: locale.lang ?? locale.code
		}));
		if (!locales.includes(config.defaultLocale)) return links;
		const href = new URL(defaultPath(config, pathname), site).href;
		return [...links, {
			href,
			hreflang: "x-default"
		}];
	}
};
export { Hreflang, Plurals };
