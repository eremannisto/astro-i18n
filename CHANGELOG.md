# Changelog

## 4.0.1 (2027-01-02)

### Other changes

- The README is shorter. It shows the install command, a small example and a link to the documentation.

The code of the package does not change. The update needs no changes to your site.

## 4.0.0

Version 4 has breaking changes. Most of them stop the build with an error that shows the new form. Do the steps in "Breaking changes" before you update.

The package supports Astro 6.4.6 and Astro 7.

Astro 6 has a bug with `trailingSlash: "always"`. An on-demand file endpoint, for example `/fi/ere.pdf`, gives a 404 in dev and on a server. Astro 6 serves the file only at `/fi/ere.pdf/`. A static build and Astro 7 do not have this bug.

### Breaking changes

- **The `hreflang` field of a locale is now `lang`.** Change `{ code: "en", hreflang: "en-GB" }` to `{ code: "en", lang: "en-GB" }`. `Locale.use(Astro).hreflang` is now `Locale.use(Astro).lang`.
- **Version 4 removes the `strictTypes` option.** Use `translations: { directory: "./src/translations", strict: false }`. Strict keys are now the default.
- **Typed placeholder values.** With strict keys, `t()` needs a value for each `{{name}}` placeholder of the key. A value with another name is a type error. A plural group needs a `count` that is a number. With `strict: false`, `t()` accepts any values.
- **`LocaleCode` is always the union of your codes**, also with `strict: false`.
- **A locale code that is not a valid BCP 47 language tag is an error.** Version 3.1 showed a warning. Add a valid `lang` to keep the code in the URLs.
- **The `cookieName` option is now `cookie: { name, maxAge }`.**
- **Version 4 removes `<LocaleCookie>` and `<LocaleRedirect>`.** Remove them from your layout and your 404 page. The integration adds both scripts. Your 404 page needs a `<head>` element.
- **`Locale.url()` and `Locale.switch()` throw for an unknown code.** A code can come from outside, for example from a `data-locale` attribute. Then use `Locale.has(code)` before the call.
- **The sitemap helper has its own entry.** Use `import { Sitemap } from "@mannisto/astro-i18n/sitemap"` and `serialize: Sitemap.serialize`. Import the type `SitemapItem` from the same entry.
- **The package has no `typesVersions` now.** With `moduleResolution: "node"`, TypeScript cannot find the types of `./runtime`, `./client` and `./components`. Use `"bundler"` or `"node16"`.
- **The internal entry points moved to `./internal/*`.** A site that imports only the public entries needs no change.
- **Only the adapter decides the server redirects.** The integration does not read `output`. In dev, a site with `output: "server"` and no adapter acts as a static site.
- **The translations folder.** Without the `translations` option, the folder is `translations` in the Astro `srcDir`, and it is optional. When you set the option, the folder must exist. A relative path starts at the project root. The package does not use the folder of the command as a fallback now.

### New features

- `Locale.has(code)` tells if a string is a locale code. After a true result, TypeScript treats the string as a `LocaleCode`.
- `Locale.use(Astro).path` gives the public path of the page, for a canonical link: `new URL(path, Astro.site)`. The value is the same in dev and in the build. It follows `trailingSlash` and `build.format` (`directory`, `file` and `preserve`).
- `Locale.hreflang(Astro.url)` works without the `site` parameter. The default is the Astro `site` option. The function throws when a page needs links and there is no site.
- The main entry exports the new type `CookieConfig` and the type `HreflangLink`.
- `<LocaleHreflang>` needs no props. The props `url`, `site` and `locales` are optional now. On a page outside `[locale]`, the component shows no links.
- Server islands and Actions get the locale of the page from the `Referer` header.
- In dev, a static site with a prefix for each locale gets the server redirects, the same as a site with an adapter.
- A static site with a prefix for each locale and no 404 page gets a minimal 404 page with the redirect script.

### Fixes

