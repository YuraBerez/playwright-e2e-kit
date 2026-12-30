// fixtures/app.ts
import { mergeTests } from '@playwright/test'
import { errorGuardTest } from '@yuraberez/playwright-e2e-kit'
import { flutterErrorAllowList, flutterTest } from '@yuraberez/playwright-e2e-kit/flutter'

export const test = mergeTests(
  flutterTest, // instead of appReadyTest
  errorGuardTest({ allow: flutterErrorAllowList }),
)
