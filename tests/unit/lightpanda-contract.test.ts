import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'

// `lightpandaTest()` swaps `playwright.chromium.launch()` and leaves Playwright's own `browser`
// fixture in place (src/lightpanda/fixture.ts). That works only while the `browser` fixture
// launches through `playwright[browserName].launch()`, and connects (not launches) when
// `connectOptions` is set. Both are internals of Playwright: this test reads the installed
// fixture, so an upgrade that changes them fails here (CI runs it on the pinned and the latest
// Playwright), not in a consumer's Lightpanda project.
const require = createRequire(import.meta.url)
const fixtures = readFileSync(join(dirname(require.resolve('playwright/package.json')), 'lib', 'index.js'), 'utf8')
const browserFixture = /\n\s*browser: \[async \(\{([^}]*)\}[\s\S]*?\n\s*\}, \{ scope: "worker"/.exec(fixtures)

describe('Playwright browser fixture (the contract of lightpandaTest)', () => {
  it('exists and depends on playwright, browserName and connectOptions', () => {
    expect(browserFixture, 'no `browser` worker fixture found in playwright/lib/index.js').not.toBeNull()
    expect(browserFixture![1]).toMatch(/\bplaywright\b/)
    expect(browserFixture![1]).toMatch(/\bbrowserName\b/)
    expect(browserFixture![1]).toMatch(/\bconnectOptions\b/)
  })

  it('launches through playwright[browserName].launch(), and connects only with connectOptions', () => {
    const body = browserFixture![0]
    expect(body).toMatch(/playwright\[browserName\]\.launch\(/)
    expect(body).toMatch(/if \(connectOptions\)[\s\S]*playwright\[browserName\]\.connect\(/)
  })
})