- A form Action on a page without a locale prefix runs again.
- Pages with a dot, for example `/blog/v4.0`, follow `trailingSlash`. Only an endpoint with a file extension, for example `rss.xml.ts`, is a file. A file gets no slash at the end in each locale.
- With `trailingSlash: "always"` on a server, `/fi/blog/v4.0` gets a 301 to `/fi/blog/v4.0/` (a 308 for other methods than GET). Astro 7.5 does not redirect a path with a dot, so the result was a 404.
- `Locale.hreflang()` gives no links on the 404 page and on a page outside `[locale]`, also without a default locale prefix.
- The hreflang links of a prerendered page have the form of the build output, also in dev.
- With `build.format: "file"`, a build URL such as `/fi/about.html` gets the locale `fi`.
- With an adapter, the 404 page renders on demand, so it gets the locale of the path.
- A `DEV` variable in the shell cannot change the build.
- `Locale.url()` always gives a path on the same site. It keeps the query and the hash.
- A locale redirect of a request that is not GET or HEAD uses the status 307, which keeps the method and the body.

### Changes of output

- The cookie is `Secure` on HTTPS. The site sets the cookie only when it has an effect: with `prefixDefaultLocale: true` and `"cookie"` in `detection`.
- A path such as `/favicon.ico` without a file gets the locale redirect and then a 404, when each locale has a prefix. In 3.1, the result was a 404 at once.
- The build adds the redirect script to `404.html`. A static build without a default locale prefix gives `path` and the links without the prefix, for example `/about/`.

## 3.1.0 (2026-12-15)

All changes are additive. A site that works with 3.0 works with 3.1 without changes. Some setups now get a build warning with a fix, see "Fixes".

### New features

- **Client entry.** Import `Locale` from `@mannisto/astro-i18n/client` in browser scripts. It has only the browser members, so a language switcher script is 985 bytes with gzip, not 1345 bytes. `./runtime` works as before.
- **Typed keys and codes.** The integration generates types from your config and the default locale translations. By default, `t()` accepts any string, and the editor completes the known keys. With the new option `strictTypes: true`, `t()` accepts only the known keys, and `LocaleCode` is a union of your locale codes. Version 4 will make `strictTypes: true` the default.
- **Language detection.** The new option `detection: ["cookie", "header"]` also reads the languages of the browser (`Accept-Language` on the server, `navigator.languages` in a static build). It compares them with the `hreflang` of each locale, or with the code. The default `["cookie"]` keeps the behavior of 3.0.
- **Plural forms.** `t("items", { count })` reads `items.one`, `items.other` and the other forms of `Intl.PluralRules`. A group is a plural only when it has an `other` form, so existing keys such as `steps.one` do not change. The build checks the groups with two or more forms, and shows one clear warning for each plural that misses a form that its language uses.
- **Formatters.** `Locale.use(Astro).format.number()` and `format.date()` format with `Intl` in the language of the locale.
- **Per-page hreflang.** `Locale.hreflang()` and `LocaleHreflang` accept a list of locales, for a page that exists only in some locales.
- **The `hreflang` field of a locale**, for example `{ code: "en", hreflang: "en-GB" }`. The integration uses it in the hreflang links, in `Locale.use().hreflang`, in the plural forms and in the formatters.
- **Sitemap helper.** `sitemap({ serialize: Sitemap.serialize })` removes the prefix of the default locale from the sitemap URLs.
- **Better static root page.** It has `<html lang>`, a `<title>`, a `<noscript>` link to each locale, and hreflang links when the Astro `site` option is set.
- **Cookie name.** The new option `cookieName` (default `"locale"`) sets the name of the locale cookie.

### Fixes

- A relative `translations` path now starts at the project root, not at the folder of the command. If the folder is only in the old place, the integration still uses it and shows a warning.
- The root page check uses the Astro `srcDir`, and also finds `index.md`, `index.mdx`, `index.html`, `index.ts` and `index.js`.
- The dev watcher reloads only for files in the translations folder itself, and also when you add or remove a file.
- A translation value that is not a string, for example a nested object, now gives a clear error with the file and the key. In 3.0, such a value failed only when `t()` read it.
- A locale code that is not a valid BCP 47 language tag, for example `kids`, now gives a build warning, because the hreflang links of such a code are invalid. To keep the code in the URLs, add a valid `hreflang` to the locale. Version 4 will make this an error.
- `LocaleRedirect` and the static root page now follow the `trailingSlash` option on all paths, the same as the server.
- Locale redirects now have `Cache-Control: private, no-store` and `Vary: Cookie`, so a shared cache does not give one visitor the redirect of another visitor.

### Changes of output

