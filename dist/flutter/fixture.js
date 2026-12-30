import { appReadyTest } from '../core/tests.js';
import { flutterReady, installFlutterFirstFrameListener } from './ready.js';
/** The `context` override of `flutterTest`: installs the first-frame listener before any navigation (also in popups). */
export async function withFirstFrameListener({ context }, use) {
    await installFlutterFirstFrameListener(context);
    await use(context);
}
/**
 * `appReadyTest` for a Flutter web app: the `appReady` option defaults to `flutterReady`, and a
 * `context` override installs the `flutter-first-frame` listener before any navigation (also in
 * popups). Use it instead of `appReadyTest`, and combine it with the other parts of the suite
 * with `mergeTests()`.
 */
export const flutterTest = appReadyTest.extend({
    // A new default of the option: Playwright's types allow `option: true` only on a new fixture.
    appReady: [flutterReady, { option: true }],
    context: withFirstFrameListener,
});
//# sourceMappingURL=fixture.js.map