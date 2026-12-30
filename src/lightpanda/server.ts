import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { createServer } from 'node:net'
import { homedir } from 'node:os'
import { join } from 'node:path'

export interface LightpandaServerOptions {
  /**
   * Path of the `lightpanda` binary. Default: `LIGHTPANDA_EXECUTABLE_PATH`, else the folder that
   * `npx @lightpanda/browser install` writes to (`~/.cache/lightpanda-node/lightpanda`).
   */
  executablePath?: string
  /** Extra `lightpanda serve` arguments, for example `['--load-resources', 'stylesheet']`. */
  args?: readonly string[]
  /** Time for the CDP server to answer. Default 10 s. */
  startTimeout?: number
}

/** One `lightpanda serve` process. */
export interface LightpandaServer {
  /** The CDP WebSocket endpoint, for `chromium.connectOverCDP()`. */
  wsEndpoint: string
  /** Stops the process: SIGTERM, then SIGKILL after 5 s. */
  close(): Promise<void>
}

const KILL_AFTER_MS = 5_000

/** The binary that `launchLightpanda()` starts when `executablePath` is not set. */
export function lightpandaExecutablePath(options: Pick<LightpandaServerOptions, 'executablePath'> = {}): string {
  return options.executablePath ?? process.env.LIGHTPANDA_EXECUTABLE_PATH ?? join(homedir(), '.cache', 'lightpanda-node', 'lightpanda')
}

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer()
    server.unref()
    server.on('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      server.close(() => (typeof address === 'object' && address ? resolve(address.port) : reject(new Error('no port'))))
    })
  })
}

/** True when the CDP server on `port` answers and is a Lightpanda (not another process on the port). */
async function isLightpanda(port: number): Promise<boolean> {
  try {
    const response = await fetch(`http://127.0.0.1:${port}/json/version`, { signal: AbortSignal.timeout(1_000) })
    if (!response.ok) return false
    const version = (await response.json()) as Record<string, unknown>
    return 'Lightpanda-Version' in version || String(version.Browser).startsWith('Lightpanda')
  } catch {
    return false
  }
}

/** A start attempt that lost its port to another process between `freePort()` and the bind. */
const PORT_TAKEN = /AddressInUse|address already in use|EADDRINUSE/i
const START_ATTEMPTS = 3
/** How long the process must stay up after its CDP server answered: a process that lost the bind exits within it. */
const BIND_GRACE_MS = 100

/**
 * Kills `child` when the worker process dies without its teardown (SIGKILL, a crash): a `process.on('exit')`
 * handler does not run then. A small detached Node process polls both pids.
 */
function startWatchdog(child: number): () => void {
  const script = `const [parent, child] = process.argv.slice(1).map(Number)
const alive = (pid) => { try { process.kill(pid, 0); return true } catch { return false } }
setInterval(() => {
  if (!alive(child)) process.exit(0)
  if (!alive(parent)) { try { process.kill(child, 'SIGKILL') } catch {} process.exit(0) }
}, 1000)`
  const watchdog = spawn(process.execPath, ['-e', script, String(process.pid), String(child)], { detached: true, stdio: 'ignore' })
  watchdog.on('error', () => undefined)
  watchdog.unref()
  return () => {
    if (watchdog.exitCode === null) watchdog.kill('SIGKILL')
  }
}

/**
 * Starts `lightpanda serve` on a free local port and resolves when its CDP server answers.
 * `--cdp-allow-timezone-override` is always on, so the `timezoneId` of the Playwright context
 * applies (the kit pins `UTC`). The process is killed when the worker process exits, also when
 * Playwright stops the worker without its teardown. When another process takes the port first,
 * it starts again on a new port (up to 3 times).
 */
export async function launchLightpanda(options: LightpandaServerOptions = {}): Promise<LightpandaServer> {
  const executable = lightpandaExecutablePath(options)
  if (!existsSync(executable)) {
    throw new Error(
      `lightpanda binary not found at ${executable}. Run \`npx @lightpanda/browser install\` or set LIGHTPANDA_EXECUTABLE_PATH.`,
    )
  }
  for (let attempt = 1; ; attempt++) {
    try {
      return await startOnce(executable, options)
    } catch (error) {
      if (attempt >= START_ATTEMPTS || !(error instanceof Error && PORT_TAKEN.test(error.message))) throw error
    }
  }
}

async function startOnce(executable: string, options: LightpandaServerOptions): Promise<LightpandaServer> {
  const port = await freePort()
  const child = spawn(
    executable,
    ['serve', '--host', '127.0.0.1', '--port', String(port), '--cdp-allow-timezone-override', ...(options.args ?? [])],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  )
  let stderr = ''
  child.stderr.setEncoding('utf8').on('data', (chunk: string) => {
    // Keep the tail only: enough for a start failure, bounded for a long worker.
    stderr = (stderr + chunk).slice(-4000)
  })
  // `error`: the binary cannot start (for example EACCES); `exit` does not come then.
  let failure: string | undefined
  let ended = false
  const exited = new Promise<void>((resolve) => {
    child.once('error', (error) => {
      failure = `lightpanda could not start ${executable}: ${error.message}`
      ended = true
      resolve()
    })
    child.once('exit', (code, signal) => {
      failure ??= `lightpanda exited with ${code !== null ? `code ${code}` : `signal ${signal}`}.`
      ended = true
      resolve()
    })
  })
  const killOnExit = () => {
    if (!ended) child.kill('SIGKILL')
  }
  process.once('exit', killOnExit)
  const stopWatchdog = child.pid === undefined ? () => undefined : startWatchdog(child.pid)
  const close = async (): Promise<void> => {
    if (!ended) {
      child.kill('SIGTERM')
      const timer = setTimeout(() => child.kill('SIGKILL'), KILL_AFTER_MS)
      await exited
      clearTimeout(timer)
    }
    stopWatchdog()
    process.removeListener('exit', killOnExit)
  }
  const timeout = options.startTimeout ?? 10_000
  const deadline = Date.now() + timeout
  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
  for (;;) {
    // An answer counts only while our process runs: another Lightpanda (of another worker) can
    // hold the port when ours lost the bind.
    if (!ended && (await isLightpanda(port))) {
      await sleep(BIND_GRACE_MS)
      if (!ended) break
    }
    const error = ended ? `${failure}\n${stderr}` : Date.now() > deadline ? `lightpanda did not answer on port ${port} in ${timeout} ms.\n${stderr}` : undefined
    if (error) {
      await close()
      throw new Error(error.trimEnd())
    }
    await sleep(50)
  }
  return { wsEndpoint: `ws://127.0.0.1:${port}`, close }
}
