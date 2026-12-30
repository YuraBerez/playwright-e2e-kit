// The parts of a suite, each one a Playwright `test`. Combine them with `mergeTests()`:
//
//   export const test = mergeTests(appReadyTest, errorGuardTest(), cleanupTest(), resourceTest('account', accounts))
//
// `mergeTests()` keeps every override of a built-in fixture (`context`, `storageState`, …): a
// part that overrides one gets the value of the part before it. A spread of fixture objects
// into one `test.extend({ … })` would keep only the last override of each key.
import { test as base } from '@playwright/test'
import { registerAppReady, type AppReadyFixtures } from './app-ready.js'
import { cleanupFixture, resourceFixture, workerResourceFixture, type CleanupFixtureOptions, type CleanupRegistry, type ResourceFactory } from './data.js'
import { errorGuardFixture, type ErrorGuard, type ErrorGuardOptions } from './error-guard.js'
import { sessionPerWorker, type SessionPerWorkerFixtures, type SessionPerWorkerOptions, type SessionPerWorkerWorkerFixtures } from './session.js'

/**
 * The app-ready hook: the `appReady` option (`test.use({ appReady: angularReady })` or
 * `defineE2EConfig({ … }, { appReady })`) and a `context` override that registers it for every
 * page of the test's context: `page`, popups and pages that the test opens itself.
 */
export const appReadyTest = base.extend<AppReadyFixtures>({
  appReady: [undefined, { option: true }],
  context: registerAppReady,
})

/** Test fixtures of `errorGuardTest`. */
export interface ErrorGuardFixtures {
  errorGuard: ErrorGuard
}

/** The `errorGuard` auto fixture: it fails a test that had a silent browser or server error. */
export function errorGuardTest(options: ErrorGuardOptions = {}) {
  return base.extend<ErrorGuardFixtures>({ errorGuard: errorGuardFixture(options) })
}

/** Test fixtures of `cleanupTest`. */
export interface CleanupFixtures {
  cleanup: CleanupRegistry
}

/** The `cleanup` fixture: a `CleanupRegistry` that runs at teardown (it fails the test when a task fails). */
export function cleanupTest(options: CleanupFixtureOptions = {}) {
  return base.extend<CleanupFixtures>({ cleanup: cleanupFixture(options) })
}

/**
 * A test fixture `name` that creates a fresh resource for each test and destroys it at teardown,
 * also when the test fails: `resourceTest('account', accountFactory)`.
 */
export function resourceTest<K extends string, T>(name: K, factory: ResourceFactory<T>) {
  return base.extend<Record<K, T>>({ [name]: resourceFixture(factory) } as never)
}

/**
 * A worker fixture `name` that creates one resource per worker, shares it with every test of that
 * worker, and destroys it at worker teardown (also when a test failed). Use it for data that is
 * expensive to create and that no test changes, for example a read-only account.
 */
export function workerResourceTest<K extends string, T>(name: K, factory: ResourceFactory<T>) {
  return base.extend<object, Record<K, T>>({ [name]: workerResourceFixture(factory) } as never)
}

/** Signs in once per worker and starts each test of that worker signed in (see `sessionPerWorker`). */
export function sessionPerWorkerTest(options: SessionPerWorkerOptions) {
  return base.extend<SessionPerWorkerFixtures, SessionPerWorkerWorkerFixtures>(sessionPerWorker(options) as never)
}
