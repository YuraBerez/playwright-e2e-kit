// Self-test (raw page, not a spec): the app-ready hook of `appReadyTest` is registered for the
// whole context, so `BaseScreen` waits for it on a page that the test opens itself and on a
// popup, not only on the `page` fixture.
import { expect } from '@playwright/test'
import { appReadyTest, defineAppReady } from '@yuraberez/playwright-e2e-kit'
import { WebGreeterScreen } from '../../screens/greeter.screen.js'

const test = appReadyTest
const waited: string[] = []
const recording = defineAppReady(async (page) => {
  waited.push(new URL(page.url()).pathname)
})

test.use({ appReady: recording })

test('waits on the page fixture, on a new page and on a popup', async ({ page, context }) => {
  waited.length = 0
  await new WebGreeterScreen(page).open()
  const second = await context.newPage()
  await new WebGreeterScreen(second).open()
  const [popup] = await Promise.all([context.waitForEvent('page'), page.evaluate(() => window.open('/', '_blank'))])
  await new WebGreeterScreen(popup).open()
  expect(waited).toEqual(['/', '/', '/'])
})
