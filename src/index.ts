// Entry point `@yuraberez/playwright-e2e-kit`. Only re-exports: the code lives in core/.
// Each part of a suite is a `test` (or a function that returns one): combine them with
// Playwright's `mergeTests()`.
export { BaseComponent, BaseScreen } from './core/screen.js'
export { escapeRegExp } from './core/text.js'
export { BaseSteps, boxSteps } from './core/steps.js'
export {
  ErrorGuard,
  type AllowedError,
  type CollectedError,
  type ErrorGuardOptions,
  type ErrorKind,
  type ExpectedError,
} from './core/error-guard.js'
export {
  CleanupRegistry,
  type CleanupFailure,
  type CleanupFixtureOptions,
  type ResourceFactory,
} from './core/data.js'
export {
  type SessionPerWorkerFixtures,
  type SessionPerWorkerOptions,
  type SessionPerWorkerWorkerFixtures,
  type SessionState,
  type WorkerSession,
} from './core/session.js'
export {
  appReadyTest,
  cleanupTest,
  errorGuardTest,
  resourceTest,
  sessionPerWorkerTest,
  workerResourceTest,
  type CleanupFixtures,
  type ErrorGuardFixtures,
} from './core/tests.js'
export { networkFault, type NetworkFault, type NetworkFaultOptions, type NetworkFaultUrl } from './core/network-fault.js'
export { DEFAULT_LOCALE, DEFAULT_TIMEZONE, deterministicUse, type Determinism } from './core/determinism.js'
export {
  angularBootstrapped,
  angularReady,
  defineAppReady,
  domContentReady,
  getAppReady,
  nuxtReady,
  setAppReady,
  type AppReady,
  type AppReadyFixtures,
  type AppReadyWithOptions,
} from './core/app-ready.js'
