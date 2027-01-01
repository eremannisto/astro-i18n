## Why

The review of version 4 found API parts that are hard to use or easy to use incorrectly. A site must add two components by hand for the cookie and the static redirects. A canonical link of the default locale has the wrong path in a static build without a prefix. Some names do not agree with the rest of the API, and the cookie has no `Secure` flag on HTTPS.

## What Changes

- **BREAKING** The `cookie: { name?, maxAge? }` option replaces `cookieName`. `Config.validate` gives a migration error for `cookieName`. The cookie is `Secure` on HTTPS. The site sets the cookie only when it has an effect: `prefixDefaultLocale` is true and the detection reads the cookie.
- **BREAKING** Remove `LocaleCookie`. When the cookie has an effect, the integration adds an inline script to the head of each page with `injectScript("head-inline")`.
- **BREAKING** Remove `LocaleRedirect`. A static build with a prefix for each locale adds the redirect script to `404.html`. The integration injects a minimal 404 page when the site has none. In dev, the middleware and the on-demand routes redirect a static site.
- `Locale.use()` gives the `path` field: the public path of the page, for a canonical link.
- **BREAKING** `Locale.url()` throws for an unknown code. `Locale.switch()` also throws, before it changes the cookie.
- The `site` parameter of `Locale.hreflang()` is optional. The default is the Astro `site` option. Without a site, the function throws a clear error. `LocaleHreflang` has no required props.
- **BREAKING** The sitemap entry exports the `Sitemap` namespace with `Sitemap.serialize()` in place of `serialize()`.
- **BREAKING** The middleware and the root route move to `./internal/middleware` and `./internal/detect`. The package has no `typesVersions`.
- The parameter of `Locale.url()`, `Locale.switch()` and `Locale.get()` is `code`.

## Capabilities

### New Capabilities

### Modified Capabilities

- `language-cookie`: the `cookie` option, the cookie script, `Secure`, and the cookie only when it has an effect.
- `static-redirects`: the build adds the redirect script to the 404 page, and injects a 404 page.
- `middleware-redirects`: the middleware always runs, and dev redirects a static site on the server.
- `locale-api`: the `path` field of `Locale.use()`.
- `routing`: `Locale.url()` throws for an unknown code.
- `hreflang`: the optional `site`, and the component without required props.
- `sitemap`: the `Sitemap.serialize()` namespace.
- `configuration-validation`: the `cookie` option and its checks.
- `client-entry`: the switcher and the cookie option.

## Impact

- Code: `src/index.ts`, `src/types.ts`, `src/lib/config.ts`, `src/lib/locale.ts`, `src/lib/client.ts`, `src/lib/script.ts`, `src/lib/output.ts`, `src/lib/sitemap.ts`, `src/lib/vite.ts`, `src/lib/detection.ts`, `src/routes/detect.ts`, `src/routes/not-found.astro`, `src/components/*`, `package.json`, `tsdown.config.ts`, `env.d.ts`.
- Tests: unit, build, e2e and package tests, and the fixtures.
- Docs (not in this repo): the components, configuration, locale, redirects, SEO, language switcher, hosting and migration pages.
