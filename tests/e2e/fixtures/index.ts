// The `test` of each fixture app, put together from the parts of the kit with `mergeTests()`.
// Specs get everything from here: page objects, steps, the error guard and test data. They never
// see `page` (the layer rules of e2eLayerRules() check it, also in this repository).
import { mergeTests, test as base, type Page, type TestType } from '@playwright/test'
import { appReadyTest, cleanupTest, errorGuardTest, resourceTest, type AllowedError, type CleanupRegistry, type ErrorGuard } from '@yuraberez/playwright-e2e-kit'
import { A11ySteps, type A11yExclusion } from '@yuraberez/playwright-e2e-kit/a11y'
import { composeErrorAllowList, composeTest } from '@yuraberez/playwright-e2e-kit/compose'
import { flutterErrorAllowList, flutterTest } from '@yuraberez/playwright-e2e-kit/flutter'
import { lightpandaTest } from '@yuraberez/playwright-e2e-kit/lightpanda'
import { recordFactory, store, type TestDataStore, type TestRecord } from '../data/index.js'
import { ComposeFieldsScreen } from '../screens/compose-fields.screen.js'
import { ComposeGreeterScreen } from '../screens/compose-greeter.screen.js'
import { ComposeListsScreen } from '../screens/compose-lists.screen.js'
import { FlutterGreeterScreen, FlutterGreeterWithSemanticsScreen } from '../screens/flutter-greeter.screen.js'
import { WebGreeterScreen, type Greeter } from '../screens/greeter.screen.js'
import { GreeterSteps } from '../steps/greeter.steps.js'

export { expect } from '@playwright/test'

/** The test data of the suite: a record per test, a cleanup registry and the store behind them. */
const testData = mergeTests(
  cleanupTest(),
  resourceTest('record', recordFactory),
  base.extend<{ testData: TestDataStore }, { dataLeakCheck: void }>({
    testData: async ({ browserName: _browserName }, use) => {
      await use(store)
    },
    // At worker teardown every record from `record` and every cleanup task is gone again.
    dataLeakCheck: [
      async ({ browserName: _browserName }, use) => {
        await use()
        if (store.size > 0) throw new Error(`test data left behind: ${[...store].join(', ')}`)
      },
      { scope: 'worker', auto: true },
    ],
  }),
)

/** The fixtures of the shared greeter suite (specs/greeter.suite.ts). */
export interface GreeterFixtures {
  greeter: Greeter
  greeterSteps: GreeterSteps
  a11y: A11ySteps
}

function greeterTest(screen: (page: Page) => Greeter, exclusions: readonly A11yExclusion[] = []) {
  return base.extend<GreeterFixtures>({
    greeter: async ({ page }, use) => {
      await use(screen(page))
    },
    greeterSteps: async ({ greeter }, use) => {
      await use(new GreeterSteps(greeter))
    },
    a11y: async ({ page }, use) => {
      await use(new A11ySteps(page, { exclusions }))
    },
  })
}

/** What the shared greeter suite needs from the `test` of an app. */
export type SuiteTest = TestType<
  GreeterFixtures & { errorGuard: ErrorGuard; cleanup: CleanupRegistry; record: TestRecord; testData: TestDataStore },
  object
>

const suite = (allow: readonly AllowedError[], greeter: ReturnType<typeof greeterTest>) =>
  mergeTests(errorGuardTest({ allow }), testData, greeter)

/**
 * React, Vue and Angular: the kit's plain parts, no Flutter or Compose import, no allow-list, and
 * `lightpandaTest()` for their `-lightpanda` projects.
 */
export const webTest = mergeTests(appReadyTest, lightpandaTest(), suite([], greeterTest((page) => new WebGreeterScreen(page))))

const upstreamFlutter = 'Flutter engine (upstream); check again on each Flutter upgrade of the fixture app.'

/** Flutter: `flutterTest` instead of `appReadyTest`, the Flutter allow-list, and its screens. */
export const flutterAppTest = mergeTests(
  flutterTest,
  suite(
    flutterErrorAllowList,
    greeterTest(
      (page) => new FlutterGreeterScreen(page),
      [
        {
          rule: 'scrollable-region-focusable',
          // The scroll container is a child of the `item-list` node with no identifier of its own.
          selectorPattern: /^#flt-semantic-node-\d+$/,
          reason:
            'Flutter web renders a ListView scroll container as a non-focusable flt-semantics group; keyboard users scroll through the focusable items. Not fixable in app code.',
          issue: upstreamFlutter,
        },
      ],
    ),
  ),
).extend<{ flutterGreeter: FlutterGreeterScreen; semanticsGreeter: FlutterGreeterWithSemanticsScreen }>({
  flutterGreeter: async ({ page }, use) => {
    await use(new FlutterGreeterScreen(page))
  },
  semanticsGreeter: async ({ page }, use) => {
    await use(new FlutterGreeterWithSemanticsScreen(page))
  },
})

const upstreamCompose = 'Compose Multiplatform web (upstream, epic CMP-9678); check again on each Compose upgrade of the fixture app.'

/** Compose Multiplatform web: `composeTest` instead of `appReadyTest`, the Compose allow-list, and its screens. */
export const composeAppTest = mergeTests(
  composeTest,
  suite(
    composeErrorAllowList,
    greeterTest(
      (page) => new ComposeGreeterScreen(page),
      [
        {
          rule: 'aria-roles',
          selectorPattern: /^canvas$/,
          reason: 'Compose web gives its <canvas> role="generic", an abstract ARIA role. Not fixable in app code.',
          issue: upstreamCompose,
        },
        {
          rule: 'aria-required-attr',
          selectorPattern: /^#heading$/,
          reason: 'Compose web maps semantics { heading() } to role="heading" without aria-level. Not fixable in app code.',
          issue: upstreamCompose,
        },
        {
          rule: 'aria-required-children',
          selectorPattern: /^#item-list$/,
          reason: 'Compose web gives a LazyColumn role="list" but its items no listitem role. Not fixable in app code.',
          issue: upstreamCompose,
        },
      ],
    ),
  ),
).extend<{ composeGreeter: ComposeGreeterScreen; lists: ComposeListsScreen; fields: ComposeFieldsScreen }>({
  composeGreeter: async ({ page }, use) => {
    await use(new ComposeGreeterScreen(page))
  },
  lists: async ({ page }, use) => {
    await use(new ComposeListsScreen(page))
  },
  fields: async ({ page }, use) => {
    await use(new ComposeFieldsScreen(page))
  },
})
