// Helpers for tests and stories. The app never imports this file.

import type { Task } from "./model"
import { STORAGE_KEY, type StoredState } from "./storage"
import { createTaskStore } from "./store"

// One time for every change, so a story renders the same on every run.
const FIXED_TIME = "2026-11-17T10:00:00.000Z"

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

/**
 * A task store over memory storage that starts with `tasks`. Every change is
 * stamped with one fixed time, and new tasks are numbered task-1, task-2, …
 */
export function createMemoryTaskStore(tasks: Task[] = []) {
  const saved: StoredState = { version: 1, tasks, ui: { doneCollapsed: false } }
  const storage = memoryStorage({ [STORAGE_KEY]: JSON.stringify(saved) })
  let ids = 0

  const store = createTaskStore({
    getStorage: () => storage,
    now: () => FIXED_TIME,
    newId: () => `task-${++ids}`,
  })

  // Tasks the schema rejects would leave the store empty without a word.
  if (store.getSnapshot().loadError) {
    throw new Error("createMemoryTaskStore got tasks it can't read back")
  }
  return store
}
