import {
  type Ref,
  type RefCallback,
  useImperativeHandle,
  useRef,
  useState,
} from "react"
import { flushSync } from "react-dom"

import { announce } from "@/components/live-region"

import { neighborTask, type Task } from "../model"
import type { RenameResult } from "../store"
import { clearHighlight, highlightTask } from "./highlight"
import { TaskEditRow, type TaskEditRowHandle } from "./task-edit-row"
import { TaskRow } from "./task-row"
import { titleErrorMessage } from "./title-messages"
import { useTitleDraft } from "./use-title-draft"

export type TaskListHandle = {
  focusCheckbox: (id: string) => void
}

type TaskListProps = {
  ref?: Ref<TaskListHandle>
  tasks: Task[]
  onToggle: (id: string) => void
  onRename?: (id: string, rawTitle: string) => RenameResult
  focusFallback: () => void
}

export function TaskList({
  ref,
  tasks,
  onToggle,
  onRename,
  focusFallback,
}: TaskListProps) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const checkboxes = useRef(new Map<string, HTMLInputElement>())
  const editButtons = useRef(new Map<string, HTMLButtonElement>())
  const editRow = useRef<TaskEditRowHandle>(null)
  const draft = useTitleDraft("")

  useImperativeHandle(
    ref,
    () => ({
      focusCheckbox: (id) => {
        checkboxes.current.get(id)?.focus()
      },
    }),
    []
  )

  // The task left this list, e.g. it was ticked or deleted in another tab.
  if (editingId && !tasks.some((t) => t.id === editingId)) setEditingId(null)

  function checkboxRef(id: string): RefCallback<HTMLInputElement> {
    return (element) => {
      if (!element) return
      checkboxes.current.set(id, element)

      return () => {
        checkboxes.current.delete(id)
      }
    }
  }

  function editButtonRef(id: string): RefCallback<HTMLButtonElement> {
    return (element) => {
      if (!element) return
      editButtons.current.set(id, element)

      return () => {
        editButtons.current.delete(id)
      }
    }
  }

  function handleToggle(task: Task) {
    // The row being edited has no checkbox, so focus skips it. It can't be
    // the ticked row either, for the same reason.
    const neighbor = neighborTask(
      tasks.filter((t) => t.id !== editingId),
      task.id
    )
    const checkbox = neighbor ? checkboxes.current.get(neighbor.id) : undefined
    if (checkbox) checkbox.focus()
    else focusFallback()

    // The task moves to the other list and must not flash there.
    clearHighlight(task.id)
    announce(
      task.done
        ? `${task.title} moved back to To do`
        : `Marked as done: ${task.title}`
    )
    onToggle(task.id)
  }

  function startEdit(task: Task) {
    // One row is edited at a time. The open edit is saved first; if its
    // title is rejected, it stays open with its error and this one doesn't.
    if (editingId) {
      const outcome = commit(editingId)
      if (outcome === "rejected") {
        editRow.current?.focusField()
        return
      }
      // The saved row is highlighted; this tells a screen reader the same.
      if (outcome === "updated") announce("Task updated")
    }

    draft.reset(task.title)
    setEditingId(task.id)
  }

  // Writes the draft to the task. A rejected title shows its error and is
  // announced; the edit stays open.
  function commit(id: string): "updated" | "unchanged" | "rejected" {
    // Without onRename the rows have no Edit button, so nothing is open.
    if (!onRename) return "unchanged"
    if (draft.tooLong) {
      announce(titleErrorMessage(draft.tooLong))
      return "rejected"
    }

    const result = onRename(id, draft.title)
    if (!result.ok) {
      draft.reject(result)
      announce(titleErrorMessage(result))
      return "rejected"
    }
    if ("unchanged" in result) return "unchanged"

    highlightTask(id)
    return "updated"
  }

  function close(id: string, message: string) {
    flushSync(() => {
      setEditingId(null)
    })
    editButtons.current.get(id)?.focus()
    announce(message)
  }

  function save() {
    if (!editingId) return

    const outcome = commit(editingId)
    if (outcome === "rejected") return
    close(editingId, outcome === "updated" ? "Task updated" : "No changes")
  }

  function cancel() {
    if (editingId) close(editingId, "Edit cancelled")
  }

  return (
    <ul role="list">
      {tasks.map((task) =>
        task.id === editingId ? (
          <TaskEditRow
            key={task.id}
            ref={editRow}
            onSave={save}
            onCancel={cancel}
            fieldProps={draft.fieldProps}
          />
        ) : (
          <TaskRow
            key={task.id}
            task={task}
            onToggle={handleToggle}
            onEdit={onRename ? startEdit : undefined}
            checkboxRef={checkboxRef(task.id)}
            editButtonRef={editButtonRef(task.id)}
          />
        )
      )}
    </ul>
  )
}
