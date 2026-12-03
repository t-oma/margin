import type { Meta, StoryObj } from "@storybook/react-vite"
import { type ComponentProps, createRef, useState } from "react"
import { expect, fireEvent, fn, waitFor } from "storybook/test"

import { announce, LiveRegion } from "@/components/live-region"
import { Sheet } from "@/components/sheet"

import { completeTask, createTask, renameTask, validateTitle } from "../model"
import type { RenameResult } from "../store"
import { clearHighlight, highlighter, highlightTask } from "./highlight"
import { TaskList, type TaskListHandle } from "./task-list"

const CREATED = "2026-11-17T10:00:00.000Z"

const todo = [
  createTask("pay", "Pay the electricity bill", CREATED),
  createTask(
    "lease",
    "Send Olena the signed lease and scans of both IDs before Friday so she can submit everything to the agency",
    CREATED
  ),
  createTask("tickets", "Book train tickets to Lviv", CREATED),
]

const done = todo.map((task) => completeTask(task, CREATED))

type ListProps = ComponentProps<typeof TaskList>

// Holds the tasks and renames them the way the store does, so a saved title
// shows in the list.
function EditableList({ tasks: initial, ...props }: ListProps) {
  const [tasks, setTasks] = useState(initial)

  function rename(id: string, rawTitle: string): RenameResult {
    const result = validateTitle(rawTitle)
    if (!result.ok) return result

    const current = tasks.find((task) => task.id === id)
    if (!current || current.title === result.title) {
      return { ok: true, unchanged: true }
    }

    setTasks(
      tasks.map((task) =>
        task.id === id ? renameTask(task, result.title, CREATED) : task
      )
    )
    return result
  }

  return <TaskList {...props} tasks={tasks} onRename={rename} />
}

const meta = {
  title: "Tasks/TaskList",
  component: TaskList,
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "The rows of one section. A row the user has just added, changed or brought back is tinted for 1.6 s and then fades over 600 ms; with reduced motion the tint goes without a fade. A ticked row leaves the list, so focus moves to the next row's checkbox, else the previous one, else to `focusFallback`, and the live region says where the task went. Screen readers hear Done titles as “Done: …”.\n\nWith `onRename`, each row has an Edit button that turns it into an edit row. Enter or Save renames the task and highlights the row; Esc or Cancel discards the draft. Either way focus returns to the row's Edit button and the live region says what happened. A rejected title keeps the edit open, with focus in its field. One row is edited at a time: Edit on another row saves the open edit first, and does not open if that edit is rejected.",
      },
    },
  },
  decorators: [
    (Story) => (
      <>
        <Sheet>
          <Story />
        </Sheet>
        <LiveRegion />
      </>
    ),
  ],
  args: {
    tasks: todo,
    onToggle: fn(),
    focusFallback: fn(),
  },
  // The announcer and the highlighter are shared by all stories: empty them,
  // so a message or a highlight from an earlier story can't pass for this
  // one's.
  beforeEach: () => {
    announce("")
    const highlighted = highlighter.getHighlightedId()
    if (highlighted) clearHighlight(highlighted)
  },
} satisfies Meta<typeof TaskList>

export default meta
type Story = StoryObj<typeof meta>

function rowOf(title: HTMLElement) {
  const row = title.closest("li")
  if (!row) throw new Error("The title is not inside a row")
  return row
}

const animationOf = (element: Element) =>
  getComputedStyle(element).animationName

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      rowOf(canvas.getByText("Pay the electricity bill"))
    ).not.toHaveTextContent("Done:")
  },
}

export const Done: Story = {
  args: {
    tasks: done,
  },
  play: async ({ canvas }) => {
    await expect(
      rowOf(canvas.getByText("Pay the electricity bill"))
    ).toHaveTextContent("Done: Pay the electricity bill")
  },
}

export const Highlighted: Story = {
  beforeEach: () => {
    highlightTask("pay")
    return () => {
      clearHighlight("pay")
    }
  },
  play: async ({ canvas, step }) => {
    const row = rowOf(canvas.getByText("Pay the electricity bill"))
    const other = rowOf(canvas.getByText("Book train tickets to Lviv"))

    await step("only the highlighted row plays the fade", async () => {
      await expect(animationOf(row)).not.toBe("none")
      await expect(animationOf(other)).toBe("none")
    })

    await step("an animation inside the row does not clear it", async () => {
      await fireEvent.animationEnd(
        canvas.getByRole("checkbox", {
          name: "Mark as done: Pay the electricity bill",
        })
      )
      await expect(highlighter.getHighlightedId()).toBe("pay")
    })

    await step("the highlight clears when the fade ends", async () => {
      await waitFor(
        async () => {
          await expect(animationOf(row)).toBe("none")
        },
        { timeout: 4000 }
      )
      await expect(highlighter.getHighlightedId()).toBeNull()
    })
  },
}

