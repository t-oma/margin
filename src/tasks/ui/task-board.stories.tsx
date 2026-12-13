import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, waitFor, within } from "storybook/test"

import { announce, LiveRegion } from "@/components/live-region"

import { completeTask, createTask, type Task } from "../model"
import { createMemoryTaskStore } from "../testing"
import { clearHighlight, highlighter } from "./highlight"
import { TaskBoard } from "./task-board"

const CREATED = "2026-11-17T10:00:00.000Z"

const pay = createTask("pay", "Pay the electricity bill", CREATED)
const tickets = createTask("tickets", "Book train tickets to Lviv", CREATED)
const lease = completeTask(
  createTask("lease", "Sign the lease", CREATED),
  CREATED
)

type BoardProps = { tasks: Task[] }

// The board over its own task store in memory, which starts with `tasks`.
function Board({ tasks }: BoardProps) {
  const [store] = useState(() => createMemoryTaskStore(tasks))
  return <TaskBoard store={store} />
}

const meta = {
  title: "Tasks/TaskBoard",
  component: Board,
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "Everything the page shows about tasks: the counts, the New task row, the To do and Done sections and the toast after a tick. The app gives it `localTaskStore`; these stories give each board its own store in memory, starting with `tasks`.\n\nA tick shows a toast with Undo. Undo puts the task back in To do, highlights it and focuses its checkbox. When the last task leaves To do, focus goes to the New task field; when the last leaves Done, to Done's Hide button.",
      },
    },
  },
  decorators: [
    (Story) => (
      <>
        <Story />
        <LiveRegion />
      </>
    ),
  ],
  args: {
    tasks: [pay, tickets, lease],
  },
  // The announcer and the highlighter are shared by all stories: empty them,
  // so a message or a highlight from an earlier story can't pass for this
  // one's.
  beforeEach: () => {
    announce("")
    const highlighted = highlighter.getHighlightedId()
    if (highlighted) clearHighlight(highlighted)
  },
} satisfies Meta<typeof Board>

export default meta
type Story = StoryObj<typeof meta>

// The region rendered by the decorator. It is read directly, because a
// message such as "Marked as done: …" is also shown in the toast.
function liveRegionIn(canvasElement: HTMLElement) {
  const region = canvasElement.querySelector("[aria-live]")
  if (!region) throw new Error("The story has no live region")
  return region
}

// The tasks in one section, found by its heading.
function section(
  canvas: {
    getByRole: (role: "region", options: { name: string }) => HTMLElement
  },
  name: "To do" | "Done"
) {
  return within(canvas.getByRole("region", { name }))
}

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/^2 to do\s+1 done$/)).toBeVisible()
    await expect(
      section(canvas, "To do").getByText("Pay the electricity bill")
    ).toBeVisible()
    await expect(
      section(canvas, "Done").getByText("Sign the lease")
    ).toBeVisible()
  },
}

export const FirstTask: Story = {
  args: {
    tasks: [],
  },
  parameters: {
    docs: {
      description: {
        story:
          "With no tasks the sheet has only the New task row and an empty state. The first task brings in both sections.",
      },
    },
  },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText("No tasks yet")).toBeVisible()
    await expect(canvas.getByText("Start your list")).toBeVisible()
    await expect(canvas.queryByRole("region")).not.toBeInTheDocument()

    await userEvent.type(
      canvas.getByRole("textbox", { name: "New task" }),
      "Buy milk{Enter}"
    )

    await expect(canvas.getByText(/^1 to do\s+0 done$/)).toBeVisible()
    await expect(section(canvas, "To do").getByText("Buy milk")).toBeVisible()
    await expect(
      section(canvas, "Done").getByText("Nothing finished yet")
    ).toBeVisible()
  },
}

export const CompleteThenUndo: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "A tick moves the task to Done and shows the toast. Undo brings it back to To do, highlighted, with focus on its checkbox, and closes the toast.",
      },
    },
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("checkbox", {
        name: "Mark as done: Pay the electricity bill",
      })
    )

    await expect(
      section(canvas, "Done").getByText("Pay the electricity bill")
    ).toBeVisible()
    await expect(canvas.getByText(/^1 to do\s+2 done$/)).toBeVisible()
    await expect(
      canvas.getByText("Marked as done: Pay the electricity bill", {
        selector: "span",
      })
    ).toBeVisible()

    await userEvent.click(canvas.getByRole("button", { name: "Undo" }))

    const checkbox = canvas.getByRole("checkbox", {
      name: "Mark as done: Pay the electricity bill",
    })
    await expect(checkbox).toHaveFocus()
    await expect(
      section(canvas, "To do").getByText("Pay the electricity bill")
    ).toBeVisible()
    await expect(canvas.getByText(/^2 to do\s+1 done$/)).toBeVisible()
    await expect(highlighter.getHighlightedId()).toBe("pay")
    await expect(
      canvas.queryByRole("button", { name: "Undo" })
    ).not.toBeInTheDocument()
    await waitFor(() =>
      expect(liveRegionIn(canvasElement)).toHaveTextContent(
        "Undone. Pay the electricity bill is back in To do"
      )
    )
  },
}

export const ReopenClosesToast: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Unticking the task in Done puts it back as well, so the toast about it goes.",
      },
    },
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("checkbox", {
        name: "Mark as done: Pay the electricity bill",
      })
    )
    await expect(canvas.getByRole("button", { name: "Undo" })).toBeVisible()

    await userEvent.click(
      canvas.getByRole("checkbox", {
        name: "Mark as not done: Pay the electricity bill",
      })
    )

    await expect(
      section(canvas, "To do").getByText("Pay the electricity bill")
    ).toBeVisible()
    await expect(
      canvas.queryByRole("button", { name: "Undo" })
    ).not.toBeInTheDocument()
  },
}

export const LastTaskMoves: Story = {
  args: {
    tasks: [pay],
  },
  parameters: {
    docs: {
      description: {
        story:
          "The last task to leave To do sends focus to the New task field; the last to leave Done sends it to Done's Hide button.",
      },
    },
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("checkbox", {
        name: "Mark as done: Pay the electricity bill",
      })
    )

    await expect(
      canvas.getByRole("textbox", { name: "New task" })
    ).toHaveFocus()
    await expect(
      section(canvas, "To do").getByText("All done. Nothing left to do.")
    ).toBeVisible()

    await userEvent.click(
      canvas.getByRole("checkbox", {
        name: "Mark as not done: Pay the electricity bill",
      })
    )

    await expect(
      canvas.getByRole("button", { name: "Hide Done" })
    ).toHaveFocus()
    await expect(
      section(canvas, "Done").getByText("Nothing finished yet")
    ).toBeVisible()
  },
}

export const CollapseDone: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Hide and Show on Done fold its tasks away and back, and say so in the live region.",
      },
    },
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Hide Done" }))

    await expect(canvas.getByText("Sign the lease")).not.toBeVisible()
    await waitFor(() =>
      expect(liveRegionIn(canvasElement)).toHaveTextContent("Done tasks hidden")
    )

    await userEvent.click(canvas.getByRole("button", { name: "Show Done" }))

    await expect(canvas.getByText("Sign the lease")).toBeVisible()
    await waitFor(() =>
      expect(liveRegionIn(canvasElement)).toHaveTextContent("Done tasks shown")
    )
  },
}
