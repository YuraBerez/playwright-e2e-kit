# @yuraberez/playwright-e2e-kit

A project-agnostic kit for Playwright end-to-end suites. It gives a suite three layers (screens,
steps, specs) plus a data layer, and ESLint rules that enforce the layers. It also has a browser
error guard, an axe accessibility step, a cleanup registry and a base Playwright config.

The kit has no application code. Each application keeps its own screens, steps, specs, its
data-layer implementation, its targets and its credentials.

## Install

The kit is on npm. Install an exact version:

```bash
npm install --save-dev --save-exact @yuraberez/playwright-e2e-kit
```

The package contains the built output (`dist/`), so the install does not build anything and works
with `npm ci`. Each version is published by CI from its git tag, with npm provenance: npm shows the
commit and the workflow run that built it. Peer dependencies: `@playwright/test` (required), `@axe-core/playwright` (only for
`@yuraberez/playwright-e2e-kit/a11y`) and `eslint` (only for `@yuraberez/playwright-e2e-kit/eslint`).

The package also ships `src/` and the source maps (`dist/**/*.map`), so "Go to Definition" in an IDE and stack traces point to the `.ts` files.

**Update:** `npm install --save-dev --save-exact @yuraberez/playwright-e2e-kit@<version>`, then
commit `package.json` and `package-lock.json` together. A change that breaks a consumer gets a new
major version; read its section in `CHANGELOG.md` first.

**From 1.x (a git dependency):** remove `playwright-e2e-kit` from `package.json`, install
`@yuraberez/playwright-e2e-kit`, and change the imports from `'playwright-e2e-kit…'` to
`'@yuraberez/playwright-e2e-kit…'`. The other 2.0 changes are in `CHANGELOG.md`.

## Release

