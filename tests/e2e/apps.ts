// The fixture apps of the self-tests (tests/apps/): the one list that the Playwright config,
// prepare-app.mjs and CI read. Erasable TypeScript only: Node runs prepare-app.mjs, which imports
// this file, without a build.

export type App = 'react' | 'vue' | 'angular' | 'flutter' | 'compose'

export interface AppInfo {
  /** Source folder, relative to the repository root. */
  dir: string
  /** Build output that the static server serves, relative to the repository root. */
  out: string
  /** Port of the static server. */
  port: number
  /** The spec file of the app (`specs/<spec>.spec.ts`). Its own self-tests are in `self-tests/<app>/`. */
  spec: string
  /** Playwright devices the app runs in. */
  devices: readonly string[]
  /** The app also gets a `<app>-lightpanda` project (DOM apps only: Lightpanda has no canvas). */
  lightpanda: boolean
}

export const APPS: Record<App, AppInfo> = {
  react: { dir: 'tests/apps/react', out: 'tests/apps/react/dist', port: 4301, spec: 'web', devices: ['Desktop Chrome'], lightpanda: true },
  vue: { dir: 'tests/apps/vue', out: 'tests/apps/vue/dist', port: 4302, spec: 'web', devices: ['Desktop Chrome'], lightpanda: true },
  angular: {
    dir: 'tests/apps/angular',
    out: 'tests/apps/angular/dist/angular/browser',
    port: 4304,
    spec: 'web',
    devices: ['Desktop Chrome'],
    lightpanda: true,
  },
  flutter: { dir: 'tests/apps/flutter', out: 'tests/apps/flutter/build/web', port: 4303, spec: 'flutter', devices: ['Desktop Chrome'], lightpanda: false },
  compose: {
    dir: 'tests/apps/compose',
    out: 'tests/apps/compose/build/dist/wasmJs/productionExecutable',
    port: 4305,
    spec: 'compose',
    // Compose also runs in WebKit: its input and scroll helpers send real pointer, wheel and
    // keyboard events to the canvas, and each engine delivers them its own way. Firefox is opt-in
    // with E2E_COMPOSE_FIREFOX=1: in CI the app crashes at startup in headless Firefox (no WebGL
    // for Skiko), so Firefox is checked locally only.
    devices: ['Desktop Chrome', ...(process.env.E2E_COMPOSE_FIREFOX ? ['Desktop Firefox'] : []), 'Desktop Safari'],
    lightpanda: false,
  },
}

export const ALL_APPS = Object.keys(APPS) as App[]
export const LIGHTPANDA_APPS = ALL_APPS.filter((app) => APPS[app].lightpanda)

/**
 * The apps of a run: `E2E_APP` (one app or a comma list), else the Lightpanda apps when
 * `E2E_ENGINE=lightpanda`, else all apps.
 */
export function selectedApps(env: Record<string, string | undefined> = process.env): App[] {
  const listed = env.E2E_APP?.split(',').filter(Boolean) ?? []
  for (const app of listed) if (!(app in APPS)) throw new Error(`E2E_APP must be one of ${ALL_APPS.join(', ')}, not "${app}".`)
  if (listed.length > 0) return listed as App[]
  return env.E2E_ENGINE === 'lightpanda' ? LIGHTPANDA_APPS : ALL_APPS
}
