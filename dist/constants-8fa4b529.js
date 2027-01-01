// src/constants.ts
const NAME = "@mannisto/astro-i18n";
/**
* The route pattern of the injected on-demand catch-all route.
*/
const FALLBACK_PATTERN = "/[...i18nFallback]";
/**
* The translations folder of a site without the translations option, in the Astro srcDir.
*/
const DEFAULT_TRANSLATIONS = "translations";
/**
* A {{name}} placeholder in a translation. The first group is the name of the value.
*/
const PLACEHOLDER = /\{\{\s*(\w+)\s*\}\}/g;
/**
* The start of the route pattern of each page in the [locale] folder.
*/
const LOCALE_PATTERN = "/[locale]";
/**
* A path whose last segment has a file extension, for example /rss.xml or /blog/v4.0.
*/
const FILE_EXTENSION = /\/[^/]+\.\w+$/;
export { DEFAULT_TRANSLATIONS, FALLBACK_PATTERN, FILE_EXTENSION, LOCALE_PATTERN, NAME, PLACEHOLDER };
