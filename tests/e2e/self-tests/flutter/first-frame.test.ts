// Self-test (raw page, not a spec): `FlutterScreen.open()` waits for the first frame through the
// listener of `flutterTest`, and the kit turns semantics on through the placeholder.
import { FLUTTER_FIRST_FRAME_FLAG } from '@yuraberez/playwright-e2e-kit/flutter'
import { expect, flutterAppTest as test } from '../../fixtures/index.js'
import { FlutterGreeterScreen } from '../../screens/flutter-greeter.screen.js'

test('waits for the first frame and turns semantics on through the placeholder', async ({ page, flutterGreeter }) => {
  await flutterGreeter.open()
  expect(await page.evaluate((flag) => (window as unknown as Record<string, unknown>)[flag], FLUTTER_FIRST_FRAME_FLAG)).toBe(true)
  await expect(page.locator('flt-semantics').first()).toBeAttached()
  await expect(page.locator('flt-semantics-placeholder')).toHaveCount(0)
})

test('the hook waits on a page that the test opens itself, not only on the page fixture', async ({ context }) => {
  const second = await context.newPage()
  const screen = new FlutterGreeterScreen(second)
  await screen.open()
  await screen.verifySemanticsOn()
})
