import type { Meta, StoryObj } from "@storybook/react-vite"
import * as stylex from "@stylexjs/stylex"
import { expect } from "storybook/test"

import { spacing } from "@/tokens.stylex"

import { TextField } from "./text-field"

const styles = stylex.create({
  frame: {
    maxWidth: "20rem",
    width: "100%",
  },
  narrow: {
    maxWidth: "100%",
    width: "12rem",
  },
  stack: {
    gap: spacing.space4,
    display: "flex",
    flexDirection: "column",
  },
})

const meta = {
  title: "Components/TextField",
  component: TextField,
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
    controls: {
      include: [
        "label",
        "hideLabel",
        "hint",
        "counter",
        "error",
        "placeholder",
        "disabled",
        "readOnly",
        "required",
      ],
    },
    docs: {
      description: {
        component:
          "A text field combining a label, a multi-line text control that grows with its text, and a help line: a hint or an error, and an optional counter. Use Tab to check keyboard focus and click the label to check its connection to the field. `hideLabel` hides the label from view but keeps it as the field's name for screen readers, for a field whose purpose is clear from where it sits.",
      },
    },
  },
  decorators: [
    (Story) => (
      <div {...stylex.props(styles.frame)}>
        <Story />
      </div>
    ),
  ],
  args: {
    label: "Task title",
    hideLabel: false,
    name: "title",
    hint: "",
    counter: "",
    error: "",
    placeholder: "",
    disabled: false,
    readOnly: false,
    required: false,
  },
  argTypes: {
    label: { control: "text" },
    hideLabel: { control: "boolean" },
    hint: { control: "text" },
    counter: { control: "text" },
    error: { control: "text" },
    placeholder: { control: "text" },
    disabled: { control: "boolean" },
    readOnly: { control: "boolean" },
    required: { control: "boolean" },
  },
} satisfies Meta<typeof TextField>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {}

export const Placeholder: Story = {
  args: {
    placeholder: "What needs to be done?",
  },
}

export const Filled: Story = {
  args: {
    defaultValue: "Review the pull request",
  },
}

export const Required: Story = {
  args: {
    required: true,
    placeholder: "What needs to be done?",
  },
}

export const Error: Story = {
  args: {
    error: "Enter a task title.",
  },
}

export const Hint: Story = {
  args: {
    label: "New task",
    placeholder: "What needs doing?",
    hint: "Press Enter to add",
  },
  play: async ({ canvas }) => {
    const field = canvas.getByRole("textbox", { name: "New task" })

    await expect(field).toHaveAccessibleDescription("Press Enter to add")
  },
}

export const HiddenLabel: Story = {
  args: {
    label: "Edit task title",
    hideLabel: true,
    defaultValue: "Send Olena the signed lease and scans of both IDs",
    hint: "Enter to save · Esc to cancel",
  },
  parameters: {
    docs: {
      description: {
        story:
          "The edit field in a task row: the row already shows what is being edited, so the label is hidden. Screen readers still hear it as the field's name.",
      },
    },
  },
  play: async ({ canvas }) => {
    const field = canvas.getByRole("textbox", { name: "Edit task title" })
    const label = canvas.getByText("Edit task title").closest("label")

    await expect(field).toHaveAccessibleDescription(
      "Enter to save · Esc to cancel"
    )
    // Hidden from view: the label takes no room above the field.
    await expect(label?.getBoundingClientRect().width).toBeLessThanOrEqual(1)
  },
}

export const Counter: Story = {
  args: {
    label: "New task",
    defaultValue: "Write the handover note for the flat",
    hint: "Press Enter to add",
    counter: "192/200",
  },
  parameters: {
    docs: {
      description: {
        story:
          "The counter sits at the end of the help line and is part of the field's description.",
      },
    },
  },
  play: async ({ canvas }) => {
    const field = canvas.getByRole("textbox", { name: "New task" })

    await expect(field).toHaveAccessibleDescription(
      "Press Enter to add 192/200"
    )
  },
}

export const ErrorWithCounter: Story = {
  args: {
    label: "New task",
    defaultValue: "Write the handover note for the flat",
    hint: "Press Enter to add",
    counter: "226/200",
    error: "Shorten the title by 26 characters — the limit is 200.",
  },
  parameters: {
    docs: {
      description: {
        story: "An error takes the hint's place, and the counter turns red.",
      },
    },
  },
  play: async ({ canvas }) => {
    const field = canvas.getByRole("textbox", { name: "New task" })

    await expect(field).toBeInvalid()
    await expect(canvas.queryByText("Press Enter to add")).toBeNull()
    await expect(field).toHaveAccessibleDescription(
      "Shorten the title by 26 characters — the limit is 200. 226/200"
    )
  },
}

export const Disabled: Story = {
  args: {
    defaultValue: "Review the pull request",
    disabled: true,
  },
}

export const ReadOnly: Story = {
  args: {
    defaultValue: "Created automatically",
    readOnly: true,
  },
}

export const LongLabel: Story = {
  args: {
    label: "Describe the task you want to complete before the next release",
    placeholder: "What needs to be done?",
  },
}

export const LongError: Story = {
  args: {
    defaultValue: "   ",
    error:
      "The title cannot contain only spaces. Enter a short description of the task you want to add.",
  },
}

export const NarrowContainer: Story = {
  args: {
    error: "Enter a task title that describes what needs to be done.",
  },
  decorators: [
    (Story) => (
      <div {...stylex.props(styles.narrow)}>
        <Story />
      </div>
    ),
  ],
}

export const MultipleFields: Story = {
  render: (args) => (
    <div {...stylex.props(styles.stack)}>
      <TextField {...args} />
      <TextField
        {...args}
        label="Project"
        name="project"
        defaultValue="Margin"
      />
    </div>
  ),
}
