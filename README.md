# Margin

A personal task tracker: one list of tasks in two sections, To do and Done, saved in the browser's localStorage and kept in sync across tabs. The page looks like a notebook sheet, with checkboxes in the margin.

## Stack

- React 19 with the React Compiler, TypeScript
- StyleX for styles, with design tokens in `src/tokens.stylex.ts`
- Zod (mini) to check the saved data when it is read back
- Vite, Vitest, and Storybook 10, whose play tests run in Vitest through Playwright
- pnpm

`tsc` is TypeScript 7 (the `@typescript/native` alias). The `typescript` package is TypeScript 6, kept for typescript-eslint.

## Scripts

| Command                          | What it does                                   |
| -------------------------------- | ---------------------------------------------- |
| `pnpm dev`                       | Dev server                                     |
| `pnpm build`                     | Type check (`tsc -b`) and production build     |
| `pnpm test`                      | Unit tests                                     |
| `pnpm vitest run`                | Unit tests and Storybook play tests (Chromium) |
| `pnpm storybook`                 | Storybook on port 6006                         |
| `pnpm lint`                      | ESLint                                         |
| `pnpm format`, `pnpm format:fix` | Check, or apply, Prettier formatting           |

## Layout

- `src/components/` is a generic UI kit. It never mentions tasks.
- `src/tasks/` is the task domain:
  - `model.ts`: pure functions over tasks;
  - `storage.ts`: the schema of the saved data;
  - `store.ts`: the state and its actions, over any storage, synced across tabs;
  - `local-task-store.ts`: the app's one store, over localStorage;
  - `use-tasks.ts`: reads a store into React;
  - `ui/`: `TaskBoard`, which holds the rest: the composer, lists, rows and toast.
- `src/app/` composes the page: the header, the heading and
  `<TaskBoard store={localTaskStore} />`.

## Design

The design and spec are in `docs/margin-v1-2.html`, a single packed file. Open it in a browser.
