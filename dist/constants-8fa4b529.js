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
export { FALLBACK_PATTERN as n, NAME as r, COOKIE_AGE as t };
