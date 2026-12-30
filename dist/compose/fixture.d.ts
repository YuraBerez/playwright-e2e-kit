import type { AppReady } from '../core/app-ready.js';
/**
 * `appReadyTest` for a Compose Multiplatform web (wasmJs) app: the `appReady` option defaults to
 * `composeReady`. Use it instead of `appReadyTest`, and combine it with the other parts of the
 * suite with `mergeTests()`.
 */
export declare const composeTest: import("playwright/test").TestType<import("playwright/test").PlaywrightTestArgs & import("playwright/test").PlaywrightTestOptions & import("../core/app-ready.js").AppReadyFixtures & {
    appReady: AppReady | undefined;
}, import("playwright/test").PlaywrightWorkerArgs & import("playwright/test").PlaywrightWorkerOptions>;
//# sourceMappingURL=fixture.d.ts.map