# Changelog

All notable changes to this project are in this file. The format follows
Keep a Changelog, and the project follows Semantic Versioning. A change that breaks a consumer gets a new major version.

## [Unreleased]

## [2.0.1] - 2026-12-30

### Changed

- The first version that CI publishes to npm, with trusted publishing (OIDC) and npm provenance:
  npm shows the commit and the workflow run that built it. 2.0.0 was published by hand. The code
  is the same as in 2.0.0.

## [2.0.0] - 2026-12-30

### Breaking

- **The kit is on npm as `@yuraberez/playwright-e2e-kit`**, no longer a git dependency with a
  committed `dist/`. Install it with `npm install --save-dev --save-exact
  @yuraberez/playwright-e2e-kit`, remove `playwright-e2e-kit` from `package.json`, and change
  each import from `'playwright-e2e-kit…'` to `'@yuraberez/playwright-e2e-kit…'`. CI publishes
  each `v*` tag with trusted publishing and npm provenance.
- **Fixtures are `test` parts for `mergeTests()`.** The functions that gave fixture objects to
  spread into `test.extend({ … })` are removed. With a spread, the last key won, and an earlier
  override of the same built-in fixture (`context`, `storageState`, `playwright`) was lost without
  an error. Migration:

  | 1.x | 2.0 |
  |---|---|
  | `base.extend(appReadyFixture())` | `appReadyTest` |
  | `errorGuard: errorGuardFixture(o)` | `errorGuardTest(o)` |
  | `cleanup: cleanupFixture(o)` | `cleanupTest(o)` |
  | `user: resourceFixture(f)` | `resourceTest('user', f)` |
  | `catalog: workerResourceFixture(f)` | `workerResourceTest('catalog', f)` |
  | `...sessionPerWorker(o)` | `sessionPerWorkerTest(o)` |
  | `...flutterFixture()` | `flutterTest` |
  | `...composeFixture()` | `composeTest` |
  | `...lightpandaFixture(o)` | `lightpandaTest(o)` |

  `export const test = mergeTests(appReadyTest, errorGuardTest(), cleanupTest()).extend({ … })`.
- **An `AppReady` hook is an object with `wait(page)`**, not a function. `appReadyOption()` is
  removed: `test.use({ appReady: angularReady })` takes a hook as it is. Make your own with
  `defineAppReady(async (page, options) => …)`. `flutterReadyWith(o)` and `composeReadyWith(o)`
  are removed: use `flutterReady.with(o)` and `composeReady.with(o)`. A call `hook(page)` becomes
  `hook.wait(page)`.
- **A failed cleanup task fails the test.** The default of `cleanupTest({ onFailure })` is now
  `'throw'`: data that a test leaves behind made later tests depend on it. `'warn'` logs the
  failure and adds a `cleanup-failure` annotation to the report.
- **`@playwright/test` peer range is `>=1.66.0`** (was `>=1.50.0`, which CI did not test). The
  `playwrightVersion` option of `defineE2EConfig()` and the policy for Playwright before 1.66 are
  removed; `infraRetries: false` still gives one retry of any failure and `failOnFlakyTests`.
- **Smaller main entry.** No longer exported: `humanize`, `stepTitle`, `CSP_VIOLATION_SCRIPT`,
  `errorGuardsOf`, `formatErrors`, `isAllowed`, `isBenignAbort`, `isClientErrorEcho`,
  `formatCleanupFailures` and the fixture tuple types (`TestFixture`, `WorkerFixture`,
  `TestOption`, `WorkerOption`, `Use`, `NoDeps`).
- `playwright-e2e-kit/compose` no longer exports the generic `scrollUntilVisible` (it is the
  Flutter one): use `composeScrollUntilVisible`.
- `BaseSteps` wraps only `async` methods whose name does not start with `_` in a step. A
  synchronous helper now keeps its return value (it gave a `Promise` before).
- `lightpanda: true` together with `connectOptions` fails with an error. Before, the tests ran in
  the remote browser and not in Lightpanda, without a sign.
- The layer rules of `e2eLayerRules()` are stricter: a copy of the page in a variable
  (`const p = this.page`, `locator.page()`) is not allowed anywhere under the root, and steps may
  not use `page.mouse`/`keyboard`/`touchscreen`.

### Added

- `appReadyTest` registers the app-ready hook for the whole browser context:
  `BaseScreen.open()` waits for it also on `context.newPage()` and on a popup.
  `setAppReady()` takes a page or a context.
- `BaseScreen.defaultReady`: the hook for the case that no hook is set.
- `FlutterScreen.verifySemanticsOn()` and `ComposeScreen.verifyA11yTreeOn()`, so a screen does
  not need the `locator` that the layer rules forbid.
- `flutterConfig.use` and `composeConfig.use`, for one project of a config that has other apps.
- `ErrorGuardOptions.settleTimeout` (default 500 ms): at teardown the guard waits for the requests
  in flight before the check.
