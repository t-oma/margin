import { type Ref, type RefCallback, useImperativeHandle, useRef } from "react"

import { announce } from "@/components/live-region"

import { neighborTask, type Task } from "../model"
import { clearHighlight } from "./highlight"
import { TaskRow } from "./task-row"

export type TaskListHandle = {
  focusCheckbox: (id: string) => void
}

type TaskListProps = {
  ref?: Ref<TaskListHandle>
  tasks: Task[]
  onToggle: (id: string) => void
  focusFallback: () => void
}

export function TaskList({
  ref,
  tasks,
  onToggle,
  focusFallback,
}: TaskListProps) {
  const checkboxes = useRef(new Map<string, HTMLInputElement>())

  useImperativeHandle(
    ref,
    () => ({
      focusCheckbox: (id) => {
        checkboxes.current.get(id)?.focus()
      },
    }),
    []
  )

  function checkboxRef(id: string): RefCallback<HTMLInputElement> {
    return (element) => {
      if (!element) return
      checkboxes.current.set(id, element)

      return () => {
        checkboxes.current.delete(id)
      }
    }
  }

  function handleToggle(task: Task) {
    const neighbor = neighborTask(tasks, task.id)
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

  return (
    <ul role="list">
      {tasks.map((task) => (
        <TaskRow
          key={task.id}
          task={task}
          onToggle={handleToggle}
          checkboxRef={checkboxRef(task.id)}
        />
      ))}
    </ul>
  )
}
