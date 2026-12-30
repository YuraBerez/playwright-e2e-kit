import { expect } from '@playwright/test';
import { getAppReady } from './app-ready.js';
import { escapeRegExp } from './text.js';
/**
 * Base class of a reusable UI piece (dialog, table, header). A component has no route: it is
 * composed privately by the screens that render it and re-exposed as verbs. Subclasses keep their
 * locators `private`.
 */
export class BaseComponent {
    page;
    constructor(page) {
        this.page = page;
    }
}
/**
 * Base class of every routed screen. Subclasses keep their locators `private` and expose verbs,
 * `open()` and `verify…()` checks about that screen only.
 *
 * `open()` only navigates: a route guard may redirect, so callers check what actually opened with
 * `verifyShown()` / `verifyUrl()`. After `open()` and `reload()` it awaits the app-ready hook, if
 * one is set (see `appReadyTest`). With no hook it does nothing more.
 */
export class BaseScreen extends BaseComponent {
    async open() {
        await this.page.goto(this.path);
        await this.waitReady();
    }
    async reload() {
        await this.page.reload();
        await this.waitReady();
    }
    /**
     * The hook that `waitReady()` runs when the page has none (see `appReadyTest`). `undefined` (the
     * default): no wait. `FlutterScreen` and `ComposeScreen` set their own.
     */
    defaultReady = undefined;
    /** Override for one screen that needs its own readiness. The default runs the page's hook, else `defaultReady`. */
    async waitReady() {
        await (getAppReady(this.page) ?? this.defaultReady)?.wait(this.page);
    }
    /** The browser is at this screen's URL (a guard did not redirect elsewhere). */
    async verifyUrl() {
        await expect(this.page).toHaveURL(this.expectedUrl);
    }
    /** Override for parametrised routes. The default matches `path` anywhere in the URL. */
    get expectedUrl() {
        return new RegExp(escapeRegExp(this.path));
    }
}
//# sourceMappingURL=screen.js.map