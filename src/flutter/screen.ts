import { expect, type Locator } from '@playwright/test'
import type { AppReady } from '../core/app-ready.js'
import { scrollUntilVisible, type ScrollUntilVisibleOptions } from '../canvas/scroll.js'
import { flutterType, type FlutterTypeOptions } from './input.js'
import { flutterReady, installFlutterFirstFrameListener } from './ready.js'
import { BaseScreen } from '../core/screen.js'

/**
 * `BaseScreen` for a Flutter web app. `open()` installs the `flutter-first-frame` listener before
 * it navigates, and `open()` / `reload()` wait with the page's app-ready hook, or with
 * `flutterReady` when none is set. Subclasses keep their locators `private`, as for `BaseScreen`,
 * use `scrollUntilVisible()` for items of a virtualised list, `typeText()` for text fields and
 * `verifySemanticsOn()` to check the semantics tree (no raw `page.locator()` in a page object).
 */
export abstract class FlutterScreen extends BaseScreen {
  override async open(): Promise<void> {
    await installFlutterFirstFrameListener(this.page)
    await super.open()
  }

  protected override readonly defaultReady: AppReady = flutterReady

  /** The semantics tree is on (the kit or the app turned it on): `getByRole` and `getByTestId` see the widgets. */
  protected async verifySemanticsOn(): Promise<void> {
    await expect(this.page.locator('flt-semantics').first()).toBeAttached()
  }

  /** Scrolls `within` (default: the viewport) until `locator` is on screen. See `scrollUntilVisible`. */
  protected async scrollUntilVisible(locator: Locator, options: ScrollUntilVisibleOptions = {}): Promise<void> {
    await scrollUntilVisible(this.page, locator, options)
  }

  /** Focuses the text field, fills `text` and confirms the value. See `flutterType`. */
  protected async typeText(locator: Locator, text: string, options: FlutterTypeOptions = {}): Promise<void> {
    await flutterType(locator, text, options)
  }
}
