/**
 * Collects cleanup tasks while a test runs and runs them at teardown, last-in first-out (a child
 * resource is removed before its parent). A failing task does not stop the others.
 */
export class CleanupRegistry {
    tasks = [];
    /** Registers a cleanup task. `label` names it in the failure report. */
    add(label, run) {
        this.tasks.push({ label, run });
    }
    /** Number of tasks not yet run. */
    get size() {
        return this.tasks.length;
    }
    /** Runs every task (LIFO) and returns the failures. The registry is empty afterwards. */
    async runAll() {
        const failures = [];
        while (this.tasks.length > 0) {
            const task = this.tasks.pop();
            try {
                await task.run();
            }
            catch (error) {
                failures.push({ label: task.label, error });
            }
        }
        return failures;
    }
}
/** Readable report of cleanup failures. */
export function formatCleanupFailures(failures) {
    const lines = failures.map((f, i) => `  ${i + 1}. ${f.label}: ${f.error instanceof Error ? f.error.message : String(f.error)}`);
    return `Cleanup: ${failures.length} task(s) failed:\n${lines.join('\n')}`;
}
/**
 * A fixture function that creates a fresh resource, hands it to the test (or the worker) and
 * destroys it at teardown, also when the test failed.
 */
export function resourceFixture(factory) {
    return async ({ browserName: _browserName }, use) => {
        const resource = await factory.create();
        try {
            await use(resource);
        }
        finally {
            await factory.destroy(resource);
        }
    };
}
/** `resourceFixture` with `scope: 'worker'`: one resource per worker, shared by its tests. */
export function workerResourceFixture(factory) {
    return [resourceFixture(factory), { scope: 'worker' }];
}
/** A fixture function that gives the test a `CleanupRegistry` and runs it at teardown. */
export function cleanupFixture(options = {}) {
    const warnOnly = options.onFailure === 'warn';
    return async ({ browserName: _browserName }, use, testInfo) => {
        const registry = new CleanupRegistry();
        let failures;
        try {
            await use(registry);
        }
        finally {
            // Runs also when the test failed; the test's own error stays the reported one.
            failures = await registry.runAll();
            if (failures.length > 0 && warnOnly) {
                console.warn(formatCleanupFailures(failures));
                testInfo?.annotations.push({ type: 'cleanup-failure', description: formatCleanupFailures(failures) });
            }
        }
        if (failures.length > 0 && !warnOnly)
            throw new Error(formatCleanupFailures(failures));
    };
}
//# sourceMappingURL=data.js.map