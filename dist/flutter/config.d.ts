/** Attribute that Flutter web renders for `Semantics(identifier: …)`. */
export declare const FLUTTER_TEST_ID_ATTRIBUTE = "flt-semantics-identifier";
/**
 * `defineE2EConfig()` for a Flutter web app. On top of the kit defaults it sets
 * `use.testIdAttribute: 'flt-semantics-identifier'` (so `getByTestId` finds
 * `Semantics(identifier:)`) and `appReady: flutterReady`. The app's `config.use` and `options`
 * still win. Apps that do not call it keep Playwright's default `data-testid`.
 */
export declare const flutterConfig: import("../core/config.js").PresetConfig;
//# sourceMappingURL=config.d.ts.map