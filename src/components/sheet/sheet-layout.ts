import * as stylex from "@stylexjs/stylex"

import { colors, media, sizes, spacing } from "@/tokens.stylex"

/**
 * Layout of one sheet row: the notebook margin cell, then the body. For
 * components that render a row, such as a task row or the composer. A page
 * composes those components rather than rows.
 */
export const sheetLayout = stylex.create({
  row: {
    display: "flex",
    minHeight: sizes.rowMinHeight,
  },
  margin: {
    alignItems: "flex-start",
    color: colors.accent,
    display: "flex",
    flexShrink: 0,
    justifyContent: "center",
    width: {
      default: sizes.marginWidth,
      [media.phone]: sizes.marginWidthMobile,
    },
  },
  body: {
    flexGrow: 1,
    minWidth: 0,
    paddingLeft: spacing.space3,
    paddingRight: {
      default: spacing.space4,
      [media.phone]: spacing.space3,
    },
  },
})
