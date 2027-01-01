import { AstroIntegration } from "astro";
import { CookieConfig, DetectionMethod, I18nConfig, LocaleCode, LocaleConfig, LocaleDirection, LocaleFormat, LocaleInstance, TranslationKey, TranslationValues, TranslationsConfig } from "./types-23c7d6d0.js";
import { HreflangLink } from "./hreflang-0db8639a.js";
/**
 * The Astro integration. It adds the locale routes, the middleware and the
 * `virtual:astro-i18n/config` module, and moves the build output of the default locale.
 */
export default function i18n(config: I18nConfig): AstroIntegration;
export type { CookieConfig, DetectionMethod, HreflangLink, I18nConfig, LocaleCode, LocaleConfig, LocaleDirection, LocaleFormat, LocaleInstance, TranslationKey, TranslationValues, TranslationsConfig };