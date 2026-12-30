// e2e/fixtures/app.ts
import { expect, mergeTests } from '@playwright/test'
import { errorGuardTest } from '@yuraberez/playwright-e2e-kit'
import { lightpandaTest } from '@yuraberez/playwright-e2e-kit/lightpanda'

export const test = mergeTests(lightpandaTest(), errorGuardTest())

// e2e/specs/sign-in.spec.ts: a negative path, no pixels. It runs in Lightpanda.
test('shows an error for a wrong password', { tag: '@lightpanda' }, async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Password').fill('wrong')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('alert')).toHaveText('Wrong email or password')
})
