import type { AppReady } from '../core/app-ready.js'
import { appReadyTest } from '../core/tests.js'
import { composeReady } from './ready.js'

/**
 * `appReadyTest` for a Compose Multiplatform web (wasmJs) app: the `appReady` option defaults to
 * `composeReady`. Use it instead of `appReadyTest`, and combine it with the other parts of the
 * suite with `mergeTests()`.
 */
export const composeTest = appReadyTest.extend<{ appReady: AppReady | undefined }>({
  // A new default of the option: Playwright's types allow `option: true` only on a new fixture.
  appReady: [composeReady, { option: true }] as never,
})
