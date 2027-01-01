## 1. Code

- [x] 1.1 Add `Paths.isFile` and use it in `Paths.slash`.
- [x] 1.2 In the middleware, show the 404 page for a file path without a locale prefix.
- [x] 1.3 In the middleware, use 302 for GET and HEAD, and 307 for other methods.

## 2. Tests

- [x] 2.1 Unit tests of `Paths.isFile`, of the redirect status for each method, and of file paths.
- [x] 2.2 Build tests on the Node fixtures `hybrid/prefixed` and `server/prefixed`, in dev and in the build: file paths give the 404 page, POST and DELETE give 307, GET and HEAD give 302.

## 3. Check

- [x] 3.1 Run the unit, type, build and lint checks.
- [x] 3.2 Run the end-to-end and package tests.
