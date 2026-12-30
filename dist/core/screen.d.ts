import { type Page } from '@playwright/test';
import { type AppReady } from './app-ready.js';
/**
 * Base class of a reusable UI piece (dialog, table, header). A component has no route: it is
 * composed privately by the screens that render it and re-exposed as verbs. Subclasses keep their
 * locators `private`.
 */
export declare abstract class BaseComponent {
    protected readonly page: Page;
    constructor(page: Page);
}
/**
 * Base class of every routed screen. Subclasses keep their locators `private` and expose verbs,
 * `open()` and `verify…()` checks about that screen only.
 *
 * `open()` only navigates: a route guard may redirect, so callers check what actually opened with
 * `verifyShown()` / `verifyUrl()`. After `open()` and `reload()` it awaits the app-ready hook, if
 * one is set (see `appReadyTest`). With no hook it does nothing more.
 */
export declare abstract class BaseScreen extends BaseComponent {
    /** Path of the screen, relative to the configured `baseURL`. */
    abstract readonly path: string;
    open(): Promise<void>;
    reload(): Promise<void>;
    /**
     * The hook that `waitReady()` runs when the page has none (see `appReadyTest`). `undefined` (the
     * default): no wait. `FlutterScreen` and `ComposeScreen` set their own.
     */
    protected readonly defaultReady: AppReady | undefined;
    /** Override for one screen that needs its own readiness. The default runs the page's hook, else `defaultReady`. */
    protected waitReady(): Promise<void>;
    /** The browser is at this screen's URL (a guard did not redirect elsewhere). */
    verifyUrl(): Promise<void>;
    /** Override for parametrised routes. The default matches `path` anywhere in the URL. */
    protected get expectedUrl(): string | RegExp;
}
//# sourceMappingURL=screen.d.ts.map