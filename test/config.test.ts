import { afterEach, describe, expect, it, vi } from 'vitest'
import { baseConfig, defineE2EConfig, INFRA_RETRY_PATTERNS, NETWORK_RETRY_PATTERNS, quarantineGrepInvert } from '../src/core/config.js'
import { DEFAULT_LOCALE, DEFAULT_TIMEZONE, deterministicUse } from '../src/core/determinism.js'

afterEach(() => vi.unstubAllEnvs())

describe('deterministicUse', () => {
  it('pins UTC and en-US unless overridden', () => {
    expect(deterministicUse()).toEqual({ timezoneId: DEFAULT_TIMEZONE, locale: DEFAULT_LOCALE })
    expect(DEFAULT_TIMEZONE).toBe('UTC')
    expect(DEFAULT_LOCALE).toBe('en-US')
    expect(deterministicUse({ locale: 'de-DE' })).toEqual({ timezoneId: 'UTC', locale: 'de-DE' })
  })
})

describe('quarantineGrepInvert', () => {
  it('excludes @quarantine unless E2E_QUARANTINE=include', () => {
    vi.stubEnv('E2E_QUARANTINE', '')
    expect(quarantineGrepInvert()).toEqual([/@quarantine/])
    vi.stubEnv('E2E_QUARANTINE', 'include')
    expect(quarantineGrepInvert()).toEqual([])
  })

  it('takes explicit options', () => {
    expect(quarantineGrepInvert({ includeQuarantine: false, quarantineTag: /@flaky/ })).toEqual([/@flaky/])
    expect(quarantineGrepInvert({ includeQuarantine: true })).toEqual([])
  })
})

describe('baseConfig', () => {
  it('local: no retries, list reporter, default workers', () => {
    const config = baseConfig({ ci: false })
    expect(config).toMatchObject({
      testMatch: ['specs/**/*.spec.ts', 'self-tests/**/*.test.ts'],
      testIgnore: ['**/__tests__/**'],
      fullyParallel: true,
      forbidOnly: false,
      retries: 0,
      failOnFlakyTests: false,
      workers: undefined,
      reporter: [['list']],
      use: { trace: 'retain-on-failure', timezoneId: 'UTC', locale: 'en-US' },
    })
  })

  it('CI before 1.66: one retry, flaky fails, two workers, html report', () => {
    const config = baseConfig({ ci: true, playwrightVersion: '1.65.3' })
    expect(config.retryStrategy).toBeUndefined()
    expect(config).toMatchObject({
      forbidOnly: true,
      retries: 1,
      failOnFlakyTests: true,
      workers: 2,
      reporter: [['list'], ['html', { open: 'never' }]],
    })
  })

  it('reads CI from the environment by default', () => {
    vi.stubEnv('CI', '1')
    expect(baseConfig().retries).toEqual(expect.any(Array))
    vi.stubEnv('CI', '')
    expect(baseConfig().retries).toBe(0)
  })
})

