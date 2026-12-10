// Helpers for tests and stories. The app never imports this file.

/** A stand-in for localStorage whose failures can be switched on. */
export function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  return {
    data,
    failReads: false,
    failWrites: false,
    getItem(key: string) {
      if (this.failReads) throw new DOMException("Blocked", "SecurityError")
      return data.get(key) ?? null
    },
    setItem(key: string, value: string) {
      if (this.failWrites) throw new DOMException("Full", "QuotaExceededError")
      data.set(key, value)
    },
  }
}
