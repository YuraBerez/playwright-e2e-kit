// Self-test (raw page, not a spec): diagnoseCompose on the fixture app and on pages shaped like a
// Compose viewport, and the errors of composeReady.
import { COMPOSE_DIAGNOSIS_ATTACHMENT, composeReady, diagnoseCompose } from '@yuraberez/playwright-e2e-kit/compose'
import { composeAppTest as test, expect } from '../../fixtures/index.js'

// A page shaped like a Compose viewport (canvas and #cmp_a11y_root in an open shadow root), for the
// failures that the fixture app does not have.
const viewport = (tree: string | null) => `
  <div id="host"></div>
  <script>
    const shadow = document.getElementById('host').attachShadow({ mode: 'open' })
    shadow.innerHTML = '<canvas></canvas>' + ${JSON.stringify(tree === null ? '' : `<div id="cmp_a11y_root" style="pointer-events: none">${tree}</div>`)}
  </script>`

test.describe('diagnoseCompose', () => {
  test('reads the tree of the fixture app through the shadow root', async ({ page, composeGreeter }) => {
    await composeGreeter.open()
    const d = await diagnoseCompose(page)
    expect(d).toMatchObject({ canvas: true, a11yRoot: true, nodesWithoutNameCount: 0 })
    expect(d.nodeCount).toBeGreaterThan(5)
    expect(d.nodesWithId).toEqual(expect.arrayContaining(['heading', 'name-input', 'greet-button', 'item-list']))
    expect(d.pointerEvents.canvas).toBe('auto')
    expect(d.pointerEvents.nodes).toEqual(['none'])
  })

  test('finds nodes without test tags and without accessible names', async ({ page }) => {
    await page.setContent(viewport('<div role="button"></div><div role="textbox" aria-label="Email"></div><div>Hi</div>'))
    const d = await diagnoseCompose(page)
    expect(d).toMatchObject({ nodeCount: 3, nodesWithIdCount: 0, nodesWithoutName: ['button'], nodesWithoutNameCount: 1 })
    expect(d.hints.join('\n')).toMatch(/No node has an id[\s\S]*1 node\(s\) with a role have no accessible name/)
  })

  test('composeReady attaches the diagnosis when the tree is missing', async ({ page }, testInfo) => {
    await page.setContent(viewport(null))
    const error = await composeReady.wait(page, { timeout: 500 }).catch((e: Error) => e)
    expect(String(error)).toMatch(/Diagnosis \(attached as compose-diagnosis\.json\): canvas, no #cmp_a11y_root\b.*isA11YEnabled = false/)
    const attachment = testInfo.attachments.find((a) => a.name === COMPOSE_DIAGNOSIS_ATTACHMENT)
    expect(JSON.parse(String(attachment?.body))).toMatchObject({ canvas: true, a11yRoot: false, nodeCount: 0 })
  })

  test('composeReady tells an empty root', async ({ page }) => {
    await page.setContent(viewport(''))
    await expect(composeReady.wait(page, { timeout: 500 })).rejects.toThrow(/#cmp_a11y_root with 0 node\(s\).*#cmp_a11y_root is empty/)
  })
})
