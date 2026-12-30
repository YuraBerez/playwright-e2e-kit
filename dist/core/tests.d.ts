import { type AppReadyFixtures } from './app-ready.js';
import { type CleanupFixtureOptions, type CleanupRegistry, type ResourceFactory } from './data.js';
import { type ErrorGuard, type ErrorGuardOptions } from './error-guard.js';
import { type SessionPerWorkerFixtures, type SessionPerWorkerOptions, type SessionPerWorkerWorkerFixtures } from './session.js';
/**
 * The app-ready hook: the `appReady` option (`test.use({ appReady: angularReady })` or
 * `defineE2EConfig({ … }, { appReady })`) and a `context` override that registers it for every
 * page of the test's context: `page`, popups and pages that the test opens itself.
 */
export declare const appReadyTest: import("@playwright/test").TestType<import("@playwright/test").PlaywrightTestArgs & import("@playwright/test").PlaywrightTestOptions & AppReadyFixtures, import("@playwright/test").PlaywrightWorkerArgs & import("@playwright/test").PlaywrightWorkerOptions>;
/** Test fixtures of `errorGuardTest`. */
export interface ErrorGuardFixtures {
    errorGuard: ErrorGuard;
}
/** The `errorGuard` auto fixture: it fails a test that had a silent browser or server error. */
export declare function errorGuardTest(options?: ErrorGuardOptions): import("@playwright/test").TestType<import("@playwright/test").PlaywrightTestArgs & import("@playwright/test").PlaywrightTestOptions & ErrorGuardFixtures, import("@playwright/test").PlaywrightWorkerArgs & import("@playwright/test").PlaywrightWorkerOptions>;
/** Test fixtures of `cleanupTest`. */
export interface CleanupFixtures {
    cleanup: CleanupRegistry;
}
/** The `cleanup` fixture: a `CleanupRegistry` that runs at teardown (it fails the test when a task fails). */
export declare function cleanupTest(options?: CleanupFixtureOptions): import("@playwright/test").TestType<import("@playwright/test").PlaywrightTestArgs & import("@playwright/test").PlaywrightTestOptions & CleanupFixtures, import("@playwright/test").PlaywrightWorkerArgs & import("@playwright/test").PlaywrightWorkerOptions>;
/**
 * A test fixture `name` that creates a fresh resource for each test and destroys it at teardown,
 * also when the test fails: `resourceTest('account', accountFactory)`.
 */
export declare function resourceTest<K extends string, T>(name: K, factory: ResourceFactory<T>): import("@playwright/test").TestType<import("@playwright/test").PlaywrightTestArgs & import("@playwright/test").PlaywrightTestOptions & Record<K, T>, import("@playwright/test").PlaywrightWorkerArgs & import("@playwright/test").PlaywrightWorkerOptions>;
/**
 * A worker fixture `name` that creates one resource per worker, shares it with every test of that
 * worker, and destroys it at worker teardown (also when a test failed). Use it for data that is
 * expensive to create and that no test changes, for example a read-only account.
 */
export declare function workerResourceTest<K extends string, T>(name: K, factory: ResourceFactory<T>): import("@playwright/test").TestType<import("@playwright/test").PlaywrightTestArgs & import("@playwright/test").PlaywrightTestOptions & object, import("@playwright/test").PlaywrightWorkerArgs & import("@playwright/test").PlaywrightWorkerOptions & Record<K, T>>;
/** Signs in once per worker and starts each test of that worker signed in (see `sessionPerWorker`). */
export declare function sessionPerWorkerTest(options: SessionPerWorkerOptions): import("@playwright/test").TestType<import("@playwright/test").PlaywrightTestArgs & import("@playwright/test").PlaywrightTestOptions & SessionPerWorkerFixtures, import("@playwright/test").PlaywrightWorkerArgs & import("@playwright/test").PlaywrightWorkerOptions & SessionPerWorkerWorkerFixtures>;
//# sourceMappingURL=tests.d.ts.map