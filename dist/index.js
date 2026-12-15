import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { i as NAME$1, r as FALLBACK_PATTERN, t as Paths } from "./paths-4e00b000.js";
import { n as Plurals, r as Language, t as Hreflang } from "./hreflang-fb05a79e.js";
// src/lib/config.ts
const Config = {
	/**
	* Returns the warnings of a configuration that works, but gives a result that is not
	* correct. A locale code that is not a valid BCP 47 language tag gives invalid hreflang
	* links. Version 4 will make this an error.
	*/
	warnings(config) {
		return config.locales.filter((locale) => locale.code && locale.hreflang === void 0).filter((locale) => !Language.isValid(locale.code)).map((locale) => `Locale code "${locale.code}" is not a valid BCP 47 language tag, so its hreflang links are not valid. Use a code such as "en", "fi" or "en-US". To keep the code in the URLs, add a valid hreflang, for example { code: "${locale.code}", hreflang: "en" }.`);
	},
	/**
	* Adds the defaults to the user configuration. The base and the trailing slash
	* are the Astro options, for example "/docs/" and "always".
	*/
	resolve(config, base = "/", trailingSlash = "ignore") {
		return {
			locales: config.locales,
			defaultLocale: config.defaultLocale ?? config.locales[0].code,
			prefixDefaultLocale: config.prefixDefaultLocale ?? false,
			base: base.replace(/\/+$/, ""),
			trailingSlash,
			translations: config.translations,
			detection: config.detection ?? ["cookie"],
			cookieName: config.cookieName ?? "locale",
			strictTypes: config.strictTypes ?? false,
			detectRoot: false
		};
	},
	/**
	* Throws for an invalid user configuration.
	*/
	validate(config) {
		if (!config.locales || config.locales.length === 0) throw new Error(`${NAME$1} No locales defined.`);
		for (const locale of config.locales) {
			if (!locale.code) throw new Error(`${NAME$1} A locale is missing a code.`);
			if (!/^[a-zA-Z0-9-]+$/.test(locale.code)) throw new Error(`${NAME$1} Locale code "${locale.code}" contains invalid characters. Only letters, numbers, and hyphens are allowed.`);
			if (locale.hreflang !== void 0 && !Language.isValid(locale.hreflang)) throw new Error(`${NAME$1} Locale "${locale.code}" has the hreflang "${locale.hreflang}", which is not a valid BCP 47 language tag. Use a tag such as "en-GB".`);
			if (locale.direction && locale.direction !== "ltr" && locale.direction !== "rtl") throw new Error(`${NAME$1} Locale "${locale.code}" has an invalid direction "${String(locale.direction)}". Must be "ltr" or "rtl".`);
		}
		const codes = config.locales.map((localeConfig) => localeConfig.code);
		const duplicates = codes.filter((code, index) => codes.indexOf(code) !== index);
		if (duplicates.length > 0) throw new Error(`${NAME$1} Duplicate locale codes: ${duplicates.join(", ")}.`);
		if (config.defaultLocale && !codes.includes(config.defaultLocale)) throw new Error(`${NAME$1} defaultLocale "${config.defaultLocale}" not found in locales.`);
		if (config.cookieName !== void 0 && !/^[\w-]+$/.test(config.cookieName)) throw new Error(`${NAME$1} The cookieName "${config.cookieName}" is not a valid cookie name. Use letters, numbers, hyphens and underscores.`);
		for (const [index, method] of (config.detection ?? []).entries()) {
			if (method !== "cookie" && method !== "header") throw new Error(`${NAME$1} The detection method "${String(method)}" is not valid. Use "cookie" or "header".`);
			if (config.detection?.indexOf(method) !== index) throw new Error(`${NAME$1} The detection method "${method}" is in the list two times.`);
		}
	}
};
// src/lib/declarations.ts
/**
* Returns a TypeScript union of string literals, for example "en" | "fi".
*/
function union(values) {
	return values.map((value) => JSON.stringify(value)).join(" | ");
}
const Declarations = {
	/**
	* Returns the keys that t() accepts: each key of the translations, and the name
	* of each plural group. The group of "items.one" and "items.other" is "items".
	*/
	keys(translations) {
		const groups = Plurals.groups(translations);
		return [.../* @__PURE__ */ new Set([...Object.keys(translations), ...groups])].sort();
	},
	/**
	* Returns the content of the generated type file. It fills the Register interface
	* with the locale codes, with the keys of the default locale when the site has
	* translations, and with the strictTypes option when it is on.
	*/
	content(config, translations) {
		const codes = union(config.locales.map((locale) => locale.code));
		const keys = translations && union(Declarations.keys(translations));
		return [
			"declare namespace MannistoAstroI18n {",
			"  interface Register {",
			...config.strictTypes ? ["    strictTypes: true"] : [],
			`    localeCode: ${codes}`,
			...keys ? [`    translationKey: ${keys}`] : [],
			"  }",
			"}",
			""
		].join("\n");
	}
};
// src/lib/script.ts
/**
* The browser code of the redirect. It runs as an inline script, so it cannot import
* modules. `Detection.match` on the server has the same matching rules, and the unit
* tests check both with the same cases.
*/
const SOURCE = `
  const pathname = window.location.pathname.slice(options.base.length) || "/";
  const first = pathname.split("/").find(Boolean);
  const slash = (path) => {
    if (options.trailingSlash !== "always" && options.trailingSlash !== "never") return path;
    if (path.split("/").pop().includes(".")) return path;
    if (options.trailingSlash === "always") return path.endsWith("/") ? path : path + "/";
    let end = path.length;
    while (end > 1 && path[end - 1] === "/") end--;
    return path.slice(0, end);
  };
  const match = (languages) => {
    for (const language of languages) {
      const subtags = language.toLowerCase().split("-");
      for (let length = subtags.length; length > 0; length--) {
        const index = options.tags.indexOf(subtags.slice(0, length).join("-"));
        if (index !== -1) return options.supported[index];
      }
      const index = options.tags.findIndex((tag) => tag.split("-")[0] === subtags[0]);
      if (index !== -1) return options.supported[index];
    }
    return undefined;
  };
  const detect = (method) => {
    if (method === "header") return match(navigator.languages || [navigator.language]);
    const prefix = options.cookieName + "=";
    const entry = document.cookie.split("; ").find((cookie) => cookie.startsWith(prefix));
    const stored = entry && entry.slice(prefix.length);
    return options.supported.includes(stored) ? stored : undefined;
  };
  if (!options.supported.includes(first)) {
    let locale = options.defaultLocale;
    for (const method of options.detection) {
      const found = detect(method);
      if (found) {
        locale = found;
        break;
      }
    }
    window.location.replace(options.base + slash("/" + locale + pathname) + window.location.search + window.location.hash);
  }
`;
const Script = { 
/**
* Returns the inline script that opens a path without a locale prefix in the detected
* locale. The root page of a static build and the `LocaleRedirect` component use it.
*/
redirect(config) {
	const options = {
		supported: config.locales.map((locale) => locale.code),
		tags: config.locales.map((locale) => (locale.hreflang ?? locale.code).toLowerCase()),
		defaultLocale: config.defaultLocale,
		base: config.base,
		trailingSlash: config.trailingSlash,
		cookieName: config.cookieName,
		detection: config.detection
	};
	return `{\n  const options = ${JSON.stringify(options).replaceAll("<", "\\u003c")};${SOURCE}}`;
} };
// src/lib/output.ts
/**
* Escapes a text for HTML content and for attribute values in double quotes.
*/
function escape(text) {
	return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll("\"", "&quot;");
}
/**
* Returns the name of a locale for a link: the endonym, the name or the code.
*/
function label(locale) {
	return locale.endonym ?? locale.name ?? locale.code;
}
const Output = {
	/**
	* Moves the prerendered pages of the default locale to the root of the output, for example
	* en/about/index.html to about/index.html. Throws if a target file exists.
	*/
	moveDefaultLocale(dir, locale) {
		const root = fileURLToPath(dir);
		const source = path.join(root, locale);
		const moves = [];
		if (fs.existsSync(source)) {
			const files = fs.readdirSync(source, {
				recursive: true,
				encoding: "utf8"
			});
			for (const file of files) {
				const from = path.join(source, file);
				if (fs.statSync(from).isFile()) moves.push([from, path.join(root, file)]);
			}
		}
		const page = path.join(root, `${locale}.html`);
		if (fs.existsSync(page)) moves.push([page, path.join(root, "index.html")]);
		for (const [from, to] of moves) if (fs.existsSync(to)) throw new Error(`${NAME$1} Cannot move ${path.relative(root, from)} to ${path.relative(root, to)}: the file already exists. Two pages have the same URL.`);
		for (const [from, to] of moves) {
			fs.mkdirSync(path.dirname(to), { recursive: true });
			fs.renameSync(from, to);
		}
		fs.rmSync(source, {
			recursive: true,
			force: true
		});
	},
	/**
	* Writes the root index.html for static sites. The page detects the locale of
	* the visitor and opens the home page of that locale. Without JavaScript, the page
	* shows a link to each locale. With the Astro site option, it also has hreflang links.
	*/
	writeDetectPage(dir, config, site) {
		const lang = config.locales.find((locale) => locale.code === config.defaultLocale)?.hreflang ?? config.defaultLocale;
		const alternates = site ? Hreflang.links(config, Paths.add("/", config.base), site).map(({ href, hreflang }) => `\n    <link rel="alternate" href="${escape(href)}" hreflang="${escape(hreflang)}" />`) : [];
		const links = config.locales.map((locale) => {
			const href = Paths.localize(config, locale.code, "/");
			const language = escape(locale.hreflang ?? locale.code);
			return `\n        <li><a href="${escape(href)}" hreflang="${language}" lang="${language}">${escape(label(locale))}</a></li>`;
		});
		const html = `<!DOCTYPE html>
<html lang="${escape(lang)}">
  <head>
    <meta charset="UTF-8" />
    <title>${escape(config.locales.map(label).join(", "))}</title>${alternates.join("")}
    <script>${Script.redirect(config)}<\/script>
  </head>
  <body>
    <noscript>
      <ul>${links.join("")}
      </ul>
    </noscript>
  </body>
</html>`;
		fs.writeFileSync(new URL("index.html", dir), html);
	}
};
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
	if (!active) throw new Error(`${NAME$1} Sitemap.serialize() needs the i18n() integration in the integrations of the Astro config.`);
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
// src/lib/translations.ts
/**
* Returns true for a JSON object. Arrays and null are not objects here.
*/
function isObject(value) {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
/**
* Returns the type of a JSON value for an error message, for example "an object" or "a number".
*/
function describe(value) {
	if (value === null) return "null";
	if (Array.isArray(value)) return "an array";
	if (isObject(value)) return "an object";
	return `a ${typeof value}`;
}
/**
* Returns the data of a translation file. Throws when the data is not an object of
* string values. Keys are flat: "nav.home" is one key, and a nested object is an error.
*/
function check(data, filePath) {
	if (!isObject(data)) throw new Error(`${NAME$1} ${filePath} must contain one JSON object, not ${describe(data)}.`);
	const record = {};
	for (const [key, value] of Object.entries(data)) {
		if (typeof value !== "string") {
			const nested = isObject(value) ? ` Nested objects are not supported: use flat keys such as "${key}.title".` : "";
			throw new Error(`${NAME$1} The key "${key}" in ${filePath} has ${describe(value)} value. Each value must be a string.${nested}`);
		}
		record[key] = value;
	}
	return record;
}
/**
* Returns a list of quoted keys for a message, for example "items.few" and "items.many".
*/
function quoted(keys) {
	const names = keys.map((key) => `"${key}"`);
	return names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}
const Translations = {
	/**
	* Returns the absolute path of the translations folder. A relative path starts
	* at the project root, not at the folder where the Astro command runs.
	*/
	directory(translations, root) {
		return path.resolve(fileURLToPath(root), translations);
	},
	/**
	* Returns the folder that version 3.0 used for a relative path: the folder where the
	* Astro command runs. It returns undefined when the folder from the project root
	* exists, or when the old folder does not exist.
	*/
	legacyDirectory(translations, root) {
		const current = path.resolve(translations);
		if (fs.existsSync(Translations.directory(translations, root))) return void 0;
		return fs.existsSync(current) ? current : void 0;
	},
	/**
	* Loads the translation JSON file of each locale. Throws if a file is missing,
	* does not contain valid JSON, or has a value that is not a string.
	*/
	load(directory, locales) {
		const data = {};
		for (const locale of locales) {
			const filePath = path.join(directory, `${locale.code}.json`);
			if (!fs.existsSync(filePath)) throw new Error(`${NAME$1} Missing translation file: ${filePath}`);
			let parsed;
			try {
				parsed = JSON.parse(fs.readFileSync(filePath, "utf-8"));
			} catch (error) {
				const message = error instanceof Error ? error.message : String(error);
				throw new Error(`${NAME$1} Invalid JSON in ${filePath}: ${message}`, { cause: error });
			}
			data[locale.code] = check(parsed, filePath);
		}
		return data;
	},
	/**
	* Warns about each key of the default locale that another locale does not have, and
	* about each plural group that misses a form that the language of the locale uses.
	* A plural group is a group with an "other" form in the default locale. It does not
	* throw, because t() returns the key name for a missing key.
	*/
	validate(data, locales, defaultLocale, logger) {
		const defaults = data[defaultLocale];
		const groups = Plurals.checked(defaults);
		for (const locale of locales) {
			const record = data[locale.code];
			if (!record) continue;
			const file = `${locale.code}.json`;
			const language = locale.hreflang ?? locale.code;
			const rules = Language.forIntl(language);
			if (locale.code !== defaultLocale) for (const key of Object.keys(defaults)) {
				if (Object.hasOwn(record, key) || Plurals.isForm(key, groups)) continue;
				logger.warn(`Missing translation key "${key}" in ${file}`);
			}
			for (const group of groups) {
				if (!Object.hasOwn(record, `${group}.other`)) {
					logger.warn(`The plural "${group}" has no "${group}.other" form in ${file}. Each plural needs it: without it, t("${group}", { count }) shows the key name.`);
					continue;
				}
				const missing = Plurals.forms(rules).map((form) => `${group}.${form}`).filter((key) => !Object.hasOwn(record, key));
				if (missing.length === 0) continue;
				logger.warn(`The plural "${group}" has no ${quoted(missing)} in ${file}. The language "${language}" uses ${missing.length === 1 ? "this form" : "these forms"}, so t() shows "${group}.other" for those numbers.`);
			}
		}
	}
};
// src/lib/vite.ts
const NAME = "astro-i18n-virtual";
const VIRTUAL_ID = "virtual:astro-i18n/config";
/**
* The ID that Vite uses for the virtual module after it resolves the import.
*/
const RESOLVED_ID = `\0${VIRTUAL_ID}`;
/**
* Creates a Vite plugin that makes `virtual:astro-i18n/config` available to imports.
* The plugin reads the configuration and the translations through functions, so each load
* gets the data that the dev server reloaded last.
*/
function createVitePlugin(getConfig, getTranslations) {
	return {
		name: NAME,
		resolveId(id) {
			return id === VIRTUAL_ID ? RESOLVED_ID : void 0;
		},
		load(id, options) {
			if (id !== "\0virtual:astro-i18n/config") return void 0;
			if (!options?.ssr) {
				const { translations: _, ...config } = getConfig();
				return `
          export const config = ${JSON.stringify(config)}
          export const translations = {}
        `;
			}
			return `
        export const config = ${JSON.stringify(getConfig())}
        export const translations = ${JSON.stringify(getTranslations())}
        export const redirectScript = ${JSON.stringify(Script.redirect(getConfig()))}
      `;
		}
	};
}
// src/index.ts
/**
* The files in the pages folder that Astro serves at /: pages and endpoints.
*/
const ROOT_PAGES = [
	"index.astro",
	"index.md",
	"index.mdx",
	"index.html",
	"index.ts",
	"index.js"
];
/**
* Returns the path of the root page relative to the project root, for example
* "src/pages/index.astro", or undefined when the site has no root page.
*/
function findRootPage(root, srcDir) {
	const page = ROOT_PAGES.map((file) => new URL(`pages/${file}`, srcDir)).find((url) => fs.existsSync(url));
	return page && path.relative(fileURLToPath(root), fileURLToPath(page));
}
/**
* Reloads the translations in dev when a JSON file in the translations folder
* changes, or when a file is added or removed.
* Invalid data keeps the last valid translations and logs an error.
*/
function watchTranslations(server, resolved, directory, logger, onReload) {
	server.watcher.add(directory);
	server.watcher.setMaxListeners(server.watcher.getMaxListeners() + 1);
	const reload = (file) => {
		if (path.dirname(file) !== directory || !file.endsWith(".json")) return;
		try {
			const data = Translations.load(directory, resolved.locales);
			Translations.validate(data, resolved.locales, resolved.defaultLocale, logger);
			onReload(data);
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			logger.error(`Failed to reload translations: ${message}`);
			return;
		}
		const module = server.moduleGraph.getModuleById(RESOLVED_ID);
		if (!module) return;
		server.moduleGraph.invalidateModule(module);
		server.ws.send({ type: "full-reload" });
	};
	server.watcher.on("add", reload);
	server.watcher.on("change", reload);
	server.watcher.on("unlink", reload);
}
/**
* The Astro integration. It adds the locale routes, the middleware and the
* `virtual:astro-i18n/config` module, and moves the build output of the default locale.
*/
function i18n(config) {
	let resolved;
	let translationData = {};
	let translationsDirectory;
	let hasAdapter = false;
	let clientDir;
	let site;
	return {
		name: NAME$1,
		hooks: {
			"astro:config:setup": ({ config: astroConfig, command, updateConfig, injectRoute, addMiddleware, logger }) => {
				if (astroConfig.i18n) logger.warn("Astro's built-in i18n is configured. Remove the i18n key from astro.config to avoid conflicts.");
				Config.validate(config);
				for (const warning of Config.warnings(config)) logger.warn(warning);
				resolved = Config.resolve(config, astroConfig.base, astroConfig.trailingSlash);
				hasAdapter = Boolean(astroConfig.adapter);
				useSitemapConfig(resolved);
				if (resolved.translations) {
					const legacy = Translations.legacyDirectory(resolved.translations, astroConfig.root);
					if (legacy) logger.warn(`The translations path "${resolved.translations}" now starts at the project root. The integration uses ${legacy} for now. Change the path to start at the root.`);
					translationsDirectory = legacy ?? Translations.directory(resolved.translations, astroConfig.root);
				}
				const rootPage = findRootPage(astroConfig.root, astroConfig.srcDir);
				if (rootPage && !resolved.prefixDefaultLocale) throw new Error(`${NAME$1} ${rootPage} has the same URL as the default locale home page. Remove it, or set prefixDefaultLocale to true.`);
				if (rootPage) logger.info(`${rootPage} replaces the locale detection at /.`);
				resolved.detectRoot = resolved.prefixDefaultLocale && !rootPage;
				if (config.detection && !resolved.prefixDefaultLocale) logger.warn("The detection option has no effect without prefixDefaultLocale: true. Paths without a prefix show the default locale.");
				if ("ignore" in config) logger.warn("The \"ignore\" option was removed in v3. The middleware now skips all pages outside the [locale] folder. Remove the option from your config.");
				updateConfig({ vite: {
					optimizeDeps: { exclude: ["@mannisto/astro-i18n"] },
					plugins: [createVitePlugin(() => resolved, () => translationData)]
				} });
				if (hasAdapter && resolved.detectRoot) injectRoute({
					pattern: "/",
					entrypoint: "@mannisto/astro-i18n/routes/detect",
					prerender: false
				});
				if (hasAdapter && (command === "build" || resolved.prefixDefaultLocale)) injectRoute({
					pattern: FALLBACK_PATTERN,
					entrypoint: "@mannisto/astro-i18n/routes/fallback",
					prerender: false
				});
				if (hasAdapter || !resolved.prefixDefaultLocale) addMiddleware({
					entrypoint: "@mannisto/astro-i18n/middleware",
					order: "pre"
				});
			},
			"astro:config:done": ({ config: astroConfig, logger, injectTypes }) => {
				clientDir = astroConfig.build.client;
				site = astroConfig.site;
				if (translationsDirectory) {
					translationData = Translations.load(translationsDirectory, resolved.locales);
					Translations.validate(translationData, resolved.locales, resolved.defaultLocale, logger);
				}
				injectTypes({
					filename: "types.d.ts",
					content: Declarations.content(resolved, translationData[resolved.defaultLocale])
				});
			},
			"astro:server:setup": ({ server, logger }) => {
				if (!translationsDirectory) return;
				watchTranslations(server, resolved, translationsDirectory, logger, (data) => {
					translationData = data;
				});
			},
			"astro:build:done": ({ dir }) => {
				if (!resolved.prefixDefaultLocale) Output.moveDefaultLocale(hasAdapter ? clientDir : dir, resolved.defaultLocale);
				else if (!hasAdapter && resolved.detectRoot) Output.writeDetectPage(dir, resolved, site);
			}
		}
	};
}
export { Sitemap, i18n as default };
