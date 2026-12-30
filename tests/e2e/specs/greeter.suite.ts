// The suite that runs unchanged on every fixture app: open (through `BaseScreen` / `FlutterScreen` /
// `ComposeScreen`), a verb, a verify, the error guard (auto fixture: a clean run is the check),
// the axe step, and the data layer (resource fixture + cleanup registry). It is a scenario like
// any spec: everything comes from the fixtures.
import { expect, type SuiteTest } from '../fixtures/index.js'

export function greeterSuite(test: SuiteTest): void {
  test('opens the screen, greets and shows the greeting', async ({ greeterSteps, errorGuard }) => {
    await greeterSteps.openGreeter()
    await greeterSteps.greet('Ada')
    await greeterSteps.verifyGreeted('Ada')
    expect(errorGuard.collected).toEqual([])
  })

  test('has no WCAG A/AA violations', async ({ greeterSteps, a11y }) => {
    await greeterSteps.openGreeter()
    await a11y.expectNoViolations()
  })

  // Data layer only, no pixels: `@lightpanda` (the DOM apps run it in their Lightpanda project).
  test('creates test data through the back door and removes it at teardown', { tag: '@lightpanda' }, async ({ greeterSteps, record, cleanup, testData }) => {
    expect(testData.has(record.id)).toBe(true)
    const extra = `${record.id}-extra`
    testData.add(extra)
    cleanup.add(`remove ${extra}`, () => {
      testData.delete(extra)
    })
    await greeterSteps.openGreeter()
    await greeterSteps.greet(record.name)
    await greeterSteps.verifyGreeted(record.name)
  })
}
