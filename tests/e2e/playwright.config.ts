// Real-browser self-tests of the kit: the same suite runs against a React, a Vue, an Angular, a
// Flutter web and a Compose Multiplatform web (wasmJs) fixture app (tests/apps/, listed in
// apps.ts). `E2E_APP=react|vue|angular|flutter|compose` runs one app only (CI matrix), or a comma list.
//
// React, Vue and Angular use the kit's default config (no app-ready hook, default `data-testid`): this
// proves that the canvas adapters change nothing for them. Only the Flutter projects get
// `flutterConfig.use`, and only the Compose projects `composeConfig.use`.
//
// The DOM apps also get a `<app>-lightpanda` project (`lightpandaProjects()`): the tests tagged
// `@lightpanda` run there and nowhere else. `E2E_ENGINE=playwright` keeps only the rendering
// projects, `E2E_ENGINE=lightpanda` only the Lightpanda ones (`selectEngine()`, the two CI jobs).
import { devices, type PlaywrightTestConfig } from '@playwright/test'
import { defineE2EConfig } from '@yuraberez/playwright-e2e-kit/config'
import { composeConfig } from '@yuraberez/playwright-e2e-kit/compose'
import { flutterConfig } from '@yuraberez/playwright-e2e-kit/flutter'
import { lightpandaProjects, selectEngine } from '@yuraberez/playwright-e2e-kit/lightpanda'
import { APPS, selectedApps, type App } from './apps.js'

const apps = selectedApps()
const root = new URL('../..', import.meta.url).pathname
// `E2E_BASE_URL` (the reusable workflow .github/workflows/compose-e2e.yml): the app is already
// served there, so no web server is started. Run one project with it (`--project compose`).
const external = process.env.E2E_BASE_URL
const baseURL = (app: App) => external ?? `http://localhost:${APPS[app].port}`

// `E2E_PREBUILT=1` (CI) serves the build output of `node tests/e2e/prepare-app.mjs` as it is.
const prepare = (app: App) => (process.env.E2E_PREBUILT ? '' : `node tests/e2e/prepare-app.mjs ${app} && `)

const webServer: PlaywrightTestConfig['webServer'] = (external ? [] : apps).map((app) => ({
  command: `${prepare(app)}node tests/e2e/serve-static.mjs ${APPS[app].out} ${APPS[app].port}`,
  cwd: root,
  url: baseURL(app),
  reuseExistingServer: !process.env.CI,
  // The Flutter and Compose builds take a few minutes on a cold runner.
  timeout: 300_000,
  stdout: 'ignore',
  stderr: 'pipe',
}))

// What flutterConfig() / composeConfig() add to `use`, per project: the config is shared by all apps.
const PRESET_USE: Partial<Record<App, Record<string, unknown>>> = { flutter: flutterConfig.use, compose: composeConfig.use }
const SUFFIX: Record<string, string> = { 'Desktop Chrome': '', 'Desktop Firefox': '-firefox', 'Desktop Safari': '-webkit' }

// Each app runs its own spec, the shared self-tests (`self-tests/*.test.ts`) and its own ones
// (`self-tests/<app>/`). `self-tests/react/` holds the framework-agnostic core tests (sessions,
// network faults, retries) that need a browser and an origin but no particular framework: they
// run once, on the React app.
const testMatch = (app: App) => new RegExp(`/(specs/${APPS[app].spec}\\.spec|self-tests/(${app}/)?[^/]+\\.test)\\.ts$`)

export default defineE2EConfig({
  testDir: '.',
  // retry-fixture/ is a suite of its own (self-tests/react/retries.test.ts runs it).
  testIgnore: ['**/__tests__/**', 'retry-fixture/**'],
  outputDir: 'test-results',
  webServer,
  projects: selectEngine(
    apps.flatMap((app) =>
      APPS[app].devices.flatMap((device) => {
        const project = {
          name: `${app}${SUFFIX[device]}`,
          testMatch: testMatch(app),
          use: { ...devices[device], ...PRESET_USE[app], baseURL: baseURL(app) },
        }
        return APPS[app].lightpanda ? lightpandaProjects(project) : [project]
      }),
    ),
  ),
})
