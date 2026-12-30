// Flutter: the shared suite plus semantics, typing and scroll. The first-frame internals are in
// self-tests/flutter/.
import { flutterAppTest as test } from '../fixtures/index.js'
import { greeterSuite } from './greeter.suite.js'

test.describe('greeter', () => {
  greeterSuite(test)
})

test.describe('flutter', () => {
  test('turns semantics on through the placeholder', async ({ flutterGreeter }) => {
    await flutterGreeter.open()
    await flutterGreeter.verifySemanticsOn()
  })

  test('works when the app already called ensureSemantics()', async ({ semanticsGreeter }) => {
    await semanticsGreeter.open()
    await semanticsGreeter.verifySemanticsOn()
    await semanticsGreeter.enterName('Grace')
    await semanticsGreeter.greet()
    await semanticsGreeter.verifyGreeting('Hello, Grace!')
  })

  test('types into a text field at once after open, and again over the old text', async ({ flutterGreeter }) => {
    await flutterGreeter.open()
    await flutterGreeter.enterName('Ada')
    await flutterGreeter.verifyNameValue('Ada')
    await flutterGreeter.enterNameByTestId('Grace Hopper')
    await flutterGreeter.verifyNameValue('Grace Hopper')
    await flutterGreeter.greet()
    await flutterGreeter.verifyGreeting('Hello, Grace Hopper!')
  })

  test('scrolls a virtualised list until an item is on screen', async ({ flutterGreeter }) => {
    await flutterGreeter.open()
    await flutterGreeter.scrollToItem(120)
    await flutterGreeter.verifyItemShown(120)
  })
})
