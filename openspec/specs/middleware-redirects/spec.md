# middleware-redirects Specification

## Purpose

Send a request for a path without a locale prefix to the correct locale page on sites that render on demand, and on all sites in dev when the default locale has no prefix. The capability covers the middleware, the injected routes, the 404 handling and the cache headers.

## Requirements

### Requirement: When the middleware and the routes run

The integration SHALL always add its middleware with the order `pre`. With an adapter or in dev, it SHALL inject the on-demand root route `/` when the site owns the root page. It SHALL inject the on-demand catch-all route `/[...i18nFallback]` with a prefix for each locale in these cases, and without the prefix in a build with an adapter. It SHALL read only the adapter for these conditions, not the `output` option.

#### Scenario: Static site with a prefix for each locale
- **WHEN** the site has no adapter, `output: "static"` and `prefixDefaultLocale: true`
- **THEN** the build adds the middleware and no on-demand route, and dev also injects `/` and `/[...i18nFallback]`

#### Scenario: Static site without a prefix for the default locale
- **WHEN** the site has no adapter and `prefixDefaultLocale: false`
- **THEN** the integration adds the middleware and no route

#### Scenario: Adapter with a prefix for each locale
- **WHEN** the site has an adapter and `prefixDefaultLocale: true`, in dev or in the build
- **THEN** the integration injects `/` and `/[...i18nFallback]` and adds the middleware

#### Scenario: Adapter without a prefix for the default locale in dev
- **WHEN** the site has an adapter, `prefixDefaultLocale: false` and the command is `dev`
- **THEN** the integration injects no route

#### Scenario: Server output without an adapter in dev
- **WHEN** the site has `output: "server"`, no adapter and `prefixDefaultLocale: true` in dev
- **THEN** the integration injects `/` and `/[...i18nFallback]` and adds the middleware

#### Scenario: Dev server of a static site
- **WHEN** a visitor with the cookie `locale=fi` opens `/about` in `astro dev` on a static site with `prefixDefaultLocale: true`
- **THEN** the server redirects to `/fi/about` with the status 302

### Requirement: Pass-through

The middleware SHALL pass a request through without a change when the page is prerendered and the Astro command is not `dev`, when the request is its own rewrite, or when the route is outside the `[locale]` folder. The routes `/404` and `/[...i18nFallback]` SHALL count as locale routes. The integration SHALL set the dev value from the Astro command, so an environment variable cannot change it.

#### Scenario: Prerendered page in production
- **WHEN** the request is for a prerendered page and the site does not run in dev
- **THEN** the middleware calls `next()` and changes nothing

#### Scenario: Route outside the locale folder
- **WHEN** the route pattern is `/privacy`
- **THEN** the middleware calls `next()`

#### Scenario: DEV variable in a build
- **WHEN** `astro build` runs with `DEV=1` in the environment on a static site with `prefixDefaultLocale: true`
- **THEN** `404.html` is the 404 page with the redirect script, not a redirect to `/en/404/`

### Requirement: Redirect to a locale with a prefix

When `prefixDefaultLocale` is true, the middleware SHALL answer a locale route request whose first path segment is not a locale code with a redirect. The status SHALL be 302 for GET and HEAD requests, and 307 for other methods. The target SHALL be the same path with the prefix of the detected locale, the Astro base, the trailingSlash rule and the original query.

#### Scenario: No cookie
- **WHEN** a visitor without a locale cookie opens `/about`
- **THEN** the response is a 302 to `/en/about`

#### Scenario: Cookie
- **WHEN** a visitor with the cookie `locale=fi` opens `/about`
- **THEN** the response is a 302 to `/fi/about`

#### Scenario: Unknown cookie value
- **WHEN** the cookie has the value `de` and `de` is not a locale
- **THEN** the response is a 302 to the default locale

#### Scenario: Query
- **WHEN** a visitor opens `/about?id=12`
- **THEN** the response is a 302 to `/en/about?id=12`

