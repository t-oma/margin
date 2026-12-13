import { STORAGE_KEY } from "./storage"
import { createTaskStore } from "./store"

/**
 * The app's one task store, created when this module first loads. It saves to
 * localStorage and takes in changes that other tabs make there.
 */
export const localTaskStore = createTaskStore({
  getStorage: () => window.localStorage,
  onOtherTabChange(listener) {
    function handleStorage(event: StorageEvent) {
      // The key is null when another tab clears all of its storage.
      if (event.key === STORAGE_KEY || event.key === null) {
        listener(event.newValue)
      }
    }

    window.addEventListener("storage", handleStorage)
    return () => window.removeEventListener("storage", handleStorage)
  },
})

// Vite re-runs this module on hot reload; drop the old store's listener.
import.meta.hot?.dispose(() => localTaskStore.destroy())
