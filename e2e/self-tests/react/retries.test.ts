// Self-test (Playwright 1.66+): the kit's CI policy retries an infrastructure failure and nothing
// else. A child run executes `retry-fixture/` with `CI=1` and the JSON reporter.
import { spawnSync } from 'node:child_process'
import { expect, test } from '@playwright/test'

type Report = { suites: { specs: { title: string; tests: { status: string; results: unknown[] }[] }[] }[] }

// eslint-disable-next-line no-empty-pattern
test('CI retries an infrastructure failure, not an assertion failure', async ({}, testInfo) => {
  test.skip(Number(testInfo.config.version.split('.')[1]) < 66, 'conditional retries need Playwright 1.66')
  const config = new URL('../../retry-fixture/playwright.config.ts', import.meta.url).pathname
  const run = spawnSync('npx', ['playwright', 'test', '-c', config], {
    encoding: 'utf8',
    env: { ...process.env, CI: '1' },
  })
  const specs = (JSON.parse(run.stdout) as Report).suites.flatMap((suite) => suite.specs)
  const test_ = (title: string) => specs.find((spec) => spec.title === title)!.tests[0]!
  const infra = test_('infra failure on the first attempt')
  expect(infra.status).toBe('flaky')
  expect(infra.results).toHaveLength(2)
  const assertion = test_('assertion failure')
  expect(assertion.status).toBe('unexpected')
  expect(assertion.results).toHaveLength(1)
  // The infra retry passed, so only the assertion failure makes the run red.
  expect(run.status).toBe(1)
})
