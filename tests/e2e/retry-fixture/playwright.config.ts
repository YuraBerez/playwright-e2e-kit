// Used only by self-tests/react/retries.test.ts: a tiny suite run with the kit's CI policy
// (`ci: true`, whatever the environment). Its output goes next to the main run's
// (tests/e2e/test-results/), so CI uploads it with the report when the self-test fails.
import { defineE2EConfig } from '@yuraberez/playwright-e2e-kit/config'

export default defineE2EConfig({ testDir: '.', outputDir: '../test-results/retry-fixture', reporter: [['json']] }, { ci: true })
