## MODIFIED Requirements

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