export const TickHighlighted: Story = {
  beforeEach: () => {
    highlightTask("pay")
    return () => {
      clearHighlight("pay")
    }
  },
  parameters: {
    docs: {
      description: {
        story:
          "Ticking a highlighted row clears its highlight, so it does not flash again in Done.",
      },
    },
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("checkbox", {
        name: "Mark as done: Pay the electricity bill",
      })
    )

    await expect(args.onToggle).toHaveBeenCalledWith("pay")
    await expect(highlighter.getHighlightedId()).toBeNull()
    await expect(
      animationOf(rowOf(canvas.getByText("Pay the electricity bill")))
    ).toBe("none")
  },
}

export const TickMovesFocusToNext: Story = {
  parameters: {
    docs: {
      description: {
        story: "Focus moves to the checkbox of the row below the ticked one.",
      },
    },
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("checkbox", { name: /^Mark as done: Send Olena/ })
    )

    await expect(args.onToggle).toHaveBeenCalledWith("lease")
    await expect(
      canvas.getByRole("checkbox", {
        name: "Mark as done: Book train tickets to Lviv",
      })
    ).toHaveFocus()
    await expect(args.focusFallback).not.toHaveBeenCalled()
  },
}

export const TickLastMovesFocusToPrevious: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The last row has no row below it, so focus moves to the row above.",
      },
    },
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("checkbox", {
        name: "Mark as done: Book train tickets to Lviv",
      })
    )

    await expect(args.onToggle).toHaveBeenCalledWith("tickets")
    await expect(
      canvas.getByRole("checkbox", { name: /^Mark as done: Send Olena/ })
    ).toHaveFocus()
    await expect(args.focusFallback).not.toHaveBeenCalled()
  },
}

export const TickOnlyRowUsesFallback: Story = {
  args: {
    tasks: todo.slice(0, 1),
  },
  parameters: {
    docs: {
      description: {
        story:
          "No row is left to take focus, so the list calls `focusFallback`. In the app that is New task for To do and the Hide/Show toggle for Done.",
      },
    },
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("checkbox", {
        name: "Mark as done: Pay the electricity bill",
      })
    )

    await expect(args.onToggle).toHaveBeenCalledWith("pay")
    await expect(args.focusFallback).toHaveBeenCalledOnce()
  },
}

export const TickAnnounces: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("checkbox", {
        name: "Mark as done: Pay the electricity bill",
      })
    )

    await waitFor(() =>
      expect(
        canvas.getByText("Marked as done: Pay the electricity bill")
      ).toBeInTheDocument()
    )
  },
}

export const UntickAnnounces: Story = {
  args: {
    tasks: done,
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("checkbox", {
        name: "Mark as not done: Pay the electricity bill",
      })
    )

    await waitFor(() =>
      expect(
        canvas.getByText("Pay the electricity bill moved back to To do")
      ).toBeInTheDocument()
    )
  },
}

const listHandle = createRef<TaskListHandle>()

export const FocusCheckbox: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "`focusCheckbox(id)` on the list's ref moves focus to that row's checkbox. The app calls it after Undo, so focus lands on the task that came back. An id that is not in the list leaves focus where it was.",
      },
    },
  },
  render: (args) => <TaskList {...args} ref={listHandle} />,
  play: async ({ canvas, step }) => {
    const tickets = canvas.getByRole("checkbox", {
      name: "Mark as done: Book train tickets to Lviv",
    })

    await step("a row in the list gets focus", async () => {
      listHandle.current?.focusCheckbox("tickets")
      await expect(tickets).toHaveFocus()
    })

    await step("an id that is not in the list changes nothing", async () => {
      listHandle.current?.focusCheckbox("missing")
      await expect(tickets).toHaveFocus()
    })
  },
}

export const NoEditWithoutRename: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Without `onRename` the rows have no Edit button. The app leaves it out for Done.",
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("button", { name: /^Edit:/ })
    ).not.toBeInTheDocument()
  },
}

// The stories below edit titles, so they render the list with a rename.
const editable = {
  render: (args) => <EditableList {...args} />,
} satisfies Story

