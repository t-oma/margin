import { useSyncExternalStore } from "react"

import { doneTasks, todoTasks } from "./model"
import type { TaskStore } from "./store"

/**
 * The tasks in `store`, split into To do and Done, with the store's actions.
 * The app passes `localTaskStore`; stories and tests pass one in memory.
 */
export function useTasks(store: TaskStore) {
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot)

  return {
    ...snapshot,
    todo: todoTasks(snapshot.tasks),
    done: doneTasks(snapshot.tasks),
    add: store.add,
    rename: store.rename,
    complete: store.complete,
    reopen: store.reopen,
    remove: store.remove,
    setDoneCollapsed: store.setDoneCollapsed,
    retrySave: store.retrySave,
  }
}
