import { test } from '@playwright/test'

// Playwright needs a destructuring pattern as the first parameter.
// eslint-disable-next-line no-empty-pattern
test('infra failure on the first attempt', ({}, testInfo) => {
  if (testInfo.retry === 0) throw new Error('page.goto: Target crashed')
})