Releases come from git tags. CI publishes to npm with
[trusted publishing](https://docs.npmjs.com/trusted-publishers) (OIDC): no npm token is stored in
the repository.

1. Merge the release PR into `main`: `version` in `package.json` is the new version and
   `CHANGELOG.md` has its section. CI on `main` is green (see `docs/development.md`).
2. Tag the merge commit and push the tag:

   ```bash
   git checkout main && git pull
   git tag -a v2.0.0 -m "v2.0.0"
   git push origin v2.0.0
   ```

3. CI (`.github/workflows/ci.yml`) runs all its jobs on the tag. When they are green, the
   `publish` job checks that the tag is the version in `package.json` and runs `npm publish`.
   A red job stops the release: fix it on `main`, delete the tag, and tag again.

**Set up once** (before the first release; the trusted publisher needs a package that exists):

1. Sign in on the CLI: `npm login` (a sign-in on npmjs.com in the browser is not enough for the
   CLI).
2. Publish the first version by hand, from a clean clone of the tag:

   ```bash
   git clone https://github.com/YuraBerez/playwright-e2e-kit.git && cd playwright-e2e-kit
   git checkout v2.0.0
   npm ci                          # also builds dist/ (the prepare script)
   npm test
   npm publish --provenance=false  # provenance needs CI; the later versions have it
   ```

3. On npmjs.com, open the package, **Settings → Trusted publishing**, select **GitHub Actions**
   and enter: organization or user `YuraBerez`, repository `playwright-e2e-kit`, workflow
   filename `ci.yml`, environment `npm`.
4. In the same settings, set **Publishing access** to *Require two-factor authentication and
   disallow tokens*. Trusted publishing still works, and a stolen token cannot publish.

| Import | Contents |
|---|---|
| `@yuraberez/playwright-e2e-kit` | `BaseScreen`, `BaseComponent`, `BaseSteps`, `boxSteps`, `escapeRegExp`; the `test` parts to combine with `mergeTests()`: `appReadyTest`, `errorGuardTest`, `cleanupTest`, `resourceTest`, `workerResourceTest`, `sessionPerWorkerTest`; `ErrorGuard`, `CleanupRegistry`, `ResourceFactory`, `networkFault`, `deterministicUse`; app-ready: `AppReady`, `defineAppReady`, `setAppReady`, `getAppReady`, `domContentReady`, `nuxtReady`, `angularReady`, `angularBootstrapped` |
| `@yuraberez/playwright-e2e-kit/a11y` | `A11ySteps`, `A11yExclusion`, `withoutExclusions`, `formatViolations` |
| `@yuraberez/playwright-e2e-kit/config` | `defineE2EConfig`, `baseConfig`, `quarantineGrepInvert`, `INFRA_RETRY_PATTERNS`, `NETWORK_RETRY_PATTERNS` |
| `@yuraberez/playwright-e2e-kit/eslint` | `e2eLayerRules()` (flat config), `KIT_TAGS` |
| `@yuraberez/playwright-e2e-kit/flutter` | Flutter web only (opt-in; the main entry never imports it): `flutterConfig`, `flutterTest`, `flutterReady`, `enableFlutterSemantics`, `installFlutterFirstFrameListener`, `FlutterScreen`, `scrollUntilVisible`, `flutterType`, `flutterErrorAllowList` |
| `@yuraberez/playwright-e2e-kit/lightpanda` | Lightpanda for the tests that need no renderer (opt-in; no other entry imports it): `lightpandaProjects`, `selectEngine`, `lightpandaTest`, `withLightpanda`, `launchLightpanda`, `lightpandaExecutablePath`, `LIGHTPANDA_USER_AGENT`, `RENDER_REQUIRED_TAG` |
| `@yuraberez/playwright-e2e-kit/compose` | Compose Multiplatform web (wasmJs) only (opt-in; no other entry imports it): `composeConfig`, `composeTest`, `composeReady`, `composeTap`, `composeType`, `composeClear`, `composeReadText`, `composeScrollUntilVisible`, `ComposeScreen`, `composeErrorAllowList`, `diagnoseCompose` |

## Minimal example

```ts
// playwright.config.ts
import { defineE2EConfig } from '@yuraberez/playwright-e2e-kit/config'

export default defineE2EConfig({
  testDir: './e2e',
  use: { baseURL: 'https://localhost:4173' },
})
```

```ts
// e2e/screens/login.screen.ts
import { expect } from '@playwright/test'
import { BaseScreen } from '@yuraberez/playwright-e2e-kit'

export class LoginScreen extends BaseScreen {
  readonly path = '/login'
  private readonly emailInput = this.page.getByLabel('Email')
  private readonly submitButton = this.page.getByRole('button', { name: 'Sign in' })

  async signIn(email: string): Promise<void> {
    await this.emailInput.fill(email)
    await this.submitButton.click()
  }

  async verifyOpen(): Promise<void> {
    await expect(this.submitButton).toBeVisible()
  }
}
```

The layers, fixtures, error guard and the other parts are in the guides below.

## Documentation

| Guide | Contents |
|---|---|
| [docs/README.md](docs/README.md) | Index of all guides |
| [Layout and layers](docs/layers.md) | Directory layout, page objects, steps, specs |
| [Fixtures and data](docs/fixtures.md) | Resources, cleanup, worker-scoped data and sessions |
| [Error guard](docs/error-guard.md) | Browser errors that fail a test, allow lists |
| [Network faults](docs/network-fault.md) | `networkFault`: answer calls with errors |
| [Accessibility](docs/accessibility.md) | `A11ySteps`, exclusions |
| [Config](docs/config.md) | `defineE2EConfig`, app-ready hook, timeouts, traces and secrets |
| [Lightpanda](docs/lightpanda.md) | `@yuraberez/playwright-e2e-kit/lightpanda`: tests without a renderer, CI |
| [Flutter web](docs/flutter-web.md) | `@yuraberez/playwright-e2e-kit/flutter` |
| [Compose Multiplatform web](docs/compose-web.md) | `@yuraberez/playwright-e2e-kit/compose`, troubleshooting |
| [Compose MP web in CI](docs/ci.md) | Reusable GitHub Actions workflow |
| [Framework matrix](docs/framework-matrix.md) | What each framework gets by default |
| [Conventions](docs/conventions.md) | Flakes, determinism, tags, naming, tests, text matching |
| [ESLint rules](docs/eslint-rules.md) | `e2eLayerRules()` |
| [Development and release](docs/development.md) | Local commands, release checklist |

## License

MIT
