import type { BrowserContext } from '@playwright/test';
import type { AppReady } from '../core/app-ready.js';
/** The `context` override of `flutterTest`: installs the first-frame listener before any navigation (also in popups). */
export declare function withFirstFrameListener({ context }: {
    context: BrowserContext;
}, use: (context: BrowserContext) => Promise<void>): Promise<void>;
/**
 * `appReadyTest` for a Flutter web app: the `appReady` option defaults to `flutterReady`, and a
 * `context` override installs the `flutter-first-frame` listener before any navigation (also in
 * popups). Use it instead of `appReadyTest`, and combine it with the other parts of the suite
 * with `mergeTests()`.
 */
export declare const flutterTest: import("@playwright/test").TestType<import("@playwright/test").PlaywrightTestArgs & import("@playwright/test").PlaywrightTestOptions & import("../core/app-ready.js").AppReadyFixtures & {
    appReady: AppReady | undefined;
}, import("@playwright/test").PlaywrightWorkerArgs & import("@playwright/test").PlaywrightWorkerOptions>;
//# sourceMappingURL=fixture.d.ts.map