describe('retry policy', () => {
  const infra = (retries: unknown) => retries as { count: number; condition: RegExp }[]
  const ci = { ci: true, playwrightVersion: '1.66.0' }

  it('CI 1.66+: retries only infrastructure failures, 3 times, deferred, flaky stays green', () => {
    const config = baseConfig(ci)
    expect(infra(config.retries).map((r) => r.condition)).toEqual([...INFRA_RETRY_PATTERNS])
    expect(infra(config.retries).every((r) => r.count === 3)).toBe(true)
    expect(config.failOnFlakyTests).toBe(false)
    expect(config.retryStrategy).toBe('deferred')
  })

  it('matches infrastructure messages and not assertion or timeout failures', () => {
    const retried = (message: string) => infra(baseConfig(ci).retries).some((r) => r.condition.test(message))
    for (const message of [
      'page.goto: Target crashed',
      'page.click: Page crashed',
      'locator.click: Target page, context or browser has been closed',
      'Error: worker process exited unexpectedly (code=null, signal=SIGKILL)',
      'page.goto: net::ERR_NETWORK_CHANGED at https://x.test/',
    ]) expect(retried(message), message).toBe(true)
    for (const message of [
      'Error: expect(locator).toBeVisible() failed',
      'Test timeout of 30000ms exceeded.',
      'locator.click: Timeout 5000ms exceeded.',
      'page.goto: net::ERR_CONNECTION_REFUSED at https://x.test/',
      'page.goto: net::ERR_CONNECTION_RESET at https://x.test/',
      'read ECONNRESET',
      'browserContext.newPage: Browser closed',
    ]) expect(retried(message), message).toBe(false)
  })

  it('NETWORK_RETRY_PATTERNS is opt-in through extraInfraRetryPatterns', () => {
    const retried = (message: string) =>
      infra(baseConfig({ ...ci, extraInfraRetryPatterns: [...NETWORK_RETRY_PATTERNS] }).retries).some((r) => r.condition.test(message))
    for (const message of [
      'page.goto: net::ERR_CONNECTION_RESET at https://x.test/',
      'read ECONNRESET',
      'browserContext.newPage: Browser closed',
      'page.goto: Target crashed',
    ]) expect(retried(message), message).toBe(true)
    expect(retried('Error: expect(locator).toBeVisible() failed')).toBe(false)
  })

  it('later 1.x versions and 2.x keep the mode, 1.65 and unknown versions do not', () => {
    expect(baseConfig({ ci: true, playwrightVersion: '1.70.2' }).retryStrategy).toBe('deferred')
    expect(baseConfig({ ci: true, playwrightVersion: '2.0.0' }).retryStrategy).toBe('deferred')
    expect(baseConfig({ ci: true, playwrightVersion: '1.65.9' }).retries).toBe(1)
    expect(baseConfig({ ci: true, playwrightVersion: 'nope' }).retries).toBe(1)
  })

  it('detects the installed Playwright (1.66+ in this repo)', () => {
    expect(baseConfig({ ci: true }).retryStrategy).toBe('deferred')
  })

  it('local: no retries on any version', () => {
    expect(baseConfig({ ci: false, playwrightVersion: '1.66.0' })).toMatchObject({ retries: 0, failOnFlakyTests: false })
    expect(baseConfig({ ci: false, playwrightVersion: '1.66.0' }).retryStrategy).toBeUndefined()
  })

  it('takes a retry count and extra patterns', () => {
    const config = baseConfig({ ...ci, infraRetries: 2, extraInfraRetryPatterns: [/Gateway Timeout/] })
    const retries = infra(config.retries)
    expect(retries).toHaveLength(INFRA_RETRY_PATTERNS.length + 1)
    expect(retries.every((r) => r.count === 2)).toBe(true)
    expect(retries.at(-1)?.condition).toEqual(/Gateway Timeout/)
  })

  it('infraRetries false or 0 turns the mode off (the pre-1.66 policy)', () => {
    for (const infraRetries of [false, 0] as const) {
      const config = baseConfig({ ...ci, infraRetries })
      expect(config).toMatchObject({ retries: 1, failOnFlakyTests: true })
      expect(config.retryStrategy).toBeUndefined()
    }
  })

  it('host overrides of retries and failOnFlakyTests win', () => {
    const config = defineE2EConfig({ retries: 2, failOnFlakyTests: true }, ci)
    expect(config).toMatchObject({ retries: 2, failOnFlakyTests: true, retryStrategy: 'deferred' })
  })
})

describe('defineE2EConfig', () => {
  it('lets the app replace top-level keys and merges use', () => {
    const config = defineE2EConfig(
      { testDir: './e2e', timeout: 5_000, use: { baseURL: 'https://localhost:1', locale: 'fr-FR' } },
      { ci: false, determinism: { timezoneId: 'Europe/Paris' } },
    )
    expect(config.testDir).toBe('./e2e')
    expect(config.timeout).toBe(5_000)
    expect(config.retries).toBe(0)
    expect(config.use).toEqual({ trace: 'retain-on-failure', timezoneId: 'Europe/Paris', locale: 'fr-FR', baseURL: 'https://localhost:1' })
  })

  it('works without use', () => {
    expect(defineE2EConfig({}, { ci: true }).use).toEqual({ trace: 'retain-on-failure', timezoneId: 'UTC', locale: 'en-US' })
  })
})
