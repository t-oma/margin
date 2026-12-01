import * as stylex from "@stylexjs/stylex"

import { colors, spacing } from "@/tokens.stylex"

/**
 * Shared by a task row and its edit row, so a row keeps its place when it
 * switches between them.
 */
export const taskRowLayout = stylex.create({
  root: {
    borderTopColor: colors.borderRow,
    borderTopStyle: {
      default: "solid",
      ":first-child": "none",
    },
    borderTopWidth: "1px",
  },
  // Puts the centre of the 44px marker 26px below the top of the row, level
  // with the first line of the title and the 44px buttons.
  marker: {
    paddingTop: spacing.space1,
  },
})
