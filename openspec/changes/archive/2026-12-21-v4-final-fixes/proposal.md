## Why

Version 4 has breaking changes, so the version must be 4.0.0. Four open items of the review need a fix before the release:

- With `translations.strict`, `t("hello", values)` does not check the placeholder values. An addition later is a breaking change.
- With `build.format: "preserve"` and `trailingSlash: "ignore"`, `path` of `Locale.use()` ends in a slash also for a page that Astro writes as `about.html`.
- In dev, the hreflang links of a prerendered page keep the slash form of the request. The build gives the form of the build output.
- With `trailingSlash: "always"` on a server, Astro 7.5.1 does not redirect `/fi/blog/v4.0` to `/fi/blog/v4.0/`, because the last segment has a dot. The router matches the page only with the slash, so the result is a 404.

## What Changes

- The version in `package.json` is `4.0.0`.
- With the strict option, the generated types have the placeholder names of each key. `t()` needs each placeholder of the key, and a value with another name is a type error. A plural group needs a `count` that is a number.
- The integration keeps the page routes from `astro:routes:resolved`: the regular expression, the render time, the index flag and the shared flag. The shared flag replaces the separate list of the shared routes. The browser does not get the page routes.
- `path` of `Locale.use()` with `ignore` and `preserve`: a slash for an index page, and no slash for another prerendered page.
- `Locale.hreflang()` gives a prerendered page the links in the form of its build output, also in dev.
- The middleware sends a page path with a dot and without the slash to the path with the slash, with `trailingSlash: "always"`. A GET request gets a 301, and other methods get a 308. A file route never gets the redirect.

## Capabilities

### New Capabilities

### Modified Capabilities

- `types`: typed placeholder values.
- `locale-api`: the public path with `build.format: "preserve"`.
- `hreflang`: the form of the links in dev.
- `middleware-redirects`: the slash redirect of a page with a dot.

## Impact

- Code: `package.json`, `src/constants.ts`, `src/types.ts`, `src/index.ts`, `src/middleware.ts`, `src/lib/{config,declarations,hreflang,locale,paths,vite}.ts`.
- Tests: unit tests, type tests, the package test, and the build tests `slash-redirect`, `path`, `modes` and `client-scripts`. New fixtures `slash/server-always`, `slash/hybrid-always` and `slash/static-preserve`.
- Docs (not in this repo): typed values, `preserve`, the hreflang form in dev, the slash redirect, and the island cache note.
- Not changed: a locale prop for server islands. Astro encrypts the island props with a random value for each render, so each island URL belongs to one page render, and a URL cache cannot mix the locales.
