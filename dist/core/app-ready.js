/** Makes an app-ready hook from a wait function. */
export function defineAppReady(wait) {
    return {
        wait: (page, options) => wait(page, options),
        with: (options) => ({ wait: (page) => wait(page, options) }),
    };
}
const pageHooks = new WeakMap();
const contextHooks = new WeakMap();
const isContext = (target) => typeof target.context !== 'function';
/**
 * Registers the hook for one page, or for every page of a context (the popups and the pages that
 * the test opens itself too). A hook set on the page wins over the one of its context. `undefined`
 * removes it.
 */
export function setAppReady(target, hook) {
    const map = (isContext(target) ? contextHooks : pageHooks);
    if (hook)
        map.set(target, hook);
    else
        map.delete(target);
}
/** The hook registered for `page` or its context, or `undefined` (the default: no wait). */
export function getAppReady(page) {
    return pageHooks.get(page) ?? contextHooks.get(page.context());
}
/** Ready when the DOM is parsed. No network wait. */
export const domContentReady = defineAppReady((page) => page.waitForLoadState('domcontentloaded'));
/** Ready when Nuxt has hydrated (`window.useNuxtApp()` exists and `isHydrating` is false). */
export const nuxtReady = defineAppReady(async (page) => {
    await page.waitForFunction(() => {
        const nuxt = window.useNuxtApp?.();
        return !!nuxt && !nuxt.isHydrating;
    });
});
/**
 * Ready when Angular has bootstrapped and is stable. Opt-in, like `nuxtReady`. When the app exposes
 * testabilities (`window.getAllAngularTestabilities`, for example with
 * `provideProtractorTestingSupport()`), it waits until every one `isStable()`. Otherwise (the
 * default for a zoneless production build) it waits until a root element has the `ng-version`
 * attribute, which Angular sets when it bootstraps a component.
 */
export const angularReady = defineAppReady(async (page) => {
    await page.waitForFunction(() => {
        const w = window;
        const testabilities = w.getAllAngularTestabilities?.();
        if (testabilities && testabilities.length > 0)
            return testabilities.every((t) => t.isStable());
        return document.querySelector('[ng-version]') !== null;
    });
});
/**
 * Ready when Angular has bootstrapped the root component: a root element has `ng-version`. The
 * bootstrap creates the root and runs the first change detection in one task, so the template is
 * rendered then. It does not wait for stability. Use it instead of `angularReady` when the app is
 * never stable, for example with a SignalR connection, polling or an analytics SDK that keeps
 * timers in the zone. Each screen then waits for its own content. Not for SSR or prerendered
 * pages: the server markup already has `ng-version` before the client bootstraps.
 */
export const angularBootstrapped = defineAppReady(async (page) => {
    await page.waitForFunction(() => document.querySelector('[ng-version]') !== null);
});
/**
 * The `context` override of `appReadyTest`: registers the `appReady` option for every page of
 * the test's context, so `BaseScreen` waits for it on `page`, on a popup and on a page that the
 * test opens with `context.newPage()`.
 */
export async function registerAppReady({ context, appReady }, use) {
    setAppReady(context, appReady);
    await use(context);
}
//# sourceMappingURL=app-ready.js.map