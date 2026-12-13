import { createRequire } from 'node:module';
import { defineConfig } from '@playwright/test';
import { appReadyOption } from './app-ready.js';
import { deterministicUse } from './determinism.js';
/**
 * Error messages of browser and worker crashes. A test that fails with one of them is retried on CI
 * (Playwright 1.66+). The app under test cannot cause these failures, so a retry does not hide an
 * app bug.
 */
export const INFRA_RETRY_PATTERNS = [
    /Target crashed/,
    /Page crashed/,
    /Target page, context or browser has been closed/,
    /worker process exited unexpectedly/,
    /net::ERR_NETWORK_CHANGED/,
];
/**
 * Opt-in patterns for dropped connections. They are not in the defaults, because the app under test
 * or its backend can cause them (for example a server that resets connections under load), and a
 * retry then turns a real bug into a green run. Add them with
 * `extraInfraRetryPatterns: NETWORK_RETRY_PATTERNS`.
 */
export const NETWORK_RETRY_PATTERNS = [
    /Browser closed/,
    /net::ERR_CONNECTION_RESET/,
    /ECONNRESET/,
];
/** First Playwright version with conditional `retries` and `retryStrategy: 'deferred'`. */
const CONDITIONAL_RETRIES_FROM = [1, 66];
function installedPlaywrightVersion() {
    try {
        return createRequire(import.meta.url)('@playwright/test/package.json').version;
    }
    catch {
        return undefined;
    }
}
function supportsConditionalRetries(version) {
    const [major, minor] = (version ?? '').split('.').map(Number);
    if (major === undefined || minor === undefined || Number.isNaN(major) || Number.isNaN(minor))
        return false;
    const [fromMajor, fromMinor] = CONDITIONAL_RETRIES_FROM;
    return major > fromMajor || (major === fromMajor && minor >= fromMinor);
}
/** `retries`, `failOnFlakyTests` and `retryStrategy` for the run mode. */
function retryPolicy(options, ci) {
    if (!ci)
        return { retries: 0, failOnFlakyTests: false };
    const count = options.infraRetries === undefined ? 3 : options.infraRetries;
    const conditional = count !== false && count > 0 && supportsConditionalRetries(options.playwrightVersion ?? installedPlaywrightVersion());
    if (!conditional)
        return { retries: 1, failOnFlakyTests: true };
    const patterns = [...INFRA_RETRY_PATTERNS, ...(options.extraInfraRetryPatterns ?? [])];
    return {
        retries: patterns.map((condition) => ({ count: count, condition })),
        failOnFlakyTests: false,
        retryStrategy: 'deferred',
    };
}
function isCi(options) {
    return options.ci ?? !!process.env.CI;
}
/**
 * The `grepInvert` that excludes quarantined tests, or `[]` when they are included. Add it to the
 * `grepInvert` of each project.
 */
export function quarantineGrepInvert(options = {}) {
    const include = options.includeQuarantine ?? process.env.E2E_QUARANTINE === 'include';
    return include ? [] : [options.quarantineTag ?? /@quarantine/];
}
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
export function baseConfig(options = {}) {
    const ci = isCi(options);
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
            ...(options.appReady ? { appReady: appReadyOption(options.appReady) } : {}),
        },
    };
}
/**
 * `baseConfig()` plus the app's own config. Top-level keys of `config` replace the defaults;
 * `use` is merged key by key.
 */
export function defineE2EConfig(config, options = {}) {
    const base = baseConfig(options);
    return defineConfig({ ...base, ...config, use: { ...base.use, ...config.use } });
}
//# sourceMappingURL=config.js.map