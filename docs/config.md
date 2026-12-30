# Config and app-ready hook

## Playwright config

```ts
import { devices } from '@playwright/test'
import { defineE2EConfig, quarantineGrepInvert } from '@yuraberez/playwright-e2e-kit/config'

const quarantine = quarantineGrepInvert()

export default defineE2EConfig({
  testDir: './e2e',
  use: { baseURL: 'https://localhost:4173' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] }, grepInvert: quarantine }],
})
```

`baseConfig()` defaults: Playwright collects only `specs/**/*.spec.ts` and `self-tests/**/*.test.ts`
and ignores `__tests__/`; fully parallel; `test.only` fails in CI; retries (see
[Flakes](conventions.md#flakes)); trace kept on failure; timezone
`UTC` and locale `en-US` pinned. Top-level keys of the app config replace the defaults; `use` is
merged key by key.

Retry options of `defineE2EConfig(config, options)` (CI only; local runs never retry):

| Option | Default | Meaning |
|---|---|---|
| `infraRetries` | `3` | Maximum retries of an infrastructure failure. `false` or `0`: retry any failure once and fail on a flaky test. |
| `extraInfraRetryPatterns` | `[]` | Regular expressions added to `INFRA_RETRY_PATTERNS`, matched against the error message. `NETWORK_RETRY_PATTERNS` (`Browser closed`, `net::ERR_CONNECTION_RESET`, `ECONNRESET`) is an opt-in set for this option. |

Node: Playwright 1.65 and later no longer test on Node 20. The kit keeps `engines.node >=20`, but
use Node 22 or later with Playwright 1.65+.

## App-ready hook

`BaseScreen.open()` returns after `page.goto`. A SPA or canvas app may not take input then. Set one
optional hook, `AppReady = (page: Page) => Promise<void>`. `open()` and `reload()` await it. With no
hook they do only `goto` / `reload`, so an app that sets nothing sees no change.

```ts
// fixtures/app.ts
import { mergeTests } from '@playwright/test'
import { appReadyTest, errorGuardTest } from '@yuraberez/playwright-e2e-kit'

export const test = mergeTests(appReadyTest, errorGuardTest())

// playwright.config.ts
import { nuxtReady } from '@yuraberez/playwright-e2e-kit'
import { defineE2EConfig } from '@yuraberez/playwright-e2e-kit/config'

export default defineE2EConfig({ testDir: './e2e' }, { appReady: nuxtReady })
```

Ready-made hooks (none is on by default): `domContentReady`, `nuxtReady` (Nuxt hydrated),
`angularReady` (Angular bootstrapped; every testability stable, or the `ng-version` root when the
app is zoneless), `angularBootstrapped` (the `ng-version` root is there, no stability wait).
A hook is an object with a `wait(page)` method, so `test.use({ appReady: angularReady })` takes it
as it is. Make your own with `defineAppReady(async (page, options) => { … })`: the result also has
`with(options)`, which gives the same hook with other options (`flutterReady.with({ timeout })`).
`appReadyTest` registers the hook for the whole browser context, so `BaseScreen.open()` waits for
it also on a page that the test opens itself (`context.newPage()`) and on a popup. A screen can
override `protected waitReady()`, or set `protected readonly defaultReady` for the case that no
hook is set (the Flutter and Compose screens do). A preset (`flutterConfig`, `composeConfig`) sets
`appReady` the same way, through the config `use`; one project of a shared config takes
`use: { ...flutterConfig.use }`.

Select the Angular hook:

| Hook | Waits for | Use it when |
|---|---|---|
| `angularReady` | Each testability is stable, or the `ng-version` root if the app has no testabilities. | The app becomes stable after each navigation. |
| `angularBootstrapped` | A root element has `ng-version`. The bootstrap runs the first change detection in the same task, so the template is rendered then. | The app is never stable: a SignalR or WebSocket connection, polling, an analytics SDK, or another long timer in the zone. Then each screen waits for its own content. |

If `open()` with `angularReady` waits until the timeout on a signed-in page, use `angularBootstrapped`.
Do not use `angularBootstrapped` for SSR or prerendered pages. The server markup already has
`ng-version` before the client bootstraps. Write your own hook for the hydration of the app.


## Timeouts for slow backends

Playwright has four separate time limits. A slow backend (a cold start, a database that wakes up, a
sign-in that calls a third-party service) needs the right one, not all of them.

| Limit | Default | What it covers | Where to set it |
|---|---|---|---|
| Test `timeout` | 30 s | The whole test, with its fixtures and hooks. | `timeout` in the config, `test.setTimeout()`, `test.slow()` |
| `expect.timeout` | 5 s | One web-first assertion (`toBeVisible`, `toHaveText`, …). | `expect: { timeout }` in the config, or `{ timeout }` on one call |
| `use.actionTimeout` | none | One action (`click`, `fill`, …). | `use: { actionTimeout }` |
| `use.navigationTimeout` | none | `goto`, `reload`, `waitForURL`. | `use: { navigationTimeout }` |

`baseConfig()` does not change any of them, so Playwright's defaults apply. Top-level keys of the
app config replace the defaults and `use` is merged key by key, so you set them like this:

```ts
export default defineE2EConfig({
  testDir: './e2e',
  timeout: 60_000, // the test, including its fixtures
  expect: { timeout: 10_000 }, // one assertion
  use: {
    baseURL: 'https://localhost:4173',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },
})
```

Rules that keep the suite fast and honest:

- **Raise the limit of the slow step only.** A slow sign-in or a first page load gets
  `{ timeout }` on that one `expect` or `test.slow()` on that one test. A high global
  `expect.timeout` makes every real failure slower to report.
- **A fixture counts against the test timeout** unless it has its own limit. Give a slow
  fixture (for example a sign-in at worker level) `{ scope: 'worker', timeout: 120_000 }`; then
  it does not use the budget of the first test.
- **The timeout of the application's own requests is a different setting.** The `timeout` of a
  `request` call, a `fetch` or an `AbortController` in the app, and the limits of a proxy or an
  API client in your data layer, are not changed by the Playwright limits above. If the app gives
  up after 10 s, a test timeout of 60 s does not help. Raise the app's timeout in the test
  environment (a build flag, an environment variable), or make the backend faster.
- **Do not use `waitForTimeout`.** The layer rules forbid it. Wait for a condition: a locator, a
  URL, a response.
- **App-ready waits have their own timeout** (`flutterReady.with({ timeout })`,
  `composeReady.with({ timeout })`). They also count against the test timeout.

## Traces and secrets

`baseConfig()` sets `trace: 'retain-on-failure'`. A Playwright trace (`trace.zip`) is a full
record of the test, and it is not redacted:

- every value passed to `fill()` and `type()` (passwords, one-time codes, tokens), also in the
  action log and in the DOM snapshots;
- request and response headers (`Authorization`, `Cookie`, `Set-Cookie`) and bodies of the API
  calls the page makes, including sign-in responses;
- screenshots, console messages and the source of the test.

The error guard and the kit's own messages do not print typed values, but the trace does. So:

- **Keep traces out of public CI artifacts.** Upload `playwright-report/` and the test output
  without `*.zip`, or keep the artifact private and short-lived (`retention-days`). The
  reusable Compose workflow already leaves traces out unless you set `upload-traces: true`
  (see [Compose MP web in CI](ci.md)).
- **Use test accounts and test secrets only.** Never put a production credential in a test. A
  trace of a failed run is then safe to share inside the team.
- **Turn the trace off for a sensitive test** with `test.use({ trace: 'off' })` at file or describe
  level, or set `trace: 'off'` in the project `use` for a whole suite that signs in with real
  secrets.
- **Rotate a secret that leaked** into a trace that was uploaded or shared.
