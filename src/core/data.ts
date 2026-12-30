import type { TestInfo } from '@playwright/test'
import type { NoDeps, Use, WorkerFixture } from './fixture-types.js'

/**
 * Data layer: test state is set up through a back door (an HTTP test-data API, a database seed),
 * not through the UI, and is removed after the test. An app implements `ResourceFactory` for each
 * kind of test data; fixtures wrap it with automatic cleanup.
 */
export interface ResourceFactory<T> {
  /** Creates one fresh resource for one test. */
  create(): Promise<T> | T
  /** Removes it. Must tolerate a resource that is already gone. */
  destroy(resource: T): Promise<void> | void
}

export interface CleanupFailure {
  label: string
  error: unknown
}

/**
 * Collects cleanup tasks while a test runs and runs them at teardown, last-in first-out (a child
 * resource is removed before its parent). A failing task does not stop the others.
 */
export class CleanupRegistry {
  private readonly tasks: { label: string; run: () => Promise<void> | void }[] = []

  /** Registers a cleanup task. `label` names it in the failure report. */
  add(label: string, run: () => Promise<void> | void): void {
    this.tasks.push({ label, run })
  }

  /** Number of tasks not yet run. */
  get size(): number {
    return this.tasks.length
  }

  /** Runs every task (LIFO) and returns the failures. The registry is empty afterwards. */
  async runAll(): Promise<CleanupFailure[]> {
    const failures: CleanupFailure[] = []
    while (this.tasks.length > 0) {
      const task = this.tasks.pop()!
      try {
        await task.run()
      } catch (error) {
        failures.push({ label: task.label, error })
      }
    }
    return failures
  }
}

/** Readable report of cleanup failures. */
export function formatCleanupFailures(failures: readonly CleanupFailure[]): string {
  const lines = failures.map(
    (f, i) => `  ${i + 1}. ${f.label}: ${f.error instanceof Error ? f.error.message : String(f.error)}`,
  )
  return `Cleanup: ${failures.length} task(s) failed:\n${lines.join('\n')}`
}

/**
 * A fixture function that creates a fresh resource, hands it to the test (or the worker) and
 * destroys it at teardown, also when the test failed.
 */
export function resourceFixture<T>(factory: ResourceFactory<T>) {
  return async ({ browserName: _browserName }: NoDeps, use: Use<T>): Promise<void> => {
    const resource = await factory.create()
    try {
      await use(resource)
    } finally {
      await factory.destroy(resource)
    }
  }
}

/** `resourceFixture` with `scope: 'worker'`: one resource per worker, shared by its tests. */
export function workerResourceFixture<T>(factory: ResourceFactory<T>): WorkerFixture<T, NoDeps, { scope: 'worker' }> {
  return [resourceFixture(factory), { scope: 'worker' }]
}

export interface CleanupFixtureOptions {
  /**
   * `throw` (default) fails the test when a cleanup task fails: the data it should remove is
   * left behind. `warn` logs the failures and adds them to the report as a `cleanup-failure`
   * annotation, and the test stays green.
   */
  onFailure?: 'warn' | 'throw'
}

/** A fixture function that gives the test a `CleanupRegistry` and runs it at teardown. */
export function cleanupFixture(options: CleanupFixtureOptions = {}) {
  const warnOnly = options.onFailure === 'warn'
  return async ({ browserName: _browserName }: NoDeps, use: Use<CleanupRegistry>, testInfo?: TestInfo): Promise<void> => {
    const registry = new CleanupRegistry()
    let failures: CleanupFailure[]
    try {
      await use(registry)
    } finally {
      // Runs also when the test failed; the test's own error stays the reported one.
      failures = await registry.runAll()
      if (failures.length > 0 && warnOnly) {
        console.warn(formatCleanupFailures(failures))
        testInfo?.annotations.push({ type: 'cleanup-failure', description: formatCleanupFailures(failures) })
      }
    }
    if (failures.length > 0 && !warnOnly) throw new Error(formatCleanupFailures(failures))
  }
}
