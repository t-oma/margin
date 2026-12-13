import * as stylex from "@stylexjs/stylex"
import { CheckIcon, DotIcon } from "lucide-react"
import { useRef, useState } from "react"
import { flushSync } from "react-dom"

import { announce } from "@/components/live-region"
import { Sheet, SheetEmpty, SheetSection } from "@/components/sheet"
import { colors, spacing, typography } from "@/tokens.stylex"

import type { DoneTask } from "../model"
import type { TaskStore } from "../store"
import { useTasks } from "../use-tasks"
import { highlightTask } from "./highlight"
import { TaskComposer, type TaskComposerHandle } from "./task-composer"
import { TaskCount } from "./task-count"
import { TaskList, type TaskListHandle } from "./task-list"
import { TaskToast } from "./task-toast"
import { doneToast, type TaskToastState } from "./task-toast-state"

const styles = stylex.create({
  meta: {
    alignItems: "center",
    color: colors.textMuted,
    display: "inline-flex",
    fontSize: typography.fontSizeSm,
    lineHeight: typography.lineHeightSm,
    marginBottom: spacing.space4,
  },
})

type TaskBoardProps = {
  /** Where the tasks live: `localTaskStore` in the app. */
  store: TaskStore
}

/**
 * Everything the page shows about tasks: the counts, the sheet with the New
 * task row and the To do and Done sections, and the toast after a tick. It
 * moves focus between them and announces what happened. Needs a
 * `LiveRegion` on the page.
 */
export function TaskBoard({ store }: TaskBoardProps) {
  const composerRef = useRef<TaskComposerHandle>(null)
  const todoListRef = useRef<TaskListHandle>(null)
  const doneSectionToggleRef = useRef<HTMLButtonElement>(null)
  const {
    tasks,
    todo,
    done,
    doneCollapsed,
    add,
    rename,
    complete,
    reopen,
    setDoneCollapsed,
  } = useTasks(store)

  const [toast, setToast] = useState<TaskToastState | null>(null)

  const dismissToast = (id: number) =>
    setToast((current) => (current?.id === id ? null : current))

  const dismissToastFor = (taskId: string) =>
    setToast((current) => (current?.taskId === taskId ? null : current))

  function handleDoneCollapse(collapsed: boolean) {
    setDoneCollapsed(collapsed)
    announce(collapsed ? "Done tasks hidden" : "Done tasks shown")
  }

  function handleUndo(task: DoneTask) {
    flushSync(() => {
      reopen(task.id)
      highlightTask(task.id)
    })
    todoListRef.current?.focusCheckbox(task.id)
    announce(`Undone. ${task.title} is back in To do`)
    setToast(null)
  }

  function handleComplete(id: string) {
    complete(id)
    setToast(doneToast(id))
  }

  function handleReopen(id: string) {
    reopen(id)
    dismissToastFor(id)
  }

  return (
    <>
      <p {...stylex.props(styles.meta)}>
        {tasks.length === 0 ? (
          "No tasks yet"
        ) : (
          <>
            {todo.length} to do <DotIcon size={20} /> {done.length} done
          </>
        )}
      </p>

      <Sheet>
        <TaskComposer ref={composerRef} onAdd={add} />

        {tasks.length === 0 ? (
          <SheetEmpty
            size="lg"
            title="Start your list"
            description="Type the first thing you need to do in the field above and press Enter. Your tasks are saved in this browser, on this device."
          />
        ) : (
          <>
            <SheetSection
              title="To do"
              badge={<TaskCount count={todo.length} />}
            >
              {todo.length > 0 ? (
                <TaskList
                  ref={todoListRef}
                  tasks={todo}
                  onToggle={handleComplete}
                  onRename={rename}
                  focusFallback={() => composerRef.current?.focus()}
                />
              ) : (
                <SheetEmpty
                  marker={<CheckIcon size={20} />}
                  title="All done. Nothing left to do."
                  description="New tasks you add will appear here."
                />
              )}
            </SheetSection>

            <SheetSection
              toggleRef={doneSectionToggleRef}
              title="Done"
              badge={<TaskCount count={done.length} />}
              collapsed={doneCollapsed}
              onCollapsedChange={handleDoneCollapse}
            >
              {done.length > 0 ? (
                <TaskList
                  tasks={done}
                  onToggle={handleReopen}
                  focusFallback={() => doneSectionToggleRef.current?.focus()}
                />
              ) : (
                <SheetEmpty
                  title="Nothing finished yet"
                  description="Tick a task’s checkbox and it moves here."
                />
              )}
            </SheetSection>
          </>
        )}
      </Sheet>

      {toast && (
        <TaskToast
          key={toast.id}
          toast={toast}
          tasks={tasks}
          onUndo={handleUndo}
          onDismiss={dismissToast}
        />
      )}
    </>
  )
}
