import type { AriaAttributes } from "react"

/** Whether `aria-invalid` marks the control invalid: any value but false and "false". */
export function isAriaInvalid(value: AriaAttributes["aria-invalid"]) {
  return Boolean(value) && value !== "false"
}
