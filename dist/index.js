// Entry point `playwright-e2e-kit`. Only re-exports: the code lives in core/.
// Each part of a suite is a `test` (or a function that returns one): combine them with
// Playwright's `mergeTests()`.
export { BaseComponent, BaseScreen } from './core/screen.js';
export { escapeRegExp } from './core/text.js';
export { BaseSteps, boxSteps } from './core/steps.js';
export { ErrorGuard, } from './core/error-guard.js';
export { CleanupRegistry, } from './core/data.js';
export {} from './core/session.js';
export { appReadyTest, cleanupTest, errorGuardTest, resourceTest, sessionPerWorkerTest, workerResourceTest, } from './core/tests.js';
export { networkFault } from './core/network-fault.js';
export { DEFAULT_LOCALE, DEFAULT_TIMEZONE, deterministicUse } from './core/determinism.js';
export { angularBootstrapped, angularReady, defineAppReady, domContentReady, getAppReady, nuxtReady, setAppReady, } from './core/app-ready.js';
//# sourceMappingURL=index.js.map