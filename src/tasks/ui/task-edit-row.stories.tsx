import type { Meta, StoryObj } from "@storybook/react-vite"
import * as stylex from "@stylexjs/stylex"
import { expect, fireEvent, fn } from "storybook/test"

import { Sheet } from "@/components/sheet"
import { sizes } from "@/tokens.stylex"

import { createTask, validateTitle } from "../model"
import { TaskEditRow } from "./task-edit-row"
import { TaskRow } from "./task-row"
import { useTitleDraft } from "./use-title-draft"

type EditRowProps = Parameters<typeof TaskEditRow>[0]

const styles = stylex.create({
  // As wide as the sheet in the app.
  frame: {
    maxWidth: sizes.contentMaxWidth,
  },
})

// Holds the draft the way the list will, so the field can be typed in.
// `fieldProps.value` is only the title the draft starts from. A rejected
// title shows its error, as the list will show it.
function DraftedEditRow({ fieldProps, onSave, onCancel }: EditRowProps) {
  const draft = useTitleDraft(fieldProps.value)

  return (
    <TaskEditRow
      fieldProps={draft.fieldProps}
      onSave={() => {
        const result = validateTitle(draft.title)
        if (!result.ok) draft.reject(result)
        onSave()
      }}
      onCancel={onCancel}
    />
  )
}

const startingWith = (value: string): EditRowProps["fieldProps"] => ({
  value,
  counter: undefined,
  error: undefined,
  onInput: () => undefined,
})

const CREATED = "2026-11-17T10:00:00.000Z"
const SHORT = "Send Olena the signed lease"
const LONG =
  "Send Olena the signed lease and scans of both IDs before Friday so she can submit everything to the agency"

const meta = {
  title: "Tasks/TaskEditRow",
  component: TaskEditRow,
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "A To do row while its title is being edited: a tinted row with a pencil in the margin, the field, and Save and Cancel beside it. It opens with the caret at the end of the title. Enter or Save calls `onSave` and keeps focus in the field; Esc or Cancel calls `onCancel`. An Esc that closes an input method's candidate list does not cancel. On phones the buttons go below the field and the key hint is not shown. The list holds the draft; these stories hold one of their own.",
      },
    },
  },
  decorators: [
    (Story) => (
      <div {...stylex.props(styles.frame)}>
        <Sheet>
          <ul role="list">
            <Story />
          </ul>
        </Sheet>
      </div>
    ),
  ],
  args: {
    fieldProps: startingWith(SHORT),
    onSave: fn(),
    onCancel: fn(),
  },
  render: (args) => <DraftedEditRow {...args} />,
} satisfies Meta<typeof TaskEditRow>

export default meta
type Story = StoryObj<typeof meta>

const fieldIn = (canvas: { getByRole: (role: "textbox") => HTMLElement }) =>
  canvas.getByRole("textbox") as HTMLTextAreaElement

export const Default: Story = {
  play: async ({ canvas }) => {
    const field = canvas.getByRole("textbox", { name: "Edit task title" })

    await expect(field).toHaveFocus()
    await expect(field).toHaveAccessibleDescription(
      "Enter to save · Esc to cancel"
    )
  },
}

export const CaretAtEnd: Story = {
  args: {
    fieldProps: startingWith(LONG),
  },
  parameters: {
    docs: {
      description: {
        story:
          "The row opens with the caret after the last character, so typing adds to the title.",
      },
    },
  },
  play: async ({ canvas }) => {
    const field = fieldIn(canvas)

    await expect(field.selectionStart).toBe(LONG.length)
    await expect(field.selectionEnd).toBe(LONG.length)
  },
}

export const LongTitle: Story = {
  args: {
    fieldProps: startingWith(LONG),
  },
  parameters: {
    docs: {
      description: {
        story:
          "The field grows with the title; Save and Cancel stay level with its top.",
      },
    },
  },
  play: async ({ canvas }) => {
    const field = fieldIn(canvas)
    const save = canvas.getByRole("button", { name: "Save" })

    await expect(save.getBoundingClientRect().top).toBeCloseTo(
      field.getBoundingClientRect().top,
      0
    )
    await expect(save.getBoundingClientRect().height).toBeLessThan(
      field.getBoundingClientRect().height
    )
  },
}

export const SaveWithEnter: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.keyboard(" today{Enter}")

    await expect(fieldIn(canvas)).toHaveValue(`${SHORT} today`)
    await expect(args.onSave).toHaveBeenCalledOnce()
    await expect(args.onCancel).not.toHaveBeenCalled()
  },
}

export const SaveWithButton: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Save hands focus back to the field, so a rejected title can be fixed there.",
      },
    },
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save" }))

    await expect(args.onSave).toHaveBeenCalledOnce()
    await expect(fieldIn(canvas)).toHaveFocus()
  },
}

export const CancelWithEsc: Story = {
  play: async ({ args, userEvent }) => {
    await userEvent.keyboard("{Escape}")

    await expect(args.onCancel).toHaveBeenCalledOnce()
    await expect(args.onSave).not.toHaveBeenCalled()
  },
}

export const EscWhileComposing: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "With an input method, the first Esc closes the candidate list and does not cancel the edit.",
      },
    },
  },
  play: async ({ args, canvas }) => {
    const field = fieldIn(canvas)

    await fireEvent.keyDown(field, { key: "Escape", isComposing: true })
    // Safari's version: isComposing is already false, keyCode is 229.
    await fireEvent.keyDown(field, { key: "Escape", keyCode: 229 })

    await expect(args.onCancel).not.toHaveBeenCalled()
  },
}

export const CancelWithButton: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Cancel" }))

    await expect(args.onCancel).toHaveBeenCalledOnce()
    await expect(args.onSave).not.toHaveBeenCalled()
  },
}

export const EmptyTitle: Story = {
  parameters: {
    docs: {
      description: {
        story: "A rejected title shows its error in place of the key hint.",
      },
    },
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.clear(fieldIn(canvas))
    await userEvent.keyboard("{Enter}")

    const field = fieldIn(canvas)
    await expect(field).toBeInvalid()
    await expect(field).toHaveAccessibleDescription(
      "Type a task title — it can’t be empty or only spaces."
    )
    await expect(
      canvas.queryByText("Enter to save · Esc to cancel")
    ).not.toBeInTheDocument()
  },
}

export const TooLong: Story = {
  args: {
    fieldProps: startingWith(`${LONG} ${LONG}`),
  },
  parameters: {
    docs: {
      description: {
        story:
          "A title over 200 characters shows its error and the counter while it is typed.",
      },
    },
  },
}

export const InList: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Between two To do rows: the edit row keeps the rules between rows, and its pencil sits where the checkbox was.",
      },
    },
  },
  render: (args) => (
    <>
      <TaskRow
        task={createTask("pay", "Pay the electricity bill", CREATED)}
        onToggle={fn()}
        onEdit={fn()}
        checkboxRef={() => undefined}
        editButtonRef={() => undefined}
      />
      <DraftedEditRow {...args} />
      <TaskRow
        task={createTask("tickets", "Book train tickets to Lviv", CREATED)}
        onToggle={fn()}
        onEdit={fn()}
        checkboxRef={() => undefined}
        editButtonRef={() => undefined}
      />
    </>
  ),
}

export const Phone: Story = {
  args: {
    fieldProps: startingWith(LONG),
  },
  globals: {
    viewport: { value: "mobile1", isRotated: false },
  },
}
