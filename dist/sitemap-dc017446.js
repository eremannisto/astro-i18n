import { NAME } from "./constants-8fa4b529.js";
import { Paths } from "./paths-02d2b368.js";
// src/lib/sitemap.ts
let active;
/**
* Gives `Sitemap.serialize` the configuration of the site. The integration calls it
* in the astro:config:setup hook, before the sitemap integration serializes the URLs.
*/
function useSitemapConfig(config) {
	active = config;
}
/**
* Returns the URL of a page in its locale, the same as `Locale.url()` does. A URL
* without a locale prefix stays unchanged.
*/
function localize(href, config) {
	const url = new URL(href);
	const code = Paths.locale(config, url.pathname);
	if (!code) return href;
	url.pathname = Paths.localize(config, code, url.pathname);
	return url.href;
}
const Sitemap = { 
/**
* The `serialize` function for `@astrojs/sitemap`. The sitemap lists the pages of the
* default locale with their prefix, for example /en/about. With prefixDefaultLocale
* false, these URLs give a 404. The function changes them to /about, also in `links`.
*
* @example sitemap({ serialize: Sitemap.serialize })
*/
serialize(item) {
	if (!active) throw new Error(`${NAME} Sitemap.serialize() needs the i18n() integration in the integrations of the Astro config.`);
	const config = active;
	return {
		...item,
		url: localize(item.url, config),
		...item.links && { links: item.links.map((link) => ({
			...link,
			url: localize(link.url, config)
		})) }
	};
} };
export { Sitemap, useSitemapConfig };
