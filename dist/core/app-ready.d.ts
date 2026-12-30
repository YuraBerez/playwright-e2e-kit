import type { BrowserContext, Page } from '@playwright/test';
/**
 * Resolves when the app under test can take input. Set once per suite, awaited by `BaseScreen`.
 *
 * A hook is an object, not a bare function: Playwright calls a function given to an option (in
 * `test.use()`, the config `use` or a fixture default) as a fixture function, so an object can go
 * there as it is: `test.use({ appReady: angularReady })`. Make one with `defineAppReady()`.
 */
export interface AppReady {
    wait(page: Page): Promise<void>;
}
/** An `AppReady` that takes options: `wait(page, options)`, and `with(options)` for a hook with fixed options. */
export interface AppReadyWithOptions<O> extends AppReady {
    wait(page: Page, options?: O): Promise<void>;
    /** The same hook with fixed options, for example `flutterReady.with({ timeout: 30_000 })`. */
    with(options: O): AppReady;
}
/** Makes an app-ready hook from a wait function. */
export declare function defineAppReady<O = never>(wait: (page: Page, options?: O) => Promise<void>): AppReadyWithOptions<O>;
/**
 * Registers the hook for one page, or for every page of a context (the popups and the pages that
 * the test opens itself too). A hook set on the page wins over the one of its context. `undefined`
 * removes it.
 */
export declare function setAppReady(target: Page | BrowserContext, hook: AppReady | undefined): void;
/** The hook registered for `page` or its context, or `undefined` (the default: no wait). */
export declare function getAppReady(page: Page): AppReady | undefined;
/** Ready when the DOM is parsed. No network wait. */
export declare const domContentReady: AppReady;
/** Ready when Nuxt has hydrated (`window.useNuxtApp()` exists and `isHydrating` is false). */
export declare const nuxtReady: AppReady;
/**
 * Ready when Angular has bootstrapped and is stable. Opt-in, like `nuxtReady`. When the app exposes
 * testabilities (`window.getAllAngularTestabilities`, for example with
 * `provideProtractorTestingSupport()`), it waits until every one `isStable()`. Otherwise (the
 * default for a zoneless production build) it waits until a root element has the `ng-version`
 * attribute, which Angular sets when it bootstraps a component.
 */
export declare const angularReady: AppReady;
/**
 * Ready when Angular has bootstrapped the root component: a root element has `ng-version`. The
 * bootstrap creates the root and runs the first change detection in one task, so the template is
 * rendered then. It does not wait for stability. Use it instead of `angularReady` when the app is
 * never stable, for example with a SignalR connection, polling or an analytics SDK that keeps
 * timers in the zone. Each screen then waits for its own content. Not for SSR or prerendered
 * pages: the server markup already has `ng-version` before the client bootstraps.
 */
export declare const angularBootstrapped: AppReady;
/** Test fixtures of `appReadyTest`. */
export interface AppReadyFixtures {
    /** The app-ready hook of the test. Set it with `test.use({ appReady })` or `defineE2EConfig({ … }, { appReady })`. */
    appReady: AppReady | undefined;
}
/**
 * The `context` override of `appReadyTest`: registers the `appReady` option for every page of
 * the test's context, so `BaseScreen` waits for it on `page`, on a popup and on a page that the
 * test opens with `context.newPage()`.
 */
export declare function registerAppReady({ context, appReady }: {
    context: BrowserContext;
    appReady: AppReady | undefined;
}, use: (context: BrowserContext) => Promise<void>): Promise<void>;
//# sourceMappingURL=app-ready.d.ts.map