// The region rendered by the decorator. It is read directly, because an
// error message is also shown under the field.
function liveRegionIn(canvasElement: HTMLElement) {
  const region = canvasElement.querySelector("[aria-live]")
  if (!region) throw new Error("The story has no live region")
  return region
}

const LEASE = /^Edit: Send Olena/

export const EditOpensField: Story = {
  ...editable,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Edit: Pay the electricity bill" })
    )

    const field = canvas.getByRole("textbox", { name: "Edit task title" })
    await expect(field).toHaveFocus()
    await expect(field).toHaveValue("Pay the electricity bill")
    // The pencil takes the checkbox's place.
    await expect(
      canvas.queryByRole("checkbox", {
        name: "Mark as done: Pay the electricity bill",
      })
    ).not.toBeInTheDocument()
  },
}

export const SaveRenames: Story = {
  ...editable,
  parameters: {
    docs: {
      description: {
        story:
          "The new title replaces the old one, the row is highlighted, and focus returns to its Edit button.",
      },
    },
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Edit: Pay the electricity bill" })
    )
    await userEvent.keyboard(" today{Enter}")

    await expect(canvas.queryByRole("textbox")).not.toBeInTheDocument()
    await expect(
      canvas.getByRole("button", {
        name: "Edit: Pay the electricity bill today",
      })
    ).toHaveFocus()
    await expect(highlighter.getHighlightedId()).toBe("pay")
    await waitFor(() =>
      expect(liveRegionIn(canvasElement)).toHaveTextContent("Task updated")
    )
  },
}

export const SaveUnchanged: Story = {
  ...editable,
  parameters: {
    docs: {
      description: {
        story:
          "Saving the same title closes the edit without a highlight and says so.",
      },
    },
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Edit: Pay the electricity bill" })
    )
    await userEvent.keyboard("{Enter}")

    await expect(canvas.queryByRole("textbox")).not.toBeInTheDocument()
    await expect(
      canvas.getByRole("button", { name: "Edit: Pay the electricity bill" })
    ).toHaveFocus()
    await expect(highlighter.getHighlightedId()).toBeNull()
    await waitFor(() =>
      expect(liveRegionIn(canvasElement)).toHaveTextContent("No changes")
    )
  },
}

export const CancelDiscards: Story = {
  ...editable,
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Edit: Pay the electricity bill" })
    )
    await userEvent.keyboard(" today{Escape}")

    await expect(canvas.queryByRole("textbox")).not.toBeInTheDocument()
    await expect(
      canvas.getByRole("button", { name: "Edit: Pay the electricity bill" })
    ).toHaveFocus()
    await expect(highlighter.getHighlightedId()).toBeNull()
    await waitFor(() =>
      expect(liveRegionIn(canvasElement)).toHaveTextContent("Edit cancelled")
    )
  },
}

export const SaveEmptyStaysOpen: Story = {
  ...editable,
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Edit: Pay the electricity bill" })
    )
    await userEvent.clear(canvas.getByRole("textbox"))
    await userEvent.keyboard("{Enter}")

    const field = canvas.getByRole("textbox")
    await expect(field).toBeInvalid()
    await expect(field).toHaveFocus()
    await waitFor(() =>
      expect(liveRegionIn(canvasElement)).toHaveTextContent(
        "Type a task title — it can’t be empty or only spaces."
      )
    )
  },
}

export const SwitchSavesOpenEdit: Story = {
  ...editable,
  parameters: {
    docs: {
      description: {
        story:
          "Edit on another row saves the open edit first: its row shows the new title and the highlight, and the other row opens.",
      },
    },
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Edit: Pay the electricity bill" })
    )
    await userEvent.keyboard(" today")
    await userEvent.click(canvas.getByRole("button", { name: LEASE }))

    const field = canvas.getByRole("textbox")
    await expect(field).toHaveFocus()
    await expect(field).toHaveValue(todo[1]?.title)
    await expect(
      canvas.getByText("Pay the electricity bill today")
    ).toBeInTheDocument()
    await expect(highlighter.getHighlightedId()).toBe("pay")
    await waitFor(() =>
      expect(liveRegionIn(canvasElement)).toHaveTextContent("Task updated")
    )
  },
}

