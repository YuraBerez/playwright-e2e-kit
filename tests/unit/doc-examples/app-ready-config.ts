// playwright.config.ts
import { nuxtReady } from '@yuraberez/playwright-e2e-kit'
import { defineE2EConfig } from '@yuraberez/playwright-e2e-kit/config'

export default defineE2EConfig({ testDir: './e2e' }, { appReady: nuxtReady })
