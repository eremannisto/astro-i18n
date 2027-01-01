## MODIFIED Requirements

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
