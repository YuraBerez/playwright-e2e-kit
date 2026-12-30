/** `signInAndWaitForHome` -> `sign in and wait for home`. */
export declare function humanize(name: string): string;
/** Name of the reported step for one method call of a step group. */
export declare function stepTitle(group: string, method: string): string;
/**
 * Wraps the `async` methods of `target` so that each call is reported as a named, boxed
 * `test.step()` (`<group>: <method name>`). `box: true` attributes a failure to the caller (the
 * spec line), not to this wrapper. Sync methods and helpers whose name starts with `_` are not
 * wrapped: a sync helper keeps its return value, and a helper does not show up as a step of its own.
 */
export declare function boxSteps<T extends object>(target: T, group: string): T;
/**
 * Base class for every step group. Each call of an `async` method is reported as a named
 * `test.step()` (visible in the HTML report and traces), with no per-method boilerplate. Make a
 * step method `async`, even if its body has no `await`. A sync method, or a method whose name
 * starts with `_`, is a helper: it is not a step.
 */
export declare abstract class BaseSteps {
    protected constructor(group: string);
}
//# sourceMappingURL=steps.d.ts.map