import { defineConfig, type PlaywrightTestConfig } from '@playwright/test'
import type { AppReady } from './app-ready.js'
import { deterministicUse, type Determinism } from './determinism.js'

export interface E2EConfigOptions {
  /** CI mode. Default: `CI` is set in the environment. */
  ci?: boolean
  /** Tests with this tag are quarantined. Default `/@quarantine/`. */
  quarantineTag?: RegExp
  /** Run quarantined tests too. Default: `E2E_QUARANTINE=include`. */
  includeQuarantine?: boolean
  /** Timezone and locale pinned for every project. */
  determinism?: Partial<Determinism>
  /** App-ready hook, set as the `appReady` option in `use` (see `appReadyTest`). Default: none. A preset sets it. */
  appReady?: AppReady
  /**
   * CI retry policy. A number is the maximum retries of an infrastructure failure (default 3).
   * `false` or `0` turns the mode off: CI then retries any failure once and `failOnFlakyTests` is
   * on (the policy of kit 0.x).
   */
  infraRetries?: number | false
  /** Extra error-message patterns that count as an infrastructure failure, added to `INFRA_RETRY_PATTERNS`. */
  extraInfraRetryPatterns?: RegExp[]
}

/**
 * Error messages of browser and worker crashes. A test that fails with one of them is retried on CI
 * The app under test cannot cause these failures, so a retry does not hide an
 * app bug.
 */
export const INFRA_RETRY_PATTERNS: readonly RegExp[] = [
  /Target crashed/,
  /Page crashed/,
  /Target page, context or browser has been closed/,
  /worker process exited unexpectedly/,
  /net::ERR_NETWORK_CHANGED/,
]

/**
 * Opt-in patterns for dropped connections. They are not in the defaults, because the app under test
 * or its backend can cause them (for example a server that resets connections under load), and a
 * retry then turns a real bug into a green run. Add them with
 * `extraInfraRetryPatterns: NETWORK_RETRY_PATTERNS`.
 */
export const NETWORK_RETRY_PATTERNS: readonly RegExp[] = [
  /Browser closed/,
  /net::ERR_CONNECTION_RESET/,
  /ECONNRESET/,
]

/** `retries`, `failOnFlakyTests` and `retryStrategy` for the run mode. */
function retryPolicy(options: E2EConfigOptions, ci: boolean): Pick<PlaywrightTestConfig, 'retries' | 'failOnFlakyTests' | 'retryStrategy'> {
  if (!ci) return { retries: 0, failOnFlakyTests: false }
  const count = options.infraRetries === undefined ? 3 : options.infraRetries
  if (count === false || count <= 0) return { retries: 1, failOnFlakyTests: true }
  const patterns = [...INFRA_RETRY_PATTERNS, ...(options.extraInfraRetryPatterns ?? [])]
  return {
    retries: patterns.map((condition) => ({ count, condition })),
    failOnFlakyTests: false,
    retryStrategy: 'deferred',
  }
}

function isCi(options: E2EConfigOptions): boolean {
  return options.ci ?? !!process.env.CI
}

/**
 * The `grepInvert` that excludes quarantined tests, or `[]` when they are included. Add it to the
 * `grepInvert` of each project.
 */
export function quarantineGrepInvert(options: E2EConfigOptions = {}): RegExp[] {
  const include = options.includeQuarantine ?? process.env.E2E_QUARANTINE === 'include'
  return include ? [] : [options.quarantineTag ?? /@quarantine/]
}

/**
 * Defaults of the suite layout and run policy:
 * - explicit collection: Playwright owns `specs/**\/*.spec.ts` and `self-tests/**\/*.test.ts`;
 *   `__tests__/` holds unit tests of helpers and is ignored;
 * - fully parallel; `test.only` fails in CI;
 * - CI retries only infrastructure failures (`INFRA_RETRY_PATTERNS`), up to 3 times, deferred. An
 *   assertion failure or a timeout is red at once. A test that passes on an infrastructure retry
 *   is green and reported as flaky. Local runs do not retry;
 * - trace kept on failure; timezone and locale pinned.
 */
export function baseConfig(options: E2EConfigOptions = {}): PlaywrightTestConfig {
  const ci = isCi(options)
  return {
    testMatch: ['specs/**/*.spec.ts', 'self-tests/**/*.test.ts'],
    testIgnore: ['**/__tests__/**'],
    fullyParallel: true,
    forbidOnly: ci,
    ...retryPolicy(options, ci),
    workers: ci ? 2 : undefined,
    reporter: ci ? [['list'], ['html', { open: 'never' }]] : [['list']],
    use: {
      trace: 'retain-on-failure',
      ...deterministicUse(options.determinism),
      ...(options.appReady ? { appReady: options.appReady } : {}),
    },
  }
}

/**
 * `baseConfig()` plus the app's own config. Top-level keys of `config` replace the defaults;
 * `use` is merged key by key.
 */
export function defineE2EConfig(config: PlaywrightTestConfig, options: E2EConfigOptions = {}): PlaywrightTestConfig {
  const base = baseConfig(options)
  return defineConfig({ ...base, ...config, use: { ...base.use, ...config.use } })
}

/** A config preset of a canvas adapter (`flutterConfig`, `composeConfig`). */
export interface PresetConfig {
  (config?: PlaywrightTestConfig, options?: E2EConfigOptions): PlaywrightTestConfig
  /**
   * The `use` keys that the preset adds (`testIdAttribute`, `appReady`), for one project of a
   * config that also has other apps: `{ name: 'flutter', use: { ...flutterConfig.use, baseURL } }`.
   */
  readonly use: { testIdAttribute: string; appReady: AppReady }
}

/**
 * A config preset of a canvas adapter: `defineE2EConfig()` with the adapter's `testIdAttribute`
 * and app-ready hook. The app's `config.use` and `options` still win.
 */
export function presetConfig(testIdAttribute: string, appReady: AppReady): PresetConfig {
  const preset = (config: PlaywrightTestConfig = {}, options: E2EConfigOptions = {}): PlaywrightTestConfig =>
    defineE2EConfig({ ...config, use: { testIdAttribute, ...config.use } }, { appReady, ...options })
  return Object.assign(preset, { use: { testIdAttribute, appReady } })
}
