import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DEFAULT_TRANSLATIONS, END_SLASH_SOURCE, FALLBACK_PATTERN, FILE_EXTENSION, LOCALE_PATTERN, NAME, PLACEHOLDER } from "./constants-8fa4b529.js";
import { Hreflang, Plurals } from "./hreflang-060119b2.js";
import { Paths } from "./paths-02d2b368.js";
import { useSitemapConfig } from "./sitemap-dc017446.js";
// src/lib/language.ts
const Language = { 
/**
* Returns true for a valid BCP 47 language tag, for example "en", "fi" or "zh-Hant-TW".
*/
isValid(tag) {
	try {
		Intl.getCanonicalLocales(tag);
		return true;
	} catch {
		return false;
	}
} };
// src/lib/config.ts
const Config = {
	/**
	* Adds the defaults and the facts of the Astro project to the user configuration.
	*/
	resolve(config, project = {}) {
		const prefixDefaultLocale = config.prefixDefaultLocale ?? false;
		const detection = config.detection ?? ["cookie"];
		const strict = typeof config.translations === "object" ? config.translations.strict : void 0;
		return {
			locales: config.locales,
			defaultLocale: config.defaultLocale ?? config.locales[0].code,
			prefixDefaultLocale,
			base: (project.base ?? "/").replace(/\/+$/, ""),
			trailingSlash: project.trailingSlash ?? "ignore",
			internalRoutes: [project.serverIslandPrefix ?? "/_server-islands/", "/_actions/"],
			fileRoutes: [],
			pageRoutes: [],
			translations: project.translations,
			detection,
			cookie: {
				name: config.cookie?.name ?? "locale",
				maxAge: config.cookie?.maxAge ?? 31536e3,
				enabled: prefixDefaultLocale && detection.includes("cookie")
			},
			site: project.site,
			format: project.format ?? "directory",
			dev: project.dev ?? false,
			strictKeys: strict ?? true,
			detectRoot: prefixDefaultLocale && !project.hasRootPage
		};
	},
	/**
	* Throws for an invalid user configuration.
	*/
	validate(config) {
		if (!config.locales || config.locales.length === 0) throw new Error(`${NAME} No locales defined.`);
		for (const locale of config.locales) {
			if (!locale.code) throw new Error(`${NAME} A locale is missing a code.`);
			if (!/^[a-zA-Z0-9-]+$/.test(locale.code)) throw new Error(`${NAME} Locale code "${locale.code}" contains invalid characters. Only letters, numbers, and hyphens are allowed.`);
			if ("hreflang" in locale) throw new Error(`${NAME} Locale "${locale.code}" has the field "hreflang". Version 4 renamed it to "lang". Change it to { code: "${locale.code}", lang: "${String(locale.hreflang)}" }.`);
			if (locale.lang !== void 0 && !Language.isValid(locale.lang)) throw new Error(`${NAME} Locale "${locale.code}" has the lang "${locale.lang}", which is not a valid BCP 47 language tag. Use a tag such as "en-GB".`);
			if (locale.lang === void 0 && !Language.isValid(locale.code)) throw new Error(`${NAME} Locale code "${locale.code}" is not a valid BCP 47 language tag. The hreflang links and the lang attribute need a valid tag. Use a valid tag as the code, for example "en" or "en-US", or add a valid lang, for example { code: "${locale.code}", lang: "en" }.`);
			if (locale.direction && locale.direction !== "ltr" && locale.direction !== "rtl") throw new Error(`${NAME} Locale "${locale.code}" has an invalid direction "${String(locale.direction)}". Must be "ltr" or "rtl".`);
		}
		const codes = config.locales.map((localeConfig) => localeConfig.code);
		const duplicates = codes.filter((code, index) => codes.indexOf(code) !== index);
		if (duplicates.length > 0) throw new Error(`${NAME} Duplicate locale codes: ${duplicates.join(", ")}.`);
		if (config.defaultLocale && !codes.includes(config.defaultLocale)) throw new Error(`${NAME} defaultLocale "${config.defaultLocale}" not found in locales.`);
		if ("strictTypes" in config) {
			const strict = String(config.strictTypes);
			throw new Error(`${NAME} Version 4 moved the strictTypes option into the translations option. Change it to translations: { strict: ${strict} }.`);
		}
		if ("cookieName" in config) {
			const name = JSON.stringify(String(config.cookieName));
			throw new Error(`${NAME} Version 4 moved the cookieName option into the cookie option. Change it to cookie: { name: ${name} }.`);
		}
		const { name, maxAge } = config.cookie ?? {};
		if (name !== void 0 && !/^[\w-]+$/.test(name)) throw new Error(`${NAME} The cookie name "${name}" is not a valid cookie name. Use letters, numbers, hyphens and underscores.`);
		if (maxAge !== void 0 && !(Number.isInteger(maxAge) && maxAge > 0)) throw new Error(`${NAME} The cookie maxAge "${String(maxAge)}" is not valid. Use a number of seconds that is an integer and more than 0.`);
		for (const [index, method] of (config.detection ?? []).entries()) {
			if (method !== "cookie" && method !== "header") throw new Error(`${NAME} The detection method "${String(method)}" is not valid. Use "cookie" or "header".`);
			if (config.detection?.indexOf(method) !== index) throw new Error(`${NAME} The detection method "${method}" is in the list two times.`);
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
/**
* Returns a property name for a TypeScript type: the name without quotes when it is an
* identifier, for example hello, and a JSON string in other cases, for example "nav.home".
*/
function property(name) {
	return /^[A-Za-z_$][\w$]*$/.test(name) ? name : JSON.stringify(name);
}
/**
* Returns the names of the {{name}} placeholders in the texts, each name one time.
*/
function placeholders(texts) {
	const names = texts.flatMap((text) => Array.from(text.matchAll(PLACEHOLDER), ([, name]) => name));
	return [...new Set(names)];
}
/**
* Returns the TypeScript type of the values of a key, for example { "name": string | number }.
* A plural group needs a count that is a number, because the count selects the form.
*/
function valuesType(translations, key) {
	const plural = !Object.hasOwn(translations, key);
	const names = placeholders(plural ? Plurals.formsOf(translations, key).map((form) => translations[`${key}.${form}`]) : [translations[key]]).filter((name) => !(plural && name === "count"));
	const members = [...plural ? ["count: number"] : [], ...names.map((name) => `${property(name)}: string | number`)];
	return members.length === 0 ? "{}" : `{ ${members.join("; ")} }`;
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
	* Returns the lines of the values type: the values that t() needs for each key. A key
	* without placeholders gets {}. A plural group gets a count, and the placeholders of all
	* its forms.
	*/
	values(translations) {
		return Declarations.keys(translations).map((key) => `${property(key)}: ${valuesType(translations, key)}`);
	},
	/**
	* Returns the content of the generated type file. It fills the Register interface
	* with the locale codes, with the keys of the default locale when the site has
	* translations, and with the strict option of the translations when it is on.
	* With the strict option, it also adds the values of the placeholders of each key.
	*/
	content(config, translations) {
		const codes = union(config.locales.map((locale) => locale.code));
		const keys = translations && union(Declarations.keys(translations));
		const values = translations && keys && config.strictKeys ? [
			"    translationValues: {",
			...Declarations.values(translations).map((line) => `      ${line}`),
			"    }"
		] : [];
		return [
			"declare namespace MannistoAstroI18n {",
			"  interface Register {",
			...config.strictKeys ? ["    strictKeys: true"] : [],
			`    localeCode: ${codes}`,
			...keys ? [`    translationKey: ${keys}`] : [],
			...values,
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
const REDIRECT_SOURCE = `
  const pathname = window.location.pathname.slice(options.base.length) || "/";
  const first = pathname.split("/").find(Boolean);
  const removeEndSlashes = (path) => {
    let end = path.length;
    while (end > 1 && path[end - 1] === "/") end--;
    return path.slice(0, end);
  };
  const isFile = (path) =>
    options.fileRoutes.some((source) => new RegExp(source).test(removeEndSlashes(path)));
  const slash = (path) => {
    if (isFile(path)) return removeEndSlashes(path);
    if (options.trailingSlash === "always") return path.endsWith("/") ? path : path + "/";
    if (options.trailingSlash === "never") return removeEndSlashes(path);
    return path;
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
    const prefix = options.cookie + "=";
    const entry = document.cookie.split("; ").find((cookie) => cookie.startsWith(prefix));
    const stored = entry && entry.slice(prefix.length);
    return options.supported.includes(stored) ? stored : undefined;
  };
  if (!options.supported.includes(first) && !isFile(pathname)) {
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
/**
* The browser code of the cookie script. It runs as an inline script in the head of each page.
*/
const COOKIE_SOURCE = `
  const pathname = window.location.pathname;
  const code = pathname.startsWith(options.base + "/") ? pathname.slice(options.base.length).split("/")[1] : undefined;
  if (options.supported.includes(code)) {
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = options.name + "=" + code + "; path=/; SameSite=Lax; Max-Age=" + options.maxAge + secure;
  }
`;
/**
* Returns the options of a script as JSON. An escaped "<" keeps a "<\/script>" in a value
* from ending the script element.
*/
function toJson(options) {
	return JSON.stringify(options).replaceAll("<", "\\u003c");
}
const Script = {
	/**
	* Returns the inline script that opens a path without a locale prefix in the detected
	* locale. The build adds it to the root page and to the 404 page of a static site.
	*/
	redirect(config) {
		return `{\n  const options = ${toJson({
			supported: config.locales.map((locale) => locale.code),
			tags: config.locales.map((locale) => (locale.lang ?? locale.code).toLowerCase()),
			defaultLocale: config.defaultLocale,
			base: config.base,
			trailingSlash: config.trailingSlash,
			fileRoutes: config.fileRoutes,
			cookie: config.cookie.name,
			detection: config.detection
		})};${REDIRECT_SOURCE}}`;
	},
	/**
	* Returns the inline script that stores the locale of the URL prefix in the locale cookie.
	* A page without a locale prefix does not change the cookie. The integration adds the script
	* to each page when the cookie has an effect.
	*/
	cookie(config) {
		return `{\n  const options = ${toJson({
			supported: config.locales.map((locale) => locale.code),
			base: config.base,
			name: config.cookie.name,
			maxAge: config.cookie.maxAge
		})};${COOKIE_SOURCE}}`;
	}
};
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
		for (const [from, to] of moves) if (fs.existsSync(to)) throw new Error(`${NAME} Cannot move ${path.relative(root, from)} to ${path.relative(root, to)}: the file already exists. Two pages have the same URL.`);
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
	writeDetectPage(dir, config) {
		const lang = config.locales.find((locale) => locale.code === config.defaultLocale)?.lang ?? config.defaultLocale;
		const alternates = config.site ? Hreflang.links(config, Paths.add("/", config.base), config.site).map(({ href, hreflang }) => `\n    <link rel="alternate" href="${escape(href)}" hreflang="${escape(hreflang)}" />`) : [];
		const links = config.locales.map((locale) => {
			const href = Paths.localize(config, locale.code, "/");
			const language = escape(locale.lang ?? locale.code);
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
	},
	/**
	* Adds the redirect script to the end of the head of 404.html. A static host shows this page
	* for a path without a locale prefix, and the script opens the path in the detected locale.
	* Returns false when the output has no 404.html, or when the page has no head element.
	*/
	addRedirectScript(dir, config) {
		const file = new URL("404.html", dir);
		if (!fs.existsSync(file)) return false;
		const html = fs.readFileSync(file, "utf8");
		const end = html.indexOf("</head>");
		if (end === -1) return false;
		const script = `<script>${Script.redirect(config)}<\/script>`;
		fs.writeFileSync(file, html.slice(0, end) + script + html.slice(end));
		return true;
	}
};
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
	if (!isObject(data)) throw new Error(`${NAME} ${filePath} must contain one JSON object, not ${describe(data)}.`);
	const record = {};
	for (const [key, value] of Object.entries(data)) {
		if (typeof value !== "string") {
			const nested = isObject(value) ? ` Nested objects are not supported: use flat keys such as "${key}.title".` : "";
			throw new Error(`${NAME} The key "${key}" in ${filePath} has ${describe(value)} value. Each value must be a string.${nested}`);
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
	* Without the translations option, the folder is "translations" in the Astro srcDir, and
	* the function returns undefined when that folder does not exist: the site has no translations.
	* Throws when the folder of the translations option does not exist.
	*/
	directory(option, root, srcDir) {
		const translations = typeof option === "string" ? option : option?.directory;
		if (translations === void 0) {
			const directory = path.join(fileURLToPath(srcDir), DEFAULT_TRANSLATIONS);
			return fs.existsSync(directory) ? directory : void 0;
		}
		const directory = path.resolve(fileURLToPath(root), translations);
		if (fs.existsSync(directory)) return directory;
		throw new Error(`${NAME} The translations folder ${directory} does not exist. Create the folder, or change the translations option.`);
	},
	/**
	* Loads the translation JSON file of each locale. Throws if a file is missing,
	* does not contain valid JSON, or has a value that is not a string.
	*/
	load(directory, locales) {
		const data = {};
		for (const locale of locales) {
			const filePath = path.join(directory, `${locale.code}.json`);
			if (!fs.existsSync(filePath)) throw new Error(`${NAME} Missing translation file: ${filePath}`);
			let parsed;
			try {
				parsed = JSON.parse(fs.readFileSync(filePath, "utf-8"));
			} catch (error) {
				const message = error instanceof Error ? error.message : String(error);
				throw new Error(`${NAME} Invalid JSON in ${filePath}: ${message}`, { cause: error });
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
			const language = locale.lang ?? locale.code;
			if (locale.code !== defaultLocale) for (const key of Object.keys(defaults)) {
				if (Object.hasOwn(record, key) || Plurals.isForm(key, groups)) continue;
				logger.warn(`Missing translation key "${key}" in ${file}`);
			}
			for (const group of groups) {
				if (!Object.hasOwn(record, `${group}.other`)) {
					logger.warn(`The plural "${group}" has no "${group}.other" form in ${file}. Each plural needs it: without it, t("${group}", { count }) shows the key name.`);
					continue;
				}
				const missing = Plurals.forms(language).map((form) => `${group}.${form}`).filter((key) => !Object.hasOwn(record, key));
				if (missing.length === 0) continue;
				logger.warn(`The plural "${group}" has no ${quoted(missing)} in ${file}. The language "${language}" uses ${missing.length === 1 ? "this form" : "these forms"}, so t() shows "${group}.other" for those numbers.`);
			}
		}
	}
};
// src/lib/vite.ts
const PLUGIN_NAME = "astro-i18n-virtual";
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
		name: PLUGIN_NAME,
		resolveId(id) {
			return id === VIRTUAL_ID ? RESOLVED_ID : void 0;
		},
		load(id, options) {
			if (id !== "\0virtual:astro-i18n/config") return void 0;
			if (!options?.ssr) {
				const { translations: _translations, pageRoutes: _pageRoutes, ...config } = getConfig();
				return `
          export const config = ${JSON.stringify(config)}
          export const translations = {}
        `;
			}
			return `
        export const config = ${JSON.stringify(getConfig())}
        export const translations = ${JSON.stringify(getTranslations())}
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
* Returns true when the pages folder has a 404 page, for example src/pages/404.astro
* or src/pages/404/index.md.
*/
function hasNotFoundPage(srcDir) {
	const pages = new URL("pages/", srcDir);
	if (!fs.existsSync(pages)) return false;
	return fs.readdirSync(pages).some((entry) => entry === "404" || entry.startsWith("404."));
}
/**
* Returns the start of the path of the 404 page relative to the project root, for example
* "src/pages/404." for src/pages/404.astro and src/pages/404.md. A build with an adapter
* renders this page on demand. A prerendered 404 page is empty on hosts such as Vercel.
*/
function notFoundPagePrefix(root, srcDir) {
	return `${path.relative(fileURLToPath(root), fileURLToPath(new URL("pages/", srcDir))).replaceAll(path.sep, "/")}/404.`;
}
/**
* Returns the regular expressions of the routes that serve a file: the endpoints whose pattern
* ends in a file extension, for example /rss.xml or /[locale]/ere.pdf. The Astro router uses
* the same rule, and a file has no slash at the end. A page with a dot, for example
* /blog/v4.0, is not a file. The function removes the end slash that Astro 6 adds to the regex.
*/
function fileRoutes(routes) {
	return routes.filter((route) => route.type === "endpoint" && FILE_EXTENSION.test(route.pattern)).map((route) => route.patternRegex.source.replace(END_SLASH_SOURCE, "$"));
}
/**
* Returns true for the route of a page of the site. The 404 and 500 pages, the fallback route
* and the internal Astro routes, for example the server islands, are not pages of the site.
*/
function isSitePage(route) {
	return route.type === "page" && route.origin !== "internal" && ![
		"/404",
		"/500",
		"/[...i18nFallback]"
	].includes(route.pattern);
}
/**
* Returns the pages of the site with their regular expression, their render time, the index
* flag of the file name and the shared flag. The index flag is the same as in the Astro router:
* about/index.astro is an index page, and about.astro is not. A shared page is outside the
* [locale] folder, for example /privacy.
*/
function pageRoutes(routes) {
	return routes.filter(isSitePage).map((route) => {
		const file = path.basename(route.entrypoint);
		return {
			pattern: route.patternRegex.source,
			prerendered: route.isPrerendered,
			index: file.slice(0, file.lastIndexOf(".")) === "index",
			shared: !route.pattern.startsWith(LOCALE_PATTERN)
		};
	});
}
/**
* Makes the dev server load the virtual module again in each environment, and reloads the page.
*/
function reloadVirtualModule(server) {
	for (const environment of Object.values(server.environments)) {
		const module = environment.moduleGraph.getModuleById(RESOLVED_ID);
		if (module) environment.moduleGraph.invalidateModule(module);
	}
	server.ws.send({ type: "full-reload" });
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
		reloadVirtualModule(server);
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
	let onDemandNotFoundPage;
	let clientDir;
	let devServer;
	return {
		name: NAME,
		hooks: {
			"astro:config:setup": ({ config: astroConfig, command, updateConfig, injectRoute, injectScript, addMiddleware, logger }) => {
				if (astroConfig.i18n) logger.warn("Astro's built-in i18n is configured. Remove the i18n key from astro.config to avoid conflicts.");
				Config.validate(config);
				translationsDirectory = Translations.directory(config.translations, astroConfig.root, astroConfig.srcDir);
				const rootPage = findRootPage(astroConfig.root, astroConfig.srcDir);
				resolved = Config.resolve(config, {
					base: astroConfig.base,
					trailingSlash: astroConfig.trailingSlash,
					serverIslandPrefix: astroConfig.serverIslands?.routePrefix,
					translations: translationsDirectory && path.relative(fileURLToPath(astroConfig.root), translationsDirectory),
					hasRootPage: rootPage !== void 0,
					site: astroConfig.site,
					format: astroConfig.build.format,
					dev: command === "dev"
				});
				hasAdapter = Boolean(astroConfig.adapter);
				if (hasAdapter && command === "build") onDemandNotFoundPage = notFoundPagePrefix(astroConfig.root, astroConfig.srcDir);
				useSitemapConfig(resolved);
				if (rootPage && !resolved.prefixDefaultLocale) throw new Error(`${NAME} ${rootPage} has the same URL as the default locale home page. Remove it, or set prefixDefaultLocale to true.`);
				if (rootPage) logger.info(`${rootPage} replaces the locale detection at /.`);
				if (config.detection && !resolved.prefixDefaultLocale) logger.warn("The detection option has no effect without prefixDefaultLocale: true. Paths without a prefix show the default locale.");
				updateConfig({ vite: {
					optimizeDeps: { exclude: ["@mannisto/astro-i18n"] },
					plugins: [createVitePlugin(() => resolved, () => translationData)]
				} });
				const serverRedirects = hasAdapter || command === "dev";
				if (serverRedirects && resolved.detectRoot) injectRoute({
					pattern: "/",
					entrypoint: "@mannisto/astro-i18n/internal/detect",
					prerender: false
				});
				if (resolved.prefixDefaultLocale ? serverRedirects : hasAdapter && command === "build") injectRoute({
					pattern: FALLBACK_PATTERN,
					entrypoint: "@mannisto/astro-i18n/internal/fallback",
					prerender: false
				});
				if (!hasAdapter && resolved.prefixDefaultLocale && !hasNotFoundPage(astroConfig.srcDir)) injectRoute({
					pattern: "/404",
					entrypoint: "@mannisto/astro-i18n/internal/not-found"
				});
				if (resolved.cookie.enabled) injectScript("head-inline", Script.cookie(resolved));
				addMiddleware({
					entrypoint: "@mannisto/astro-i18n/internal/middleware",
					order: "pre"
				});
			},
			"astro:route:setup": ({ route }) => {
				if (onDemandNotFoundPage && route.component.startsWith(onDemandNotFoundPage)) route.prerender = false;
			},
			"astro:config:done": ({ config: astroConfig, logger, injectTypes }) => {
				clientDir = astroConfig.build.client;
				if (translationsDirectory) {
					translationData = Translations.load(translationsDirectory, resolved.locales);
					Translations.validate(translationData, resolved.locales, resolved.defaultLocale, logger);
				}
				injectTypes({
					filename: "types.d.ts",
					content: Declarations.content(resolved, translationData[resolved.defaultLocale])
				});
			},
			"astro:routes:resolved": ({ routes }) => {
				const files = fileRoutes(routes);
				const pages = pageRoutes(routes);
				if (files.join() === resolved.fileRoutes.join() && JSON.stringify(pages) === JSON.stringify(resolved.pageRoutes)) return;
				resolved.fileRoutes = files;
				resolved.pageRoutes = pages;
				if (devServer) reloadVirtualModule(devServer);
			},
			"astro:server:setup": ({ server, logger }) => {
				devServer = server;
				if (!translationsDirectory) return;
				watchTranslations(server, resolved, translationsDirectory, logger, (data) => {
					translationData = data;
				});
			},
			"astro:build:done": ({ dir, logger }) => {
				if (!resolved.prefixDefaultLocale) {
					Output.moveDefaultLocale(hasAdapter ? clientDir : dir, resolved.defaultLocale);
					return;
				}
				if (hasAdapter) return;
				if (resolved.detectRoot) Output.writeDetectPage(dir, resolved);
				if (!Output.addRedirectScript(dir, resolved)) logger.warn("The build has no 404.html with a head element, so a static host cannot redirect paths without a locale prefix. Add a 404 page with a <head> element.");
			}
		}
	};
}
export { i18n as default };
