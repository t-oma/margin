import {
  completeTask,
  createTask,
  type OpenTask,
  renameTask,
  reopenTask,
  type Task,
  type TitleError,
  type TitleResult,
  validateTitle,
} from "./model"
import { parseStoredState, STORAGE_KEY, type StoredState } from "./storage"

export const BACKUP_KEY = `${STORAGE_KEY}.backup`

type TaskStoreOptions = {
  getStorage: () => Pick<Storage, "getItem" | "setItem">
  now?: () => string
  newId?: () => string
  onOtherTabChange?: (listener: (raw: string | null) => void) => () => void
}

export type TaskStoreSnapshot = {
  tasks: Task[]
  doneCollapsed: boolean
  saveStatus: "saved" | "failed"
  loadError: "unreadable" | null
}

export type AddResult = { ok: true; task: OpenTask } | TitleError
export type RenameResult = TitleResult | { ok: true; unchanged: true }

export type TaskStore = {
  getSnapshot: () => TaskStoreSnapshot
  subscribe: (listener: () => void) => () => void
  add: (rawTitle: string) => AddResult
  rename: (id: string, rawTitle: string) => RenameResult
  complete: (id: string) => void
  reopen: (id: string) => void
  remove: (id: string) => void
  setDoneCollapsed: (collapsed: boolean) => void
  retrySave: () => boolean
  destroy: () => void
}

export function createTaskStore({
  getStorage,
  now = () => new Date().toISOString(),
  newId = () => crypto.randomUUID(),
  onOtherTabChange,
}: TaskStoreOptions): TaskStore {
  const listeners = new Set<() => void>()

  function write(key: string, value: string): "saved" | "failed" {
    try {
      getStorage().setItem(key, value)
      return "saved"
    } catch {
      return "failed"
    }
  }

  function save(tasks: Task[], doneCollapsed: boolean) {
    const stored: StoredState = { version: 1, tasks, ui: { doneCollapsed } }
    return write(STORAGE_KEY, JSON.stringify(stored))
  }

  function load(): TaskStoreSnapshot {
    const empty: TaskStoreSnapshot = {
      tasks: [],
      doneCollapsed: false,
      saveStatus: "saved",
      loadError: null,
    }

    let raw: string | null
    try {
      raw = getStorage().getItem(STORAGE_KEY)
    } catch {
      // Storage is blocked: work in memory and show the banner.
      return { ...empty, saveStatus: "failed" }
    }

    const result = parseStoredState(raw)
    if (result.ok) {
      return {
        ...empty,
        tasks: result.state.tasks,
        doneCollapsed: result.state.ui.doneCollapsed,
      }
    }

    // Unreadable data: keep a copy, start empty and say so.
    return {
      ...empty,
      loadError: "unreadable",
      saveStatus: write(BACKUP_KEY, result.raw),
    }
  }

  // The current state lives in this variable, outside React. A change
  // replaces the whole object, so React can tell that something changed.
  let snapshot = load()

  function notify() {
    listeners.forEach((listener) => listener())
  }

  // Every change goes through here: new state, save, tell the subscribers.
  function commit(
    changes: Partial<Pick<TaskStoreSnapshot, "tasks" | "doneCollapsed">>
  ) {
    const next = { ...snapshot, ...changes }
    snapshot = { ...next, saveStatus: save(next.tasks, next.doneCollapsed) }
    notify()
  }

  function findTask(id: string) {
    return snapshot.tasks.find((task) => task.id === id)
  }

  // Puts the changed task in place of the old one, keeping its position.
  function replaceTask(next: Task) {
    commit({
      tasks: snapshot.tasks.map((task) => (task.id === next.id ? next : task)),
    })
  }

  const stopListeningToOtherTabs = onOtherTabChange?.((raw) => {
    const result = parseStoredState(raw)
    // Data that can't be read is ignored, and this tab keeps its state.
    if (!result.ok) return

    snapshot = {
      ...snapshot,
      tasks: result.state.tasks,
      doneCollapsed: result.state.ui.doneCollapsed,
    }
    notify()
  })

  return {
    getSnapshot: () => snapshot,

    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },

    add(rawTitle) {
      const result = validateTitle(rawTitle)
      if (!result.ok) return result

      const task = createTask(newId(), result.title, now())
      commit({ tasks: [task, ...snapshot.tasks] })
      return { ok: true, task }
    },

    rename(id, rawTitle) {
      const result = validateTitle(rawTitle)
      if (!result.ok) return result

      const current = findTask(id)
      if (!current || current.title === result.title) {
        return { ok: true, unchanged: true }
      }

      replaceTask(renameTask(current, result.title, now()))
      return result
    },

    // Each says where the task should end up. If it is already there, for
    // example because another tab moved it, or it is gone, nothing changes.
    complete(id) {
      const task = findTask(id)
      if (task && !task.done) replaceTask(completeTask(task, now()))
    },

    reopen(id) {
      const task = findTask(id)
      if (task?.done) replaceTask(reopenTask(task))
    },

    remove(id) {
      commit({ tasks: snapshot.tasks.filter((task) => task.id !== id) })
    },

    setDoneCollapsed(collapsed) {
      commit({ doneCollapsed: collapsed })
    },

    retrySave() {
      const saveStatus = save(snapshot.tasks, snapshot.doneCollapsed)
      snapshot = { ...snapshot, saveStatus }
      notify()
      return saveStatus === "saved"
    },

    destroy() {
      stopListeningToOtherTabs?.()
      listeners.clear()
    },
  }
}
