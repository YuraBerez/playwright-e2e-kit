// fixtures/app.ts
import { mergeTests } from '@playwright/test'
import { errorGuardTest } from '@yuraberez/playwright-e2e-kit'
import { composeErrorAllowList, composeTest } from '@yuraberez/playwright-e2e-kit/compose'

export const test = mergeTests(
  composeTest, // instead of appReadyTest
  errorGuardTest({ allow: composeErrorAllowList }),
)
