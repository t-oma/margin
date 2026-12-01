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
import { TaskEditRow } from "./task-edit-row"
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
    // The row being edited has no checkbox, so focus skips it.
    const neighbor = neighborTask(
      tasks.filter((t) => t.id === task.id || t.id !== editingId),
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
    draft.reset(task.title)
    setEditingId(task.id)
  }

  function close(id: string, message: string) {
    flushSync(() => {
      setEditingId(null)
    })
    editButtons.current.get(id)?.focus()
    announce(message)
  }

  function save() {
    if (!editingId || !onRename) return
    if (draft.tooLong) {
      announce(titleErrorMessage(draft.tooLong))
      return
    }

    const result = onRename(editingId, draft.title)
    if (!result.ok) {
      draft.reject(result)
      announce(titleErrorMessage(result))
      return
    }

    if ("unchanged" in result) {
      close(editingId, "No changes")
    } else {
      highlightTask(editingId)
      close(editingId, "Task updated")
    }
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
