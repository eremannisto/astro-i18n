## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: 404 handling

The middleware SHALL show the 404 page with a rewrite to `/404` with the base, and SHALL give the status 404. When the site has no 404 page, the rewrite throws, or the rewrite gives a status of 500 or more, the middleware SHALL return an empty 404. A locale path that only the catch-all route matches SHALL give the 404 page.

#### Scenario: Only the catch-all route matches
- **WHEN** a visitor opens `/fi/banana` and only `/[...i18nFallback]` matches
- **THEN** the response is the 404 page with the status 404

#### Scenario: Prerendered 404 page
- **WHEN** the rewrite to `/404` throws, for example because the site has no 404 page
- **THEN** the response is an empty 404, and Astro serves its default 404 page