- `escapeRegExp` in the main entry.

### Fixed

- The error guard result no longer depends on how fast a test ends (a fire-and-forget request
  that failed just after the last `expect`).
- `networkFault` with a status below 500 no longer registers an expected console error that never
  comes.
- `launchLightpanda()` starts again on another port when the port was taken between the check and
  the start, and no longer takes the Lightpanda of another worker for its own. A watchdog stops
  the Lightpanda process when the worker is killed (`SIGKILL`).
- `focusField()` of the Compose input reads the field in one round trip.

### Internal

- The tests are in `tests/`: `tests/unit/` (vitest), `tests/apps/` (the fixture apps) and
  `tests/e2e/` (the Playwright suite). The list of the fixture apps is in one file,
  `tests/e2e/apps.ts`; the e2e static server is the one of `compose-e2e.yml`.
- The kit's own e2e suite follows `e2eLayerRules()`; ESLint checks it.
- `dist/` is not in git: `npm ci` builds it (the `prepare` script), and `check:dist` is removed.
- CI runs the unit tests and the React e2e also on the latest Playwright, and a unit test checks
  the part of Playwright's `browser` fixture that `lightpandaTest()` depends on.
- Shared code of the Flutter and Compose adapters is in one place (timeouts, scroll helpers,
  config presets, the screen wait).

## [1.0.0] - 2026-12-13

### Breaking

- CI behavior with Playwright 1.66 or later changes without a config edit. `baseConfig()` /
  `defineE2EConfig()` no longer retry every failure once. They retry only a browser or worker
  crash (`INFRA_RETRY_PATTERNS`), up to 3 times, with `retryStrategy: 'deferred'`. Two results
  differ from 0.x:
  - A test that passes only on an infrastructure retry is now green (reported as flaky), because
    `failOnFlakyTests` is off. Before, the run was red.
  - A flaky assertion failure or timeout gets no retry and is red at once. Before, it got one retry.
  A host that gates merges on the old result must set `infraRetries: false`. That keeps the old
  policy on 1.66+: one retry of any failure and `failOnFlakyTests`. Playwright older than 1.66 and
  local runs (no retries) do not change.

### Changed

- Dev dependency `@playwright/test` is 1.66. The peer range `>=1.50.0` and `engines.node >=20`
  do not change; Playwright 1.65+ no longer tests on Node 20.

### Added

- Options `infraRetries` and `extraInfraRetryPatterns`, and the exports `INFRA_RETRY_PATTERNS`
  (`Target crashed`, `Page crashed`, `Target page, context or browser has been closed`,
  `worker process exited unexpectedly`, `net::ERR_NETWORK_CHANGED`) and `NETWORK_RETRY_PATTERNS`
  (`Browser closed`, `net::ERR_CONNECTION_RESET`, `ECONNRESET`). The second set is opt-in with
  `extraInfraRetryPatterns`, because the app under test can cause those errors.
- Self-test of the retry policy (`e2e/self-tests/react/retries.test.ts`).

## [0.4.0] - 2026-11-27

Additive at run time: apps that do not import `playwright-e2e-kit/lightpanda` or use
`angularBootstrapped` see no change. Lint: `e2eLayerRules()` now reports a tag that it does not
know. If your suite has its own tags, add them with `e2eLayerRules({ tags: [...] })`.

### Added

