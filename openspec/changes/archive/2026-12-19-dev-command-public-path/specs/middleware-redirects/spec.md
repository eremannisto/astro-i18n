## MODIFIED Requirements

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
