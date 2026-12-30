import type { Browser, BrowserContext, Page, WorkerInfo } from '@playwright/test';
import type { TestFixture, Use, WorkerFixture } from './fixture-types.js';
/** The cookies and origin storage of a signed-in session, as `context.storageState()` returns it. */
export type SessionState = Awaited<ReturnType<BrowserContext['storageState']>>;
/** The signed-in session of one worker (the `workerSession` worker fixture of `sessionPerWorker`). */
export interface WorkerSession {
    /** The state that the next test of this worker starts with. */
    state: SessionState;
    /** `workerInfo.parallelIndex` of the worker that signed in. */
    parallelIndex: number;
}
export interface SessionPerWorkerOptions {
    /**
     * Signs in on `page`, a fresh page in a context with no storage state (and the project's
     * `baseURL`). Use `workerInfo.parallelIndex` to pick one account per worker if the app allows
     * only one session per account. The kit saves the page's context state when it returns.
     */
    signIn: (args: {
        page: Page;
        workerInfo: WorkerInfo;
    }) => Promise<void>;
    /**
     * Save the context state back at the end of each test, so the next test of the worker starts
     * with the latest tokens. Turn it on when the app rotates its refresh token: the saved token is
     * used up by the first refresh, and a reuse revokes the session. A test that signs out or
     * changes the session must then set its own `storageState` with `test.use()` (that test is not
     * saved back). Default `false`.
     */
    saveAfterEachTest?: boolean;
    /** Also save IndexedDB (Playwright 1.51+), for apps that keep their tokens there. Default `false`. */
    indexedDB?: boolean;
}
/** Test fixtures of `sessionPerWorker`: the `storageState` override and the auto save-back fixture. */
export interface SessionPerWorkerFixtures {
    workerSessionSave: void;
}
/** Worker fixtures of `sessionPerWorker`. */
export interface SessionPerWorkerWorkerFixtures {
    workerSession: WorkerSession;
}
/**
 * Signs in once per worker and starts each test of that worker signed in: `workerSession` (a
 * worker fixture) runs `signIn` on a fresh page and keeps the state; `storageState` gives it to
 * each test's context. The fixtures of `sessionPerWorkerTest()`.
 *
 * One state per worker, not one for the whole run: workers that share one saved session share one
 * refresh token, and an app that rotates refresh tokens revokes the session when a second worker
 * uses the token that the first one already used.
 */
export declare function sessionPerWorker(options: SessionPerWorkerOptions): {
    workerSession: WorkerFixture<WorkerSession, {
        browser: Browser;
    }, {
        scope: "worker";
    }>;
    storageState: ({ workerSession }: {
        workerSession: WorkerSession;
    }, use: Use<SessionState>) => Promise<void>;
    workerSessionSave: TestFixture<void, {
        context: BrowserContext;
        storageState: unknown;
        workerSession: WorkerSession;
    }, {
        auto: true;
    }>;
};
//# sourceMappingURL=session.d.ts.map