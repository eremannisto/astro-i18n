## 1. Code

- [x] 1.1 In `Paths.localize`, change backslashes to slashes and runs of slashes to one slash.
- [x] 1.2 In `Paths.localize`, split the pathname, the query and the hash, and change only the pathname.
- [x] 1.3 In `Locale.switch()`, keep `location.search` and `location.hash` when there is no path.

## 2. Tests

- [x] 2.1 Unit tests for `//host`, `///host`, `/\host`, `\\host`, `/fi//host` and `https://host`, with each trailingSlash value.
- [x] 2.2 Unit tests for a query, a hash, both, `/fi?x=1`, `/fi#top` and a query with slashes, with each trailingSlash value.
- [x] 2.3 Unit tests of `Locale.switch()` with a query and a hash, and with a path that starts with two slashes.
- [x] 2.4 Unit test of `Locale.hreflang()` with a path that starts with two slashes.

## 3. Check

- [x] 3.1 Run the unit, type, build and lint checks.
- [x] 3.2 Run the end-to-end and package tests.
