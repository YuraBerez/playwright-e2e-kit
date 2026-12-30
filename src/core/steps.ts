import { test } from '@playwright/test'

/** `signInAndWaitForHome` -> `sign in and wait for home`. */
export function humanize(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase()
}

/** Name of the reported step for one method call of a step group. */
export function stepTitle(group: string, method: string): string {
  return `${group}: ${humanize(method)}`
}

/** `async` functions only: a sync helper keeps its sync return value. */
const isAsync = (fn: unknown): boolean => typeof fn === 'function' && fn.constructor.name === 'AsyncFunction'

/**
 * Wraps the `async` methods of `target` so that each call is reported as a named, boxed
 * `test.step()` (`<group>: <method name>`). `box: true` attributes a failure to the caller (the
 * spec line), not to this wrapper. Sync methods and helpers whose name starts with `_` are not
 * wrapped: a sync helper keeps its return value, and a helper does not show up as a step of its own.
 */
export function boxSteps<T extends object>(target: T, group: string): T {
  return new Proxy(target, {
    get(obj, prop, receiver) {
      const value: unknown = Reflect.get(obj, prop, receiver)
      if (typeof prop !== 'string' || !isAsync(value) || prop.startsWith('_')) return value
      return (...args: unknown[]) =>
        test.step(
          stepTitle(group, prop),
          () => (value as (...a: unknown[]) => unknown).apply(receiver, args) as Promise<unknown>,
          { box: true },
        )
    },
  })
}

/**
 * Base class for every step group. Each call of an `async` method is reported as a named
 * `test.step()` (visible in the HTML report and traces), with no per-method boilerplate. Make a
 * step method `async`, even if its body has no `await`. A sync method, or a method whose name
 * starts with `_`, is a helper: it is not a step.
 */
export abstract class BaseSteps {
  protected constructor(group: string) {
    return boxSteps(this, group)
  }
}