#### Scenario: Base
- **WHEN** the Astro base is `/docs` and a visitor opens `/docs/about`
- **THEN** the response is a 302 to `/docs/en/about`

#### Scenario: trailingSlash never
- **WHEN** `trailingSlash` is `never` and a visitor opens `/about/`
- **THEN** the response is a 302 to `/en/about`

#### Scenario: Unknown path
- **WHEN** a visitor opens `/banana`
- **THEN** the response is a 302 to `/en/banana`, which then gives the 404 page

#### Scenario: POST request
- **WHEN** a form sends a POST request to `/about`
- **THEN** the response is a 307 to `/en/about`, and the browser keeps the method and the body

### Requirement: Root detection route

When the site renders on demand and owns the root page, the route `/` SHALL answer with a 302 to the home page of the detected locale, with the original query. When the detection reads the cookie, the route SHALL store the locale in the cookie. With header detection, the route SHALL not store the default locale when no method found a locale.

#### Scenario: Root with a cookie
- **WHEN** a visitor with the cookie `locale=fi` opens `/`
- **THEN** the response is a 302 to `/fi/` and sets `locale=fi; Max-Age=31536000; Path=/; SameSite=Lax`

#### Scenario: Root without a match and with header detection
- **WHEN** the detection is `["cookie", "header"]` and the browser sends only `de-DE`
- **THEN** the response is a 302 to `/en/` and sets no cookie

#### Scenario: Header detection only
- **WHEN** the detection is `["header"]`
- **THEN** the route sets no cookie

#### Scenario: Query
- **WHEN** a visitor opens `/?a=1`
- **THEN** the response is a 302 to `/en/?a=1`

### Requirement: Cache headers of locale redirects

Each locale redirect from the middleware and from the root route SHALL have `Cache-Control: private, no-store`. It SHALL have a `Vary` header with `Cookie` for the cookie method and `Accept-Language` for the header method, in the order of the detection option.

#### Scenario: Cookie detection
- **WHEN** the detection is `["cookie"]`
- **THEN** the redirect has `Vary: Cookie` and `Cache-Control: private, no-store`

#### Scenario: Cookie and header detection
- **WHEN** the detection is `["cookie", "header"]`
- **THEN** the redirect has `Vary: Cookie, Accept-Language`

### Requirement: Rewrite to the default locale

When `prefixDefaultLocale` is false, the middleware SHALL render a locale route request without a locale prefix as the default locale page with `next(path)`, and SHALL keep the query. It SHALL not use `context.rewrite()`, because Astro does not run the Actions of a form after it. A rewrite that throws, or that gives a 404 without a body, SHALL give the 404 page. A 404 with a body SHALL stay as it is.

#### Scenario: Path without a prefix
- **WHEN** a visitor opens `/about?id=12`
- **THEN** the site renders `/en/about?id=12` with the status 200 and no redirect

#### Scenario: Page that answers with a 404
- **WHEN** an on-demand page answers `/restricted` with a 404
- **THEN** the site shows the 404 page with the status 404

#### Scenario: Form Action without a prefix
- **WHEN** a form on the on-demand page `/about` sends a POST request with `?_action=subscribe`
- **THEN** Astro runs the Action, and the page shows its result

### Requirement: 404 handling

The middleware SHALL show the 404 page with a rewrite to `/404` with the base, and SHALL give the status 404. When the site has no 404 page, the rewrite throws, or the rewrite gives a status of 500 or more, the middleware SHALL return an empty 404. A locale path that only the catch-all route matches SHALL give the 404 page.

#### Scenario: Only the catch-all route matches
- **WHEN** a visitor opens `/fi/banana` and only `/[...i18nFallback]` matches
- **THEN** the response is the 404 page with the status 404

#### Scenario: Prerendered 404 page
- **WHEN** the rewrite to `/404` throws, for example because the site has no 404 page
- **THEN** the response is an empty 404, and Astro serves its default 404 page

### Requirement: On-demand 404 page with an adapter

