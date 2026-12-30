// fixtures/app.ts
import { mergeTests } from '@playwright/test'
import { appReadyTest, errorGuardTest } from 'playwright-e2e-kit'

export const test = mergeTests(appReadyTest, errorGuardTest())
