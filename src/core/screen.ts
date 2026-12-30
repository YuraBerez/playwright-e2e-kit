import { expect, type Page } from '@playwright/test'
import { getAppReady, type AppReady } from './app-ready.js'
import { escapeRegExp } from './text.js'

/**
 * Base class of a reusable UI piece (dialog, table, header). A component has no route: it is
 * composed privately by the screens that render it and re-exposed as verbs. Subclasses keep their
 * locators `private`.
 */
export abstract class BaseComponent {
  constructor(protected readonly page: Page) {}
}

/**
 * Base class of every routed screen. Subclasses keep their locators `private` and expose verbs,
 * `open()` and `verify…()` checks about that screen only.
 *
 * `open()` only navigates: a route guard may redirect, so callers check what actually opened with
 * `verifyShown()` / `verifyUrl()`. After `open()` and `reload()` it awaits the app-ready hook, if
 * one is set (see `appReadyTest`). With no hook it does nothing more.
 */
export abstract class BaseScreen extends BaseComponent {
  /** Path of the screen, relative to the configured `baseURL`. */
  abstract readonly path: string

  async open(): Promise<void> {
    await this.page.goto(this.path)
    await this.waitReady()
  }

  async reload(): Promise<void> {
    await this.page.reload()
    await this.waitReady()
  }

  /**
   * The hook that `waitReady()` runs when the page has none (see `appReadyTest`). `undefined` (the
   * default): no wait. `FlutterScreen` and `ComposeScreen` set their own.
   */
  protected readonly defaultReady: AppReady | undefined = undefined

  /** Override for one screen that needs its own readiness. The default runs the page's hook, else `defaultReady`. */
  protected async waitReady(): Promise<void> {
    await (getAppReady(this.page) ?? this.defaultReady)?.wait(this.page)
  }

  /** The browser is at this screen's URL (a guard did not redirect elsewhere). */
  async verifyUrl(): Promise<void> {
    await expect(this.page).toHaveURL(this.expectedUrl)
  }

  /** Override for parametrised routes. The default matches `path` anywhere in the URL. */
  protected get expectedUrl(): string | RegExp {
    return new RegExp(escapeRegExp(this.path))
  }
}