In a build with an adapter, the integration SHALL render the page `src/pages/404.*` in the Astro `srcDir` on demand, with the `astro:route:setup` hook. It SHALL set `prerender = false` also when the page exports `prerender = true`. In dev and without an adapter, the integration SHALL not change the 404 page.

#### Scenario: Static output with an adapter
- **WHEN** the site has `output: "static"`, an adapter and `src/pages/404.astro`, and the command is `build`
- **THEN** the 404 page renders on demand, and the build output has no `404.html`

#### Scenario: Empty 404 on Vercel and Netlify
- **WHEN** a visitor opens `/fi/old-page` on a site with the Vercel or the Netlify adapter
- **THEN** the response has the status 404 and the body of the 404 page

#### Scenario: Dev
- **WHEN** the site has an adapter and the command is `dev`
- **THEN** the integration does not change the 404 page

#### Scenario: No adapter
- **WHEN** the site has no adapter
- **THEN** the build output has a prerendered `404.html`

### Requirement: File paths without a prefix

When `prefixDefaultLocale` is true, the middleware SHALL not redirect a locale route request without a locale prefix when a file route matches its path. It SHALL show the 404 page with the status 404. A path with a dot that no file route matches SHALL get a redirect, and the target SHALL follow the rules of `Locale.url()`.

#### Scenario: Favicon
- **WHEN** a visitor opens `/favicon.ico`, the file is not in `public/` and no file route matches it
- **THEN** the response is a 302 to `/en/favicon.ico`, which then gives the 404 page

#### Scenario: File with a locale prefix
- **WHEN** a visitor opens `/fi/feed.xml`
- **THEN** the middleware calls `next()`

#### Scenario: File route with a slash
- **WHEN** the site has the endpoint `src/pages/rss.xml.ts` and a visitor opens `/rss.xml/`
- **THEN** the response is the 404 page with the status 404 and no `Location` header

#### Scenario: Page with a dot
- **WHEN** the site has `src/pages/[locale]/blog/v4.0.astro` and a visitor opens `/blog/v4.0`
- **THEN** the response is a 302 to `/en/blog/v4.0`

#### Scenario: Locale file without a prefix
- **WHEN** the site has `src/pages/[locale]/ere.pdf.ts` and a visitor opens `/ere.pdf/`
- **THEN** the response is a 302 to `/en/ere.pdf`, without a slash at the end

### Requirement: Slash redirect of a page with a dot

With `trailingSlash: "always"`, the middleware SHALL send a request for a path without the end slash, whose last segment has a dot, to the path with the slash when a page has that path. A page in `[locale]` SHALL count only after a locale code. Without a default locale prefix, the default locale page SHALL also count. A GET request SHALL get a 301, and other methods a 308. A file route SHALL never get this redirect.

#### Scenario: Page with a dot on a server
- **WHEN** a server site with `trailingSlash: "always"` has `src/pages/[locale]/blog/v4.0.astro`, and a GET request asks for `/fi/blog/v4.0?page=2`
- **THEN** the response is a 301 to `/fi/blog/v4.0/?page=2`

#### Scenario: Other method
- **WHEN** a POST request asks for `/fi/blog/v4.0`
- **THEN** the response is a 308 to `/fi/blog/v4.0/`

#### Scenario: Default locale without a prefix
- **WHEN** `prefixDefaultLocale` is false and a GET request asks for `/blog/v4.0`
- **THEN** the response is a 301 to `/blog/v4.0/`

#### Scenario: File route
- **WHEN** the site has `src/pages/[locale]/ere.pdf.ts` and a request asks for `/fi/ere.pdf`
- **THEN** the endpoint answers, without a redirect

#### Scenario: Path without a locale prefix
- **WHEN** `prefixDefaultLocale` is true and a GET request asks for `/ere.pdf` or `/blog/v4.0`
- **THEN** the response is one 302 to `/en/ere.pdf` or `/en/blog/v4.0/`
