import * as stylex from "@stylexjs/stylex"
import { PencilIcon } from "lucide-react"
import {
  type KeyboardEvent,
  type Ref,
  type SubmitEvent,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
} from "react"

import { Button } from "@/components/button"
import { TextField } from "@/components/field"
import { sheetLayout } from "@/components/sheet"
import { colors, media, sizes, spacing, typography } from "@/tokens.stylex"

import { taskRowLayout } from "./task-row-layout"
import type { useTitleDraft } from "./use-title-draft"

const styles = stylex.create({
  root: {
    backgroundColor: colors.editing,
  },
  // The pencil takes the checkbox's place, in a box of the same size.
  markerIcon: {
    alignItems: "center",
    color: colors.accent,
    display: "flex",
    justifyContent: "center",
    height: sizes.touchTarget,
    width: sizes.touchTarget,
  },
  form: {
    paddingBottom: spacing.space2,
    paddingTop: spacing.space1,
  },
  // The buttons sit beside the field, at its top. On phones the field takes
  // the full width and the buttons go below it.
  controls: {
    gap: {
      default: spacing.space1,
      [media.phone]: spacing.space2,
    },
    alignItems: "flex-start",
    display: "flex",
    flexDirection: {
      default: "row",
      [media.phone]: "column",
    },
  },
  actions: {
    gap: {
      default: spacing.space1,
      [media.phone]: spacing.space2,
    },
    display: "flex",
    flexShrink: 0,
  },
  // Phones have no Esc key, so the hint is not shown there.
  hint: {
    paddingBlock: spacing.space1,
    color: colors.textMuted,
    display: {
      default: "block",
      [media.phone]: "none",
    },
    fontSize: typography.fontSizeXs,
    lineHeight: typography.lineHeightXs,
  },
})

export type TaskEditRowHandle = {
  /** Brings the user back to the field, e.g. when the list keeps this edit open. */
  focusField: () => void
}

type TaskEditRowProps = {
  ref?: Ref<TaskEditRowHandle>
  /** The draft's field props, from `useTitleDraft`. */
  fieldProps: ReturnType<typeof useTitleDraft>["fieldProps"]
  /** Enter or Save. Focus stays in the field, so a rejected title can be fixed there. */
  onSave: () => void
  /** Esc or Cancel. */
  onCancel: () => void
}

/**
 * A task row while its title is being edited. It only shows the draft and
 * reports Save and Cancel; the list holds the draft and decides what happens.
 */
export function TaskEditRow({
  ref,
  fieldProps,
  onSave,
  onCancel,
}: TaskEditRowProps) {
  const fieldRef = useRef<HTMLTextAreaElement>(null)
  const hintId = useId()
  // An error takes the hint's place, as it does in a text field.
  const showHint = !fieldProps.error

  useImperativeHandle(
    ref,
    () => ({
      // The caret goes back to where the user left it.
      focusField: () => {
        fieldRef.current?.focus()
      },
    }),
    []
  )

  // The row opens with the caret at the end of the title.
  useEffect(() => {
    const field = fieldRef.current
    if (!field) return

    field.focus()
    field.setSelectionRange(field.value.length, field.value.length)
  }, [])

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    fieldRef.current?.focus() // the Save button must not keep focus
    onSave()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key !== "Escape") return
    // With an input method, Esc first dismisses the candidate. Safari sends
    // that Esc with isComposing already false, but its keyCode is still 229.
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- the only signal Safari gives
    if (event.nativeEvent.isComposing || event.keyCode === 229) return

    onCancel()
  }

  return (
    <li {...stylex.props(sheetLayout.row, taskRowLayout.root, styles.root)}>
      <div {...stylex.props(sheetLayout.margin, taskRowLayout.marker)}>
        <span {...stylex.props(styles.markerIcon)}>
          <PencilIcon size={20} />
        </span>
      </div>

      <form
        onSubmit={handleSubmit}
        onKeyDown={handleKeyDown}
        {...stylex.props(sheetLayout.body, styles.form)}
      >
        <div {...stylex.props(styles.controls)}>
          <TextField
            {...fieldProps}
            ref={fieldRef}
            label="Edit task title"
            hideLabel
            aria-describedby={showHint ? hintId : undefined}
            autoComplete="off"
            spellCheck
            submitOnEnter
            fluid
          />

          <div {...stylex.props(styles.actions)}>
            <Button type="submit">Save</Button>
            <Button variant="secondary" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </div>

        {showHint && (
          <p id={hintId} {...stylex.props(styles.hint)}>
            Enter to save · Esc to cancel
          </p>
        )}
      </form>
    </li>
  )
}