- `playwright-e2e-kit/lightpanda` (opt-in entry point, no new dependency): runs the tests tagged
  `@lightpanda` in the Lightpanda headless browser, and all other tests in the rendering browser.
  `lightpandaProjects(project)` splits a project in two by tag, and `selectEngine(projects)` keeps
  the projects of `E2E_ENGINE=playwright|lightpanda` (#40). `lightpandaFixture()` overrides the
  `playwright` worker fixture: `chromium.launch()` starts one `lightpanda serve` process for each
  worker and connects over CDP. Playwright's own `browser` fixture stays, so the kit does not copy
  it (#40).
  A `@critical` test fails in Lightpanda. `launchLightpanda()` starts a process by itself (#38).
- CI: the job `e2e (lightpanda)` runs the `@lightpanda` self-tests of React, Vue and Angular in a
  pinned Lightpanda release (SHA-256 examined), in parallel with the Playwright jobs.
  `E2E_ENGINE=playwright|lightpanda` selects the projects, and `E2E_APP` takes a comma list (#38).

- `angularBootstrapped`: an app-ready hook that waits until the `ng-version` root is there, not
  until the app is stable. Use it for an Angular app that never becomes stable (a SignalR
  connection, polling, an analytics SDK), where `angularReady` waits until the timeout (#37).

- `e2eLayerRules()` reports a `tag` that is not in `KIT_TAGS` (`@critical`, `@smoke`, `@a11y`,
  `@quarantine`, `@lightpanda`) or in the new `tags` option. A typo no longer sends a test to the
  wrong project or lets a `grep` drop it (#40).
- Types for fixture tuples: `TestFixture`, `WorkerFixture`, `TestOption`, `WorkerOption`, `Use`,
  `NoDeps`. The kit fixtures use them instead of casts (#40).

### Documentation

- `docs/config.md`: a table that tells when to use `angularReady` and when `angularBootstrapped` (#37).
- `docs/lightpanda.md`: install, config, the tests to tag and the tests not to tag (layout,
  accessibility, CORS and CSP, a second context, canvas apps), CI and license (#38).

## [0.3.0] - 2026-11-10

Additive: apps that do not use the new helpers see no change.

### Documentation

- README is short now (install, import table, minimal example, links). The reference moved to
  `docs/` with an index in `docs/README.md`: layers, fixtures, error guard, network faults,
  accessibility, config, Flutter web, Compose web, CI, framework matrix, conventions, ESLint
  rules, development. Text is moved, not rewritten (#29).
- New guidance: timeouts for slow backends (test, `expect`, action, navigation, and the app's own
  request timeouts), traces that keep `fill()` values and API bodies (keep them out of CI
  artifacts), and `escapeRegExp` with `\b` next to non-ASCII letters (use lookarounds) (#29).

### Added

- `composeScrollUntilVisible`: the end of a list needs two still steps in a row (a lazy list may load
  more items first), and a wheel step is capped at 90% of the scrollable, like a drag step (#19).
- `AllowedError.kind` (and `ExpectedError.kind`) accepts a list of kinds: one allow-list entry
  covers each listed kind. A single kind works as before (#27).
- `workerResourceFixture(factory)`: `resourceFixture` with `scope: 'worker'`, destroyed at worker
  teardown. `sessionPerWorker({ signIn, saveAfterEachTest, indexedDB })`: signs in once per worker
  (`workerSession` worker fixture) and gives the state to each test's `storageState`; with
  `saveAfterEachTest`, each test saves the latest state back for the next test of the worker.
  README "Worker-scoped data and sessions" explains why one shared `storageState` breaks apps
  that rotate refresh tokens (#24).
- `flutterType(locator, text, { timeout, attempts })` in `playwright-e2e-kit/flutter` and
  `FlutterScreen.typeText()`: focus, two animation frames, fill, then confirm the value through
  the semantics node (fill again if Flutter dropped it). Works on the text field or on the
  `Semantics(identifier:)` node that wraps it. README Flutter "8. Text fields" (#25).
- `networkFault(page, { url, status, times, method, body, headers, cors, reason })`: answers the
  next N matching calls with a status, adds CORS headers and answers the preflight (default on),
  and tells the error guard that the faulted responses are expected. `ErrorGuard.expect()`
  (expected errors at run time, optional `times`), `errorGuardsOf(context)` and the public
  `ErrorGuard.minStatus` support it. README "Network faults" (#26).
- Init scripts of the kit (CSP violation listener, Flutter first-frame listener) are wrapped in
  `try/catch`, so they cannot throw in `about:blank` or sandboxed frames. A real-browser e2e self-test
  covers it. README: how the error guard and the axe step treat third-party iframes, with
  examples to exclude a frame (#28).
- `e2eLayerRules({ unusedVars })` (opt-in): sets the named unused-variable rule to `error` with
  `argsIgnorePattern: '^_'` for files under the root, so `{ browserName: _browserName }` passes.
  Also exports `UNDERSCORE_ARGS_OPTIONS` (#30).
- Reusable workflow `.github/workflows/compose-e2e.yml` (`workflow_call`) for Compose
  Multiplatform web e2e tests: JDK 21 and Gradle cache, `wasmJsBrowserDistribution` with a
  separate Gradle root (`gradle-dir`) and web module (`app-dir`), a static server with a base path
  (index.html fallback for navigations only; fails clearly when the port is taken), Playwright
  browsers cache, report upload without traces by default.
  GitHub-hosted runners and self-hosted macOS runners. The kit's `e2e (compose)` CI job uses it.
  README "Compose MP web in CI" (#21).
- `diagnoseCompose(page)` in `playwright-e2e-kit/compose`: a11y root present or empty, node count,
  node ids (test tags), nodes without an accessible name, `pointer-events`, and hints. A
  `composeReady` timeout adds its summary to the error and attaches it as
  `compose-diagnosis.json`. README "Troubleshooting" table (#22).
- `composeScrollUntilVisible(locator, { within, axis, step, maxSteps, mode, settleTimeout })` in
  `playwright-e2e-kit/compose`, also behind `ComposeScreen.scrollUntilVisible()`: `y` or `x` axis
  (`LazyColumn`, `LazyRow`, nested lists), a negative `step` scrolls back, `mode: 'drag'` drags a
  touch pointer for apps that ignore the wheel, and it stops with a clear error when the list
  does not move any more (its end). The old `maxSwipes` / `direction` options still work. The
  shared `scrollUntilVisible` export of `/compose` and `/flutter` does not change (#19).
- Text input in `playwright-e2e-kit/compose`: `composeType` gets `expected` (waits until a masked
  field shows the formatted value), `submit` (Enter after the text, for an IME action) and
  `password` (no read-back, no value in errors; set on its own for `KeyboardType.Password`); a
  newline in a single-line field and `submit` on a multiline field throw. New `composeClear`
  (with `expected` for a mask template) and `composeReadText` (lines joined with `\n`), and
  `ComposeScreen.clearText()` / `readText()` (#20).
- The Compose fixture app gets `/lists` (a 200-item `LazyColumn`, a `LazyRow`, a `LazyColumn` of
  `LazyRow`s) and `/fields` (masked phone, password, multiline and search fields). The Compose
  e2e projects run in Chromium and WebKit in CI, and in Firefox locally with `E2E_COMPOSE_FIREFOX=1` (#19, #20).

## [0.2.0] - 2026-11-10

Minor release: every change is additive, so React, Vue, Nuxt and Angular apps see no change.

### Added

- App-ready hook for `BaseScreen.open()` / `reload()`: `AppReady`, `appReadyFixture`,
  `appReadyOption`, `domContentReady`, `nuxtReady` (#1).
- Opt-in `playwright-e2e-kit/flutter` entry: `flutterConfig`, `flutterFixture`, `flutterReady`,
  `enableFlutterSemantics`, `installFlutterFirstFrameListener` (#2), `FlutterScreen`,
  `scrollUntilVisible` (#3).
- Accessibility exclusions that match by `attribute` or `selectorPattern`, the `axe-report.json`
  attachment on failure, and the opt-in `flutterErrorAllowList` (#4).
- Real-browser self-tests on React, Vue, Angular and Flutter web fixture apps in CI, and the
  `angularReady` app-ready helper in the main entry (waits for `getAllAngularTestabilities()` to be
  stable, else for the root `ng-version` attribute; works for zoneless apps) (#5).
- README: Flutter web guide, framework matrix (React / Vue / Nuxt / Angular / Flutter web / Kotlin
  web), and typed doc examples in `test/doc-examples/` that `npm run type-check` compiles (#6).
- Opt-in `playwright-e2e-kit/compose` entry for Compose Multiplatform web (wasmJs, canvas):
  `composeConfig` (`testIdAttribute: 'id'`, because `Modifier.testTag` becomes the DOM `id`),
  `composeFixture`, `composeReady` (first node of the `#cmp_a11y_root` tree), `ComposeScreen`,
  `composeTap` / `composeType` (the canvas intercepts pointer events; `fill()` works in Chromium
  only), `composeErrorAllowList` (WebKit WebGL debug-info console error). `scrollUntilVisible`
  moves to a shared module; the `playwright-e2e-kit/flutter` export does not change (#10).
- Compose Multiplatform web (wasmJs) fixture app (`test/fixtures-apps/compose/`, Gradle wrapper,
  pinned Kotlin 2.3.21 / Compose 1.12.2 / Gradle 8.14.6) in the real-browser suite, with
  `composeConfig`, `ComposeScreen` and `composeErrorAllowList`, and a `compose` job in the CI e2e
  matrix (JDK 21). The release checklist needs all five e2e jobs green (#11).

### Changed

- Internal layout only: `src/` and `dist/` are split into `core/`, `canvas/`, `flutter/` and
  `compose/`, with no API change (#16).
- Sources and source/declaration maps ship with the package, so "Go to Definition" and stack
  traces point to the `.ts` files (#16).

### Fixed (found by the real-browser suite, before any release)

- A hook given as the `appReady` option (fixture default, `test.use`, config `use`) was called by
  Playwright as a fixture function. `appReadyOption(hook)` wraps it; `defineE2EConfig`,
  `flutterConfig` and `flutterFixture` use it (#5).
- An `attribute` a11y exclusion never matched a node that axe targets by its `id` (every Flutter
  semantics node); the element's opening tag is now checked too (#5).
- An a11y exclusion never matched a node inside a shadow root (every Compose Multiplatform web
  node): axe gives its target as a nested array. `selector` and `selectorPattern` now also match
  each part of it; the joined form matches as before (#11).
- `check:no-product-refs` skips the URL check for the generated Gradle wrapper files and
  `yarn.lock` files, as for the other lockfiles; they still get the deny-list check (#11).

## [0.1.0]

- First release: layered screens, steps and specs, boxed `test.step` phases, browser error guard,
  axe accessibility step, data-layer cleanup, base Playwright config and ESLint layer rules.
