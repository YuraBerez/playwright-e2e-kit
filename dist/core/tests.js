// The parts of a suite, each one a Playwright `test`. Combine them with `mergeTests()`:
//
//   export const test = mergeTests(appReadyTest, errorGuardTest(), cleanupTest(), resourceTest('account', accounts))
//
// `mergeTests()` keeps every override of a built-in fixture (`context`, `storageState`, …): a
// part that overrides one gets the value of the part before it. A spread of fixture objects
// into one `test.extend({ … })` would keep only the last override of each key.
import { test as base } from '@playwright/test';
import { registerAppReady } from './app-ready.js';
import { cleanupFixture, resourceFixture, workerResourceFixture } from './data.js';
import { errorGuardFixture } from './error-guard.js';
import { sessionPerWorker } from './session.js';
/**
 * The app-ready hook: the `appReady` option (`test.use({ appReady: angularReady })` or
 * `defineE2EConfig({ … }, { appReady })`) and a `context` override that registers it for every
 * page of the test's context: `page`, popups and pages that the test opens itself.
 */
export const appReadyTest = base.extend({
    appReady: [undefined, { option: true }],
    context: registerAppReady,
});
/** The `errorGuard` auto fixture: it fails a test that had a silent browser or server error. */
export function errorGuardTest(options = {}) {
    return base.extend({ errorGuard: errorGuardFixture(options) });
}
/** The `cleanup` fixture: a `CleanupRegistry` that runs at teardown (it fails the test when a task fails). */
export function cleanupTest(options = {}) {
    return base.extend({ cleanup: cleanupFixture(options) });
}
/**
 * A test fixture `name` that creates a fresh resource for each test and destroys it at teardown,
 * also when the test fails: `resourceTest('account', accountFactory)`.
 */
export function resourceTest(name, factory) {
    return base.extend({ [name]: resourceFixture(factory) });
}
/**
 * A worker fixture `name` that creates one resource per worker, shares it with every test of that
 * worker, and destroys it at worker teardown (also when a test failed). Use it for data that is
 * expensive to create and that no test changes, for example a read-only account.
 */
export function workerResourceTest(name, factory) {
    return base.extend({ [name]: workerResourceFixture(factory) });
}
/** Signs in once per worker and starts each test of that worker signed in (see `sessionPerWorker`). */
export function sessionPerWorkerTest(options) {
    return base.extend(sessionPerWorker(options));
}
//# sourceMappingURL=tests.js.map