import * as stylex from "@stylexjs/stylex"
import { PlusIcon } from "lucide-react"
import { type Ref, type SubmitEvent, useImperativeHandle, useRef } from "react"

import { Button } from "@/components/button"
import { TextField } from "@/components/field"
import { announce } from "@/components/live-region"
import { sheetLayout } from "@/components/sheet"
import { colors, sizes, spacing, typography } from "@/tokens.stylex"

import type { AddResult } from "../store"
import { highlightTask } from "./highlight"
import { titleErrorMessage } from "./title-messages"
import { useTitleDraft } from "./use-title-draft"

const styles = stylex.create({
  root: {
    borderBottomColor: colors.border,
    borderBottomStyle: "solid",
    borderBottomWidth: "1px",
  },
  // Centers the plus icon on the field's first line.
  marker: {
    alignItems: "center",
    display: "flex",
    height: sizes.touchTarget,
    marginTop: `calc(${spacing.space3} + ${typography.lineHeightSm} + ${spacing.space1})`,
  },
  form: {
    gap: spacing.space2,
    alignItems: "flex-start",
    display: "flex",
    paddingBottom: spacing.space3,
    paddingTop: spacing.space3,
  },
  // Lines the button up with the field, which sits below the field label.
  action: {
    marginTop: `calc(${typography.lineHeightSm} + ${spacing.space1})`,
  },
})

export type TaskComposerHandle = { focus: () => void }

type TaskComposerProps = {
  ref?: Ref<TaskComposerHandle>
  onAdd: (title: string) => AddResult
}

export function TaskComposer({ ref, onAdd }: TaskComposerProps) {
  const fieldRef = useRef<HTMLTextAreaElement>(null)
  const draft = useTitleDraft("")

  useImperativeHandle(
    ref,
    () => ({
      focus: () => fieldRef.current?.focus(),
    }),
    []
  )

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    fieldRef.current?.focus() // the Add task button must not keep focus

    if (draft.tooLong) {
      // The error is already on screen: keep the text and say it again.
      announce(titleErrorMessage(draft.tooLong))
      return
    }

    const result = onAdd(draft.title)
    if (result.ok) {
      draft.reset()
      highlightTask(result.task.id)
      announce(`Task added: ${result.task.title}`)
    } else {
      draft.reject(result)
      announce(titleErrorMessage(result))
    }
  }

  return (
    <div {...stylex.props(sheetLayout.row, styles.root)}>
      <div {...stylex.props(sheetLayout.margin)}>
        <span {...stylex.props(styles.marker)}>
          <PlusIcon size={20} aria-hidden="true" />
        </span>
      </div>

      <form
        onSubmit={handleSubmit}
        {...stylex.props(sheetLayout.body, styles.form)}
      >
        <TextField
          {...draft.fieldProps}
          ref={fieldRef}
          label="New task"
          placeholder="What needs doing?"
          hint="Press Enter to add"
          autoComplete="off"
          spellCheck
          submitOnEnter
          fluid
        />

        <div {...stylex.props(styles.action)}>
          <Button type="submit" size="icon" aria-label="Add task">
            <PlusIcon size={20} aria-hidden="true" />
          </Button>
        </div>
      </form>
    </div>
  )
}
