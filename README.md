# Playwright API Testing Framework

## Overview

A maintainable Playwright API testing framework for [DummyJSON](https://dummyjson.com) built with TypeScript. Covers auth, products, users, carts, and todos with a layered architecture that separates test intent from HTTP mechanics.

## Architecture

```
tests -> fixtures -> api clients -> Playwright APIRequestContext
tests -> validators -> response assertions
tests -> data/utils -> reusable input and helper logic
```

- **`api/`** — typed resource clients (one file per resource)
- **`fixtures/`** — Playwright fixture that injects clients into tests
- **`validators/`** — shared response shape and status assertions
- **`types/`** — TypeScript contracts for all DummyJSON request/response objects
- **`data/`** — JSON test data (IDs, payloads, search terms)
- **`utils/`** — pure helper functions (sorting check, name generation, date validation)

## Prerequisites

- Node.js 18+
- npm 9+

## Setup

```bash
npm install
cp .env.example .env
```

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `BASE_URL` | `https://dummyjson.com` | API base URL |
| `AUTH_USERNAME` | `emilys` | Login username |
| `AUTH_PASSWORD` | `emilyspass` | Login password |
| `DEFAULT_TIMEOUT` | `30000` | Test timeout (ms) |
| `ASSERTION_TIMEOUT` | `10000` | Assertion timeout (ms) |

## Running Tests

```bash
# All tests
npm test

# Smoke tests only
npm run test:smoke

# By tag
npm run test:regression
npm run test:security

# By resource
npm run test:auth
npm run test:products
npm run test:users
npm run test:carts
npm run test:todos

# Single worker (debug mode)
npm run test:debug

# Type check without running tests
npm run typecheck
```

## Reports

```bash
npm run report
```

HTML report opens from `reports/html`. JSON results are at `reports/results.json`.

## Test Tags

| Tag | Purpose |
|---|---|
| `@smoke` | Critical happy paths — run on every PR |
| `@regression` | Full coverage including edge cases |
| `@security` | Auth and data exposure checks |

## Adding a New Resource

1. Add types to `types/api.types.ts`.
2. Create `api/<resource>.client.ts` extending `BaseClient`.
3. Add the client fixture to `fixtures/api.fixture.ts`.
4. Add shape and list validators to `validators/response.validator.ts`.
5. Add test data to `data/<resource>.json`.
6. Create tests in `tests/<resource>/<resource>.spec.ts`.

## DummyJSON Limitations

DummyJSON POST, PUT, PATCH, and DELETE endpoints simulate mutations. They return a response as if the operation happened, but data is not persisted. Tests must not create a record and then expect a later GET to find that record.

## Troubleshooting

**typecheck fails with "Cannot find module"** — path aliases require `tsconfig.json` paths to match the file locations exactly. Verify `baseUrl` is `.` and `paths` entries point to existing directories.

**Tests fail with 401** — DummyJSON tokens expire. The framework re-authenticates per test so this should be rare; check that `AUTH_USERNAME` and `AUTH_PASSWORD` in `.env` are valid DummyJSON credentials.

**Flaky random-endpoint tests** — `/todos/random` returns different items each run. Tests assert shape only, not specific IDs or content. If a test is unexpectedly brittle, verify it does not assert on `.id` or `.todo` content.
