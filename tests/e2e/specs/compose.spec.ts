// Compose Multiplatform web (wasmJs): the shared suite plus the accessibility tree, a cleared
// text field and scroll, then the lists (/lists) and the text fields (/fields) of the fixture.
// diagnoseCompose and the composeReady errors are in self-tests/compose/.
import { composeAppTest as test, expect } from '../fixtures/index.js'
import { greeterSuite } from './greeter.suite.js'

test.describe('greeter', () => {
  greeterSuite(test)
})
test.describe('compose', () => {
  test('builds the accessibility tree without an activation and maps testTag to the id', async ({ composeGreeter }) => {
    await composeGreeter.open()
    await composeGreeter.verifyA11yTreeOn()
    await composeGreeter.verifyGreetButtonFoundByTestTag()
  })

  test('typeText replaces the text that the field had', async ({ composeGreeter: screen }) => {
    await screen.open()
    await screen.enterName('Grace')
    await screen.enterName('Ada')
    await screen.greet()
    await screen.verifyGreeting('Hello, Ada!')
  })

  test('scrolls a lazy list until an item is on screen', async ({ composeGreeter: screen }) => {
    await screen.open()
    await screen.scrollToItem(120)
    await screen.verifyItemShown(120)
  })
})

// #19: lazy lists, horizontal lists and nested lists, with the wheel and with a touch drag.
test.describe('compose scrolling', () => {
  for (const mode of ['wheel', 'drag'] as const) {
    test(`scrolls a 200-item LazyColumn far down and back up (${mode})`, async ({ lists: screen }) => {
      // A drag step is slower than a wheel step, so the drag goes less far.
      const last = mode === 'wheel' ? 199 : 90
      await screen.open()
      await screen.scrollToRow(last, { mode })
      await screen.verifyRowShown(last)
      // Back up: a negative step.
      await screen.scrollToRow(3, { mode, step: -400 })
      await screen.verifyRowShown(3)
    })

    test(`scrolls a LazyRow on the x axis (${mode})`, async ({ lists: screen }) => {
      await screen.open()
      await screen.scrollToChip(55, { mode })
      await screen.verifyChipShown(55)
    })

    test(`scrolls nested lists: the outer column, then the inner row (${mode})`, async ({ lists: screen }) => {
      await screen.open()
      await screen.scrollToCard(22, 17, { mode })
      await screen.verifyCardShown(22, 17)
    })
  }

  test('stops at the end of the list with a clear error', async ({ lists: screen }) => {
    await screen.open()
    const error = await screen.scrollToRow(500).then(
      () => undefined,
      (e: Error) => e,
    )
    expect(error?.message).toMatch(/did not move on step \d+ \(down, wheel\): it is at its end/)
  })
})

// #20: masked, password, multiline and submit fields.
test.describe('compose text input', () => {
  test('types raw digits into a masked field and reads the formatted value', async ({ fields: screen }) => {
    await screen.open()
    await screen.enterPhone('5551234567', '555 123 4567')
    await screen.verifyPhone('5551234567', '555 123 4567')
    await screen.clearPhone()
  })

  test('types a password without a read-back', async ({ fields: screen }) => {
    await screen.open()
    await screen.enterPassword('s3cret!')
    await screen.verifyPasswordLength(7)
    const error = await screen.enterPasswordExpecting('s3cret!')
    expect(error.message).toMatch(/is a password field/)
    expect(error.message).not.toContain('s3cret!')
    await screen.clearPassword()
  })

  test('types newlines into a multiline field and clears it', async ({ fields: screen }) => {
    await screen.open()
    await screen.enterNotes('line one\nline two\n\nline four')
    await screen.verifyNotes('line one\nline two\n\nline four')
    await screen.clearNotes()
  })

  test('submits a single-line field with Enter and refuses a newline in it', async ({ fields: screen }) => {
    await screen.open()
    expect((await screen.typeNewlineInSearch()).message).toMatch(/single-line field/)
    await screen.submitSearch('kotlin')
    await screen.verifySubmitted('kotlin')
  })
})
