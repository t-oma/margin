import * as stylex from "@stylexjs/stylex"
import { PencilIcon } from "lucide-react"
import type { RefCallback } from "react"

import { Button } from "@/components/button"
import { Checkbox } from "@/components/checkbox"
import { sheetLayout } from "@/components/sheet"
import { VisuallyHidden } from "@/components/visually-hidden"
import { colors, media, motion, spacing } from "@/tokens.stylex"

import type { Task } from "../model"
import { clearHighlight, useIsHighlighted } from "./highlight"
import { taskRowLayout } from "./task-row-layout"

// A new or changed row is tinted, then fades back to the page colour.
const fadeOut = stylex.keyframes({
  from: { backgroundColor: colors.accentTint },
  to: { backgroundColor: "transparent" },
})

const styles = stylex.create({
  // The tint holds for 1.6 s, then fades over 600 ms.
  highlighted: {
    animationDelay: motion.delayHighlight,
    animationDuration: motion.durationHighlight,
    // Shows the tint during the delay as well.
    animationFillMode: "backwards",
    animationName: fadeOut,
    // With reduced motion the tint stays to the end and goes without a fade.
    animationTimingFunction: {
      default: motion.easing,
      [media.reducedMotion]: "step-end",
    },
  },
  content: {
    gap: spacing.space1,
    paddingBlock: spacing.space1,
    display: "flex",
  },
  title: {
    flex: "1",
    paddingBlock: "10px",
    overflowWrap: "anywhere",
    minWidth: 0,
  },
  done: {
    color: colors.textMuted,
    textDecorationColor: colors.borderControl,
    textDecorationLine: "line-through",
    textDecorationThickness: "1.5px",
  },
  actions: {
    display: "flex",
    flexShrink: 0,
  },
})

type TaskRowProps = {
  task: Task
  onToggle: (task: Task) => void
  onEdit?: (task: Task) => void
  checkboxRef: RefCallback<HTMLInputElement>
  editButtonRef: RefCallback<HTMLButtonElement>
}

export function TaskRow({
  task,
  onToggle,
  onEdit,
  checkboxRef,
  editButtonRef,
}: TaskRowProps) {
  const highlighted = useIsHighlighted(task.id)

  return (
    <li
      // The highlight plays once. Clearing it when it ends stops it from
      // playing again if the row is rendered anew.
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) clearHighlight(task.id)
      }}
      {...stylex.props(
        sheetLayout.row,
        taskRowLayout.root,
        highlighted && styles.highlighted
      )}
    >
      <div {...stylex.props(sheetLayout.margin, taskRowLayout.marker)}>
        <Checkbox
          ref={checkboxRef}
          checked={task.done}
          onChange={() => onToggle(task)}
          aria-label={`${task.done ? "Mark as not done" : "Mark as done"}: ${task.title}`}
        />
      </div>

      <div {...stylex.props(sheetLayout.body, styles.content)}>
        <p {...stylex.props(styles.title, task.done && styles.done)}>
          {task.done && <VisuallyHidden>Done: </VisuallyHidden>}
          {task.title}
        </p>

        {onEdit !== undefined && (
          <div {...stylex.props(styles.actions)}>
            <Button
              ref={editButtonRef}
              variant="ghost"
              size="icon"
              aria-label={`Edit: ${task.title}`}
              onClick={() => onEdit(task)}
            >
              <PencilIcon size={16} />
            </Button>
          </div>
        )}
      </div>
    </li>
  )
}
