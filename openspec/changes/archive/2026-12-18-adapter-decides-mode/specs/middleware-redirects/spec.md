## MODIFIED Requirements

### Requirement: When the middleware and the routes run

The integration SHALL add its middleware with the order `pre` when the site has an adapter or when `prefixDefaultLocale` is false. It SHALL inject the on-demand root route `/` when the site has an adapter and owns the root page. It SHALL inject the on-demand catch-all route `/[...i18nFallback]` when the site has an adapter, in the build, and in dev when `prefixDefaultLocale` is true. The integration SHALL read only the adapter for these conditions, not the `output` option.

#### Scenario: Static site with a prefix for each locale
- **WHEN** the site has no adapter, `output: "static"` and `prefixDefaultLocale: true`
- **THEN** the integration adds no middleware and no route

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
- **THEN** the integration adds no middleware and no route
