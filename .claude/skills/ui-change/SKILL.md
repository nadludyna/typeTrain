---
name: ui-change
description: Use when changing anything a person sees in typeTrain's page (web/src): layout, a component, motion, a text. The checklist that keeps the page from breaking where you did not look.
---

# Changing the interface

1. Read `DESIGN.md` and the part of `AGENTS.md` about the interface.
2. Before the change, photograph the screens it can touch: `node e2e/look.ts --only <state>` in `web/` (states are listed at the top of `e2e/look.ts`).
3. Make the change. Words go in `web/src/core/texts/` in en, pl and ru.
4. Run `node e2e/look.ts --against main` and read what the layout check printed: it must find nothing. For a change you can see, open `look/index.html` and look at every photo, at 1920, 1366 and 390, dark and light: the whole page, not only what you changed. A small one (a word, a pixel) needs only the clean check.
5. Fix what sticks out, overlaps, jumps, hides or leaves a hole, and look again.
6. Run the checks and read their full output: `npx svelte-check --fail-on-warnings`, `npx biome check .`, `npx knip`, `npx vitest run`, the browser checks (`npx playwright test`); `node e2e/perf.ts --against main` when code that runs on every key press changed.
7. In the PR: what changed, the before and after photos of a change you can see, and the numbers you read.
