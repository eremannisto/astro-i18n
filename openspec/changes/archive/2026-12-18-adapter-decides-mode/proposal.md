## Why

In Astro 7, an adapter makes a server build. The `output` option only sets the default `prerender` value of a page. A build with `output: "server"` and no adapter stops with the Astro error `NoAdapterInstalled`. So `output: "server"` gives no extra information. A real build with Astro 7.5.1 and `@astrojs/node` showed that `output: "static"` with an adapter and `output: "server"` with `prerender = true` on all pages give the same files and the same responses.

## What Changes

- **BREAKING**: Only the adapter decides that the integration adds the on-demand routes and the server redirects. The integration does not read `output`.
- In dev, a site with `output: "server"` and no adapter acts as a static site. Its build stops with the Astro error, as before.
- Remove the test and the fixture for `output: "server"` without an adapter.

## Capabilities

### New Capabilities

### Modified Capabilities

- `middleware-redirects`: the condition for the middleware and the routes uses the adapter only.

## Impact

- `src/index.ts`: the mode check.
- `tests/build/server-without-adapter.test.ts` and `tests/fixtures/cli/server-without-adapter`: removed.
- Docs: the Hosting page already describes the adapter as the only switch.