export const SwitchUnchangedIsSilent: Story = {
  ...editable,
  parameters: {
    docs: {
      description: {
        story:
          "An open edit with nothing changed closes quietly: “No changes” answers Save, not a switch.",
      },
    },
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Edit: Pay the electricity bill" })
    )
    // announce() empties the region at once, so if this message is still
    // there after the switch, nothing was announced.
    announce("Before the switch")
    await waitFor(() =>
      expect(liveRegionIn(canvasElement)).toHaveTextContent("Before the switch")
    )

    await userEvent.click(canvas.getByRole("button", { name: LEASE }))

    await expect(canvas.getByRole("textbox")).toHaveValue(todo[1]?.title)
    await expect(highlighter.getHighlightedId()).toBeNull()
    await expect(liveRegionIn(canvasElement)).toHaveTextContent(
      "Before the switch"
    )
  },
}

export const SwitchBlockedByEmptyTitle: Story = {
  ...editable,
  parameters: {
    docs: {
      description: {
        story:
          "A rejected title keeps the open edit, and focus goes back to its field. Once the title is fixed, the other row opens.",
      },
    },
  },
  play: async ({ canvas, canvasElement, step, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Edit: Pay the electricity bill" })
    )
    await userEvent.clear(canvas.getByRole("textbox"))
    await userEvent.click(canvas.getByRole("button", { name: LEASE }))

    await step("the open edit stays, with its error", async () => {
      const field = canvas.getByRole("textbox")
      await expect(field).toHaveValue("")
      await expect(field).toBeInvalid()
      await expect(field).toHaveFocus()
      await expect(
        canvas.getByRole("button", { name: LEASE })
      ).toBeInTheDocument()
      await waitFor(() =>
        expect(liveRegionIn(canvasElement)).toHaveTextContent(
          "Type a task title — it can’t be empty or only spaces."
        )
      )
    })

    await step("with the title fixed, the other row opens", async () => {
      await userEvent.keyboard("Pay the gas bill")
      await userEvent.click(canvas.getByRole("button", { name: LEASE }))

      await expect(canvas.getByRole("textbox")).toHaveValue(todo[1]?.title)
      await expect(canvas.getByText("Pay the gas bill")).toBeInTheDocument()
    })
  },
}

export const SwitchBlockedByLongTitle: Story = {
  ...editable,
  parameters: {
    docs: {
      description: {
        story:
          "A title over 200 characters keeps the open edit too. Focus comes back with the caret where the user left it.",
      },
    },
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Edit: Pay the electricity bill" })
    )
    // 24 + 180 = 204 characters.
    await userEvent.paste("x".repeat(180))
    const field = canvas.getByRole<HTMLTextAreaElement>("textbox")
    field.setSelectionRange(3, 3)
    await userEvent.click(canvas.getByRole("button", { name: LEASE }))

    await expect(canvas.getAllByRole("textbox")).toEqual([field])
    await expect(field).toHaveFocus()
    await expect(field.selectionStart).toBe(3)
    await waitFor(() =>
      expect(liveRegionIn(canvasElement)).toHaveTextContent(
        "Shorten the title by 4 characters — the limit is 200."
      )
    )
  },
}

export const SwitchWithKeyboard: Story = {
  ...editable,
  parameters: {
    docs: {
      description: {
        story:
          "From the field, Tab goes through Save and Cancel to the next row's checkbox and Edit. Enter there switches the edit as a click does.",
      },
    },
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Edit: Pay the electricity bill" })
    )
    await userEvent.keyboard(" today")
    await userEvent.keyboard("{Tab}{Tab}{Tab}{Tab}")

    await expect(canvas.getByRole("button", { name: LEASE })).toHaveFocus()

    await userEvent.keyboard("{Enter}")

    await expect(canvas.getByRole("textbox")).toHaveFocus()
    await expect(
      canvas.getByText("Pay the electricity bill today")
    ).toBeInTheDocument()
  },
}

export const TickWhileEditing: Story = {
  ...editable,
  parameters: {
    docs: {
      description: {
        story:
          "Ticking a row next to the edited one moves focus past the edit row, which has no checkbox. The edit stays open.",
      },
    },
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: LEASE }))
    await userEvent.click(
      canvas.getByRole("checkbox", {
        name: "Mark as done: Pay the electricity bill",
      })
    )

    await expect(args.onToggle).toHaveBeenCalledWith("pay")
    await expect(
      canvas.getByRole("checkbox", {
        name: "Mark as done: Book train tickets to Lviv",
      })
    ).toHaveFocus()
    await expect(args.focusFallback).not.toHaveBeenCalled()
    await expect(canvas.getByRole("textbox")).toHaveValue(todo[1]?.title)
  },
}
