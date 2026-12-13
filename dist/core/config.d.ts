import { type PlaywrightTestConfig } from '@playwright/test';
import { type AppReady } from './app-ready.js';
import { type Determinism } from './determinism.js';
export interface E2EConfigOptions {
    /** CI mode. Default: `CI` is set in the environment. */
    ci?: boolean;
    /** Tests with this tag are quarantined. Default `/@quarantine/`. */
    quarantineTag?: RegExp;
    /** Run quarantined tests too. Default: `E2E_QUARANTINE=include`. */
    includeQuarantine?: boolean;
    /** Timezone and locale pinned for every project. */
    determinism?: Partial<Determinism>;
    /**
     * App-ready hook, set as the `appReady` option in `use` (wrapped with `appReadyOption`, because
     * Playwright calls a bare function in `use` as a fixture). Default: none. A preset sets it.
     */
    appReady?: AppReady;
    /**
     * CI retry policy for Playwright 1.66 and later. A number is the maximum retries of an
     * infrastructure failure (default 3). `false` or `0` turns the mode off: CI then retries any
     * failure once and `failOnFlakyTests` is on, as before 1.66. Ignored on Playwright older than 1.66.
     */
    infraRetries?: number | false;
    /** Extra error-message patterns that count as an infrastructure failure, added to `INFRA_RETRY_PATTERNS`. */
    extraInfraRetryPatterns?: RegExp[];
    /** Playwright version to assume. Default: the installed `@playwright/test`. For tests of the config. */
    playwrightVersion?: string;
}
/**
 * Error messages of browser and worker crashes. A test that fails with one of them is retried on CI
 * (Playwright 1.66+). The app under test cannot cause these failures, so a retry does not hide an
 * app bug.
 */
export declare const INFRA_RETRY_PATTERNS: readonly RegExp[];
/**
 * Opt-in patterns for dropped connections. They are not in the defaults, because the app under test
 * or its backend can cause them (for example a server that resets connections under load), and a
 * retry then turns a real bug into a green run. Add them with
 * `extraInfraRetryPatterns: NETWORK_RETRY_PATTERNS`.
 */
export declare const NETWORK_RETRY_PATTERNS: readonly RegExp[];
/**
 * The `grepInvert` that excludes quarantined tests, or `[]` when they are included. Add it to the
 * `grepInvert` of each project.
 */
export declare function quarantineGrepInvert(options?: E2EConfigOptions): RegExp[];
/**
 * Defaults of the suite layout and run policy:
 * - explicit collection: Playwright owns `specs/**\/*.spec.ts` and `self-tests/**\/*.test.ts`;
 *   `__tests__/` holds unit tests of helpers and is ignored;
 * - fully parallel; `test.only` fails in CI;
 * - CI (Playwright 1.66+) retries only infrastructure failures (`INFRA_RETRY_PATTERNS`), up to 3
 *   times, deferred. An assertion failure or a timeout is red at once. A test that passes on an
 *   infrastructure retry is green and reported as flaky. On older Playwright, CI retries once
 *   and fails the run when a test only passed on retry. Local runs do not retry;
 * - trace kept on failure; timezone and locale pinned.
 */
export declare function baseConfig(options?: E2EConfigOptions): PlaywrightTestConfig;
/**
 * `baseConfig()` plus the app's own config. Top-level keys of `config` replace the defaults;
 * `use` is merged key by key.
 */
export declare function defineE2EConfig(config: PlaywrightTestConfig, options?: E2EConfigOptions): PlaywrightTestConfig;
//# sourceMappingURL=config.d.ts.map