import type { Locator, Page } from '@playwright/test';
export interface ScrollUntilVisibleOptions {
    /** The scrollable node (for example the list's `getByTestId`). Default: the viewport. */
    within?: Locator;
    /** Wheel steps before it gives up. Default 10. */
    maxSwipes?: number;
    /** Scroll direction. Default `down`. */
    direction?: 'down' | 'up' | 'left' | 'right';
    /** How long to wait for the target after each step, in ms. Default 500. */
    settleTimeout?: number;
}
export type Box = {
    x: number;
    y: number;
    width: number;
    height: number;
};
/** The box of the scrollable: `within`, or the viewport. `caller` names the function in the errors. */
export declare function scrollArea(page: Page, within: Locator | undefined, caller: string): Promise<Box>;
/**
 * True when the centre of the first match of `locator` is inside `area`. The locator is queried
 * again on each call: a virtualised list replaces its nodes as it scrolls. With `timeout` it
 * first waits that long for the node to be visible; without, it checks once.
 */
export declare function isCenterInside(locator: Locator, area: Box, timeout?: number): Promise<boolean>;
/**
 * Scrolls a canvas-rendered list (Flutter web, Compose Multiplatform wasm) until `locator` is on
 * screen. These lists are virtualised and drawn on a canvas: an off-screen item is not in the
 * accessibility DOM tree, and `scrollIntoViewIfNeeded` cannot reach it. This moves the mouse over the scrollable and turns the wheel, one step (80% of its
 * size) at a time, until the centre of `locator` is inside the scrollable.
 *
 * Throws after `maxSwipes` steps with no match.
 */
export declare function scrollUntilVisible(page: Page, locator: Locator, options?: ScrollUntilVisibleOptions): Promise<void>;
//# sourceMappingURL=scroll.d.ts.map