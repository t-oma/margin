import { type InputEvent, useState } from "react"

import { announce } from "@/components/live-region"

import {
  TASK_MAX_TITLE_LENGTH,
  type TitleError,
  titleLength,
  validateTitle,
} from "../model"
import { titleErrorMessage } from "./title-messages"

const EMPTY: TitleError = { ok: false, error: "empty" }

// The counter shows from this length up, before the limit is reached.
const COUNTER_FROM = 180

/** The draft's props for its title field, to spread onto `TextField`. */
export type TitleFieldProps = {
  value: string
  counter: string | undefined
  error: string | undefined
  onInput: (event: InputEvent<HTMLTextAreaElement>) => void
}

export function useTitleDraft(initial: string) {
  const [title, setTitle] = useState(initial)
  // An empty field is normal, so "empty" shows only after a submit.
  const [triedEmpty, setTriedEmpty] = useState(false)

  const live = validateTitle(title)
  // "long" follows the text while it is typed.
  const tooLong = !live.ok && live.error === "long" ? live : null
  const error = tooLong ?? (triedEmpty ? EMPTY : null)
  const length = titleLength(title)

  const fieldProps: TitleFieldProps = {
    value: title,
    counter:
      length >= COUNTER_FROM ? `${length}/${TASK_MAX_TITLE_LENGTH}` : undefined,
    error: error ? titleErrorMessage(error) : undefined,
    onInput: (event: InputEvent<HTMLTextAreaElement>) => {
      setTitle(event.currentTarget.value)
      setTriedEmpty(false)
    },
  }

  function reset(next = "") {
    setTitle(next)
    setTriedEmpty(false)
  }

  // Shows and announces why the store rejected the title. A new title and an
  // edited one fail alike; what happens on success stays with each caller.
  function reject(result: TitleError) {
    // "long" already shows while typing; only "empty" waits for a submit.
    if (result.error === "empty") setTriedEmpty(true)
    announce(titleErrorMessage(result))
  }

  return { title, fieldProps, reset, reject }
}
