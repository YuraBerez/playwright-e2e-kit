// React, Vue and Angular: the kit's defaults only (no Flutter or Compose part in this test).
import { webTest as test } from '../fixtures/index.js'
import { greeterSuite } from './greeter.suite.js'

test.describe('greeter', () => {
  greeterSuite(test)
})
