#!/usr/bin/env node
// Static server of the fixture apps: the same server that the reusable workflow
// .github/workflows/compose-e2e.yml gives consumers (it writes it with a heredoc, because a
// consumer's run has only its own repository). This file runs that heredoc as it is, so the kit's
// own e2e run tests the server that consumers get, not a copy (tests/unit/compose-e2e-server.test.ts
// tests it too).
// Usage: node tests/e2e/serve-static.mjs <dir> <port>
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const [dir, port] = process.argv.slice(2)
if (!dir || !port) {
  console.error('Usage: node tests/e2e/serve-static.mjs <dir> <port>')
  process.exit(2)
}
const workflow = readFileSync(new URL('../../.github/workflows/compose-e2e.yml', import.meta.url), 'utf8')
const heredoc = /cat > "\$RUNNER_TEMP\/serve-compose\.mjs" <<'EOF'\n([\s\S]*?)\n\s*EOF\n/.exec(workflow)
if (!heredoc) throw new Error('compose-e2e.yml: the serve-compose.mjs heredoc is missing')
const file = join(mkdtempSync(join(tmpdir(), 'serve-static-')), 'serve-compose.mjs')
writeFileSync(file, heredoc[1].replace(/^ {10}/gm, ''))
// The server reads its arguments from process.argv: <dir> <port> <base path>.
process.argv = [process.argv[0], file, dir, port, '/']
await import(pathToFileURL(file).href)
