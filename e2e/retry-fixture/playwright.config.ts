// Used only by self-tests/react/retries.test.ts: a tiny suite run with the kit's CI policy.
import { defineE2EConfig } from 'playwright-e2e-kit/config'

export default defineE2EConfig({ testDir: '.', outputDir: '../../test-results/retry-fixture', reporter: [['json']] }, { ci: true })
