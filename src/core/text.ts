/** Escapes every RegExp metacharacter in `text`, so it matches literally. */
export function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** `within 500 ms`, or `within the default timeout` when no timeout is set. For wait errors. */
export function withinTimeout(timeout: number | undefined): string {
  return timeout === undefined ? 'within the default timeout' : `within ${timeout} ms`
}
