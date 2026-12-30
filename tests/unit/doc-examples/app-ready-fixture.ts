// fixtures/app.ts
import { mergeTests } from '@playwright/test'
import { appReadyTest, errorGuardTest } from '@yuraberez/playwright-e2e-kit'

export const test = mergeTests(appReadyTest, errorGuardTest())
