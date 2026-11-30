Be concise. Code, comments, commits: English.
First find out what is being done and why; say it back in a sentence and wait for a yes. Unclear words, data or flow: settle them before code.
Run: `cd web && npm ci && npm run build`, then `go run ./cmd/typetrain` → http://localhost:3000; `npm run dev` in `web/` for the page with hot reload. `DATABASE_URL=postgres://…` keeps data in PostgreSQL, else memory.
Check before a PR: `go run ./tools/check`. It runs every linter and test; what it enforces is not repeated here.
An interface change follows `DESIGN.md` and is checked against it before it is shown.
Every tunable number lives in `internal/config`. Comments say why, never history: history is git.
A change to the typing screen is measured against `main` before the PR: `node e2e/perf.ts --against main` in `web/`.
A change to how a mode picks words: show `go run ./tools/sim` before and after.
Ask before: a new dependency, a change to a mode's algorithm, cutting or adding a feature.
One topic, one branch from fresh `main`, one PR. Push and PRs only when the maintainer says so; never push to `main`.
Merging, and turning on auto-merge, only when the maintainer says so for that PR: green CI shows nothing broke, not that the right thing was done.
PR body: what changed, what else it touches, how it was checked (commands and numbers).
Names follow `DESIGN.md` and the words the page already shows; a clash between a term and an identifier is raised, not worked around.
Before changing an engine or a mode, read its tests and `git log` for why it is so.
Data is deleted only where the person asked for it (resetting progress); anywhere else it is marked, not dropped.
An interface you're unsure of: throwaway variants first; the chosen one is written again to these rules, never copied.
Work bigger than one PR: dependency-ordered steps, shared code first; additive first (a new migration, a new component), destructive last (dropping a column, changing the API).
No comment excuses a workaround: fix the adapter, or name the edge case in a test.
TypeScript: `as` only where outside data comes in (`core/api.ts`, `core/stored.ts`); `interface extends`, not `&`; no magic strings for routes and keys.
The server only through `core/api.ts`, every promise handled. A new `$effect` goes into a `.svelte.ts` module, not a component.
A touched file leaves no worse: no new `as`, no new effect in a component, no new warning.
A bug: a failing test or e2e check first, then the fix, then the same check passing.
Searches, logs and self-contained tasks go to sub-agents; decisions go into the repo before `/compact`.
`AGENTS.local.md`, if present, holds the maintainer's personal rules and wins over this file.
