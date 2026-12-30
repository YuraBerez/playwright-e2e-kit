// playwright.config.ts
import { flutterConfig } from '@yuraberez/playwright-e2e-kit/flutter'

export default flutterConfig({ testDir: './e2e', use: { baseURL: 'http://localhost:8080' } })
