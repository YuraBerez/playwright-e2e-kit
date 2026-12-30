function centerInside(target, area) {
    const cx = target.x + target.width / 2;
    const cy = target.y + target.height / 2;
    return cx >= area.x && cx <= area.x + area.width && cy >= area.y && cy <= area.y + area.height;
}
/** The box of the scrollable: `within`, or the viewport. `caller` names the function in the errors. */
export async function scrollArea(page, within, caller) {
    if (within) {
        const box = await within.boundingBox();
        if (!box)
            throw new Error(`${caller}: the scrollable ${within} is not visible.`);
        return box;
    }
    const size = page.viewportSize();
    if (!size)
        throw new Error(`${caller}: the page has no fixed viewport; pass \`within\`.`);
    return { x: 0, y: 0, ...size };
}
/**
 * True when the centre of the first match of `locator` is inside `area`. The locator is queried
 * again on each call: a virtualised list replaces its nodes as it scrolls. With `timeout` it
 * first waits that long for the node to be visible; without, it checks once.
 */
export async function isCenterInside(locator, area, timeout) {
    const target = locator.first();
    if (timeout === undefined) {
        if (!(await target.isVisible()))
            return false;
    }
    else {
        try {
            // A `waitFor` timeout of 0 means "no timeout", so the caller never passes 0.
            await target.waitFor({ state: 'visible', timeout });
        }
        catch {
            return false;
        }
    }
    const targetBox = await target.boundingBox();
    return !!targetBox && centerInside(targetBox, area);
}
/**
 * Scrolls a canvas-rendered list (Flutter web, Compose Multiplatform wasm) until `locator` is on
 * screen. These lists are virtualised and drawn on a canvas: an off-screen item is not in the
 * accessibility DOM tree, and `scrollIntoViewIfNeeded` cannot reach it. This moves the mouse over the scrollable and turns the wheel, one step (80% of its
 * size) at a time, until the centre of `locator` is inside the scrollable.
 *
 * Throws after `maxSwipes` steps with no match.
 */
export async function scrollUntilVisible(page, locator, options = {}) {
    const maxSwipes = options.maxSwipes ?? 10;
    const settleTimeout = options.settleTimeout ?? 500;
    const direction = options.direction ?? 'down';
    const area = () => scrollArea(page, options.within, 'scrollUntilVisible');
    const onScreen = (box, timeout) => isCenterInside(locator, box, timeout);
    let box = await area();
    if (await onScreen(box))
        return;
    for (let swipe = 1; swipe <= maxSwipes; swipe++) {
        const step = direction === 'up' || direction === 'down' ? box.height * 0.8 : box.width * 0.8;
        const sign = direction === 'down' || direction === 'right' ? 1 : -1;
        const vertical = direction === 'up' || direction === 'down';
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.wheel(vertical ? 0 : sign * step, vertical ? sign * step : 0);
        box = await area();
        if (await onScreen(box, settleTimeout))
            return;
    }
    throw new Error(`scrollUntilVisible: ${locator} is not on screen after ${maxSwipes} swipes ${direction}.`);
}
//# sourceMappingURL=scroll.js.map