- With header detection, the `x-default` link of the home page goes to the root page `/`, which detects the language. Sites without header detection keep the output of 3.0.
- With header detection, the server root route does not store the default locale in the cookie when no language matches. It stores a detected locale or a locale from the cookie. Without `"cookie"` in `detection`, it stores no cookie.
- The static root page has new elements (see above). Its redirect works the same as before.

### Notes

- The default types do not change for the type checker. No site gets new `astro check` errors after the update.
- With `strictTypes: true`, `astro check` reports an unknown key in `t()`. A key of type `string`, for example a template string, and `Locale.supported.includes()` with a `string` also give type errors. Give such a key the type `TranslationKey`.
- Version 4 will make `strictTypes: true` the default. Turn it on now to prepare.

### Other changes since 3.0.3

- The documentation is now on [docs.mannisto.io](https://docs.mannisto.io/astro-i18n/overview). The README is short and links to it.
- The package uses Vite+ for the format, the lint rules and the type checks, and tsdown for the build. Biome and tsup are removed.
- The tests are in clear groups: unit, types, build (HTTP checks without a browser on each output in dev and build), browser and package tests.

## 3.0.3 (2026-11-27)

### Fixes

- With `trailingSlash: "never"` and `prefixDefaultLocale: false`, the root page `/` now shows the home page of the default locale. Before, the middleware rewrote `/` to `/en/`, and Astro answered with a 404.
- With `trailingSlash: "never"` and `prefixDefaultLocale: true`, the redirects now go to `/en` and `/en/about`, without a slash at the end. This applies to the server redirects, the static root page and `<LocaleRedirect>`. Before, the redirect went to `/en/`, and the browser needed one more redirect.

### Other changes

- The dev and test dependencies have new patch versions: Astro 7.4.13, `@astrojs/node` 11.1.14, Biome 2.6.9 and Playwright 1.65.1. This closes the three Dependabot alerts for Astro and `@astrojs/node`. The package itself has no runtime dependencies.
- New e2e fixtures and tests for `trailingSlash: "never"`, in server and static mode.

## 3.0.2 (2026-11-01)

### Fixes

- With `prefixDefaultLocale: false`, a page of the default locale that already shows the 404 page, for example with `Astro.rewrite("/404")`, now keeps it. Before, the middleware rendered the 404 page a second time, Astro stopped this as a loop, and the page was empty. A page that answers with an empty 404 still gets the 404 page.

### Other changes

- The README has a new note: with an adapter and `prefixDefaultLocale: false`, keep `src/pages/404.astro` prerendered. In `astro dev`, Astro does not allow a rewrite from an on-demand 404 page to a static page. The build is not affected.
- New e2e tests for the nested pages of the default locale, for example `/info/contact`.

## 3.0.1 (2026-11-01)

### Fixes

- The redirects and the rewrites to a locale page keep the query of the URL. Before, `/about?id=12` became `/en/about` without `?id=12`, so pages that read `Astro.url.searchParams` did not get the values. This affects:
  - the rewrite of the default locale pages, with `prefixDefaultLocale: false`
  - the redirects to the locale pages, with `prefixDefaultLocale: true`, also the redirect at `/` and the redirects of static sites in the browser. The redirects in the browser also keep the `#hash`.

### Other changes

- The README has a new setup guide, from the config to the layout, and a section about the sitemap.

## 3.0.0 (2026-10-17)

Version 3 serves the default locale without a URL prefix, in static, hybrid and server mode. The [README](https://github.com/eremannisto/astro-i18n#migrate-from-v2) shows how to update from v2.

### Breaking changes

#### The default locale has no URL prefix by default

`prefixDefaultLocale` is `false` by default, the same as in the native i18n of Astro. The default locale then uses `/about` in place of `/en/about`. To keep the v2 URLs, set `prefixDefaultLocale` to `true`.

```diff
i18n({
  locales: [...],
+ prefixDefaultLocale: true,
})
```

#### Remove `Locale.response()`

The middleware does all redirects now. The 404 page does not need `response()` or `prerender = false`.

```diff
---
- export const prerender = false
-
import { Locale } from "@mannisto/astro-i18n/runtime"

- const { code, response } = Locale.use(Astro)
- const redirect = response()
- if (redirect) return redirect
+ const { code } = Locale.use(Astro)
---
```

#### Remove the `ignore` option

The middleware skips all pages outside the `[locale]` folder, for example API routes and the routes of other integrations. Remove `ignore` from your config.

```diff
i18n({
  locales: [...],
- ignore: ["/api"],
})
```

#### Update Astro

The integration supports Astro 6.4.6 or later, and Astro 7. Astro 6.4.6 has a security fix for the prerendered 404 page, and the integration uses that page. Astro 7.2.8 or later has all known security fixes.

#### Other breaking changes

- A missing translation key does not throw. `t()` logs an error and returns the key name, for example `nav.about`.
- The middleware does not set the locale cookie. Add `<LocaleCookie>` to each locale page, as the README shows.
- `t()` works only on the server. The browser bundle does not contain the translations.
- v3 has no internal entry points `@mannisto/astro-i18n/detect/*`.

### New features

#### The default locale without a prefix

With `prefixDefaultLocale: false`, the default locale uses `/about`, and the other locales keep their prefix, for example `/fi/about`.

- It works in static, hybrid and server mode, and dev and the build give the same URLs.
- In static builds, the integration moves the default locale pages to the root of `dist`.
- The `/en/...` URLs give a 404.
- The build stops with an error if two pages get the same URL, for example `src/pages/about.astro` and `src/pages/[locale]/about.astro`.

#### Placeholder values in `t()`

```json
{
  "greeting": "Hello {{user}}"
}
```

```astro
<h1>{t("greeting", { user: "World" })}</h1>
```

A placeholder without a value stays in the text, and `t()` logs an error.

#### Other new features

- `Locale.url()`, `Locale.hreflang()` and the redirects follow the `trailingSlash` option of Astro.
- The Astro `base` option works in `Locale.url()`, the redirects, the rewrites and the components.
- With `prefixDefaultLocale: true`, `src/pages/index.astro` can replace the locale detection at `/`, for example with a language selector.
- The package exports the public types: `import type { LocaleConfig } from "@mannisto/astro-i18n"`.
- `Locale.switch()` logs an error for an unknown locale code, and does nothing.
- The error for invalid translation JSON shows the file name.

### Fixes

- The package works with the strict `node_modules` of pnpm. v3 has no runtime dependencies.
- Hybrid sites redirect paths without a locale prefix in production.
- All locale cookies use the same options: `path=/`, `SameSite=Lax`, one year.
- `t("constructor")` and other built-in object names give a missing key, not a JavaScript function.
- The startup warnings use the Astro logger.

### Tests

- The e2e tests run each rendering mode with and without a prefix for the default locale, and with the `base` option. Each site runs with `astro dev` and with a production build.
- CI runs the e2e tests on Astro 6 and on Astro 7.

## 2.0.0 (2026-06-08)

- Feature 36: Remove `mode` config and improve `Locale` API ([#37](https://github.com/eremannisto/astro-i18n/pull/37))
- Feat: Add `_image` to default ignore list ([#45](https://github.com/eremannisto/astro-i18n/pull/45))
- Release: v2.0.0 ([#46](https://github.com/eremannisto/astro-i18n/pull/46))

## 1.1.1 (2026-06-08)

- Bug 42: Static mode root redirect not written to `dist/` ([#43](https://github.com/eremannisto/astro-i18n/pull/43))

## 1.1.0 (2026-04-27)

- Feature 24: Add new optional `direction` parameter ([#29](https://github.com/eremannisto/astro-i18n/pull/29))
- Feature 25: `<LocaleCookie>` component ([#30](https://github.com/eremannisto/astro-i18n/pull/30))
- Feature 26: `<LocaleRedirect>` component ([#31](https://github.com/eremannisto/astro-i18n/pull/31))
- Feature 27: Rename `Locale.redirect` to `Locale.response` ([#32](https://github.com/eremannisto/astro-i18n/pull/32))
- Feature 33: `<LocaleHreflang>` component ([#34](https://github.com/eremannisto/astro-i18n/pull/34))
- Feature 17: Add Biome ([#35](https://github.com/eremannisto/astro-i18n/pull/35))

## 1.0.2 (2026-04-08)

- Bug 21: Translation Hot Reload ([#22](https://github.com/eremannisto/astro-i18n/pull/22))

## 1.0.1 (2026-03-15)

- Feature: Replace Biome and add Astro v6 support ([#19](https://github.com/eremannisto/astro-i18n/pull/19))

## 1.0.0 (2026-03-03)

- Feature: Add `Locale.hreflang` and `Locale.t` ([#16](https://github.com/eremannisto/astro-i18n/pull/16))
