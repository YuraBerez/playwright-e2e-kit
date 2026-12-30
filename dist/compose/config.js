import { presetConfig } from '../core/config.js';
import { composeReady } from './ready.js';
/** Attribute that Compose Multiplatform web (wasmJs) renders for `Modifier.testTag(…)`: the DOM `id`. */
export const COMPOSE_TEST_ID_ATTRIBUTE = 'id';
/**
 * `defineE2EConfig()` for a Compose Multiplatform web (wasmJs) app. On top of the kit defaults it
 * sets `use.testIdAttribute: 'id'` (so `getByTestId` finds `Modifier.testTag`) and
 * `appReady: composeReady`. The app's `config.use` and `options` still win. Apps that do not call
 * it keep Playwright's default `data-testid`.
 */
export const composeConfig = presetConfig(COMPOSE_TEST_ID_ATTRIBUTE, composeReady);
//# sourceMappingURL=config.js.map