import { expect, test } from '@playwright/test'

// Separate file: Playwright puts a code frame in the error message, and the retry condition
// matches the whole message. A pattern text in a neighbouring line would trigger a retry.
test('assertion failure', () => {
  expect(1).toBe(2)
})
