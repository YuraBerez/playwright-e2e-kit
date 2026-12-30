import { describe, expect, it, vi } from 'vitest'
import type { BrowserContext, Page } from '@playwright/test'
import {
  angularBootstrapped,
  angularReady,
  defineAppReady,
  domContentReady,
  getAppReady,
  nuxtReady,
  registerAppReady,
  setAppReady,
} from '../../src/core/app-ready.js'
import { baseConfig, defineE2EConfig } from '../../src/core/config.js'

const context = () => ({}) as unknown as BrowserContext
const page = (ctx: BrowserContext = context()) => ({ context: () => ctx }) as unknown as Page
const hookOf = () => ({ wait: vi.fn(async () => undefined) })


describe('registry', () => {
  it('stores, returns and removes a hook per page', () => {
    const a = page()
    const b = page()
    const hook = hookOf()
    expect(getAppReady(a)).toBeUndefined()
    setAppReady(a, hook)
    expect(getAppReady(a)).toBe(hook)
    expect(getAppReady(b)).toBeUndefined()
    setAppReady(a, undefined)
    expect(getAppReady(a)).toBeUndefined()
  })

  it('gives every page of a context the context hook, and a page hook wins', () => {
    const ctx = context()
    const first = page(ctx)
    const popup = page(ctx)
    const other = page()
    const forContext = hookOf()
    const forPage = hookOf()
    setAppReady(ctx, forContext)
    expect(getAppReady(first)).toBe(forContext)
    expect(getAppReady(popup)).toBe(forContext)
    expect(getAppReady(other)).toBeUndefined()
    setAppReady(popup, forPage)
    expect(getAppReady(popup)).toBe(forPage)
    setAppReady(ctx, undefined)
    expect(getAppReady(first)).toBeUndefined()
  })
})

describe('defineAppReady', () => {
  it('makes a hook object, and with() fixes its options', async () => {
    const wait = vi.fn(async (_page: Page, _options?: { timeout?: number }) => undefined)
    const hook = defineAppReady(wait)
    const p = page()
    await hook.wait(p)
    await hook.with({ timeout: 5 }).wait(p)
    expect(wait.mock.calls).toEqual([
      [p, undefined],
      [p, { timeout: 5 }],
    ])
    // Not a function: Playwright takes it as an option value, not as a fixture function.
    expect(typeof hook).toBe('object')
  })
})

describe('helpers', () => {
  it('domContentReady waits for domcontentloaded, not networkidle', async () => {
    const waitForLoadState = vi.fn(async () => undefined)
    await domContentReady.wait({ waitForLoadState } as unknown as Page)
    expect(waitForLoadState).toHaveBeenCalledWith('domcontentloaded')
  })

  it('nuxtReady waits for a hydrated Nuxt app', async () => {
    const waitForFunction = vi.fn(async () => undefined)
    await nuxtReady.wait({ waitForFunction } as unknown as Page)
    const fn = (waitForFunction.mock.calls[0] as unknown as [() => boolean])[0]
    const g = globalThis as unknown as { window?: unknown }
    g.window = {}
    expect(fn()).toBe(false)
    g.window = { useNuxtApp: () => ({ isHydrating: true }) }
    expect(fn()).toBe(false)
    g.window = { useNuxtApp: () => ({ isHydrating: false }) }
    expect(fn()).toBe(true)
    delete g.window
  })

  it('angularReady waits for stable testabilities, else for the ng-version root', async () => {
    const waitForFunction = vi.fn(async () => undefined)
    await angularReady.wait({ waitForFunction } as unknown as Page)
    const fn = (waitForFunction.mock.calls[0] as unknown as [() => boolean])[0]
    const g = globalThis as unknown as { window?: unknown; document?: unknown }
    const doc = (root: boolean) => ({ querySelector: (s: string) => (root && s === '[ng-version]' ? {} : null) })
    // Zoneless production build: no testabilities, the bootstrapped root has ng-version.
    g.window = {}
    g.document = doc(false)
    expect(fn()).toBe(false)
    g.document = doc(true)
    expect(fn()).toBe(true)
    // An empty testability list falls back to ng-version too.
    g.window = { getAllAngularTestabilities: () => [] }
    expect(fn()).toBe(true)
    // With testabilities, every one must be stable (ng-version alone is not enough).
    g.window = { getAllAngularTestabilities: () => [{ isStable: () => true }, { isStable: () => false }] }
    expect(fn()).toBe(false)
    g.window = { getAllAngularTestabilities: () => [{ isStable: () => true }, { isStable: () => true }] }
    g.document = doc(false)
    expect(fn()).toBe(true)
    delete g.window
    delete g.document
  })

  it('angularBootstrapped waits for the ng-version root, not for stability', async () => {
    const waitForFunction = vi.fn(async () => undefined)
    await angularBootstrapped.wait({ waitForFunction } as unknown as Page)
    const fn = (waitForFunction.mock.calls[0] as unknown as [() => boolean])[0]
    const g = globalThis as unknown as { window?: unknown; document?: unknown }
    const doc = (root: boolean) => ({ querySelector: (s: string) => (root && s === '[ng-version]' ? {} : null) })
    // Testabilities that never become stable (SignalR, timers) do not matter.
    g.window = { getAllAngularTestabilities: () => [{ isStable: () => false }] }
    g.document = doc(false)
    expect(fn()).toBe(false)
    g.document = doc(true)
    expect(fn()).toBe(true)
    delete g.window
    delete g.document
  })
})

describe('appReadyTest', () => {
  it('registers the option for the whole context, so a popup gets it too', async () => {
    const ctx = context()
    const hook = hookOf()
    await registerAppReady({ context: ctx, appReady: hook }, async (c) => {
      expect(c).toBe(ctx)
      expect(getAppReady(page(ctx))).toBe(hook)
    })
  })

  it('keeps the destructured first argument Playwright requires', () => {
    expect(registerAppReady.toString()).toMatch(/^async function registerAppReady\(\{/)
  })
})

describe('config', () => {
  it('sets no appReady by default', () => {
    expect(baseConfig().use).not.toHaveProperty('appReady')
  })

  it('sets the hook object as the option in use, as it is', () => {
    const hook = hookOf()
    expect((baseConfig({ appReady: hook }).use as Record<string, unknown>).appReady).toBe(hook)
    expect((defineE2EConfig({}, { appReady: hook }).use as Record<string, unknown>).appReady).toBe(hook)
  })
})
