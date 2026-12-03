---
name: tidy-up
description: Put typeTrain's page in order: size, placement, empty space, alignment, text and pictures, judged on rendered screenshots. Use when the maintainer says "наведи порядок", "докрути", "отполируй", "сделай красиво", "убери пустоту/кривизну", or after any change to what a person sees on the page.
---

# Tidy up: typeTrain

First read the shared checklist and follow it; this file only adds what is typeTrain's own.
`ui-change` is the checklist for every change to the page; this one is the deliberate pass when the
maintainer asks for order, and it uses the same `look.ts` photos.

```bash
gh api repos/nadludyna/nadludyna/contents/skills/tidy-up/SKILL.md -H "Accept: application/vnd.github.raw"
```

## Limits

- `DESIGN.md` wins over the shared list. One fixed frame (mode line, text, keyboard) in the same
  place on every screen, scaled whole to the window (`web/src/ui/fit.ts`); no layout shift; no
  dropdowns; short labels, never sentences; the text and letter rows get the most space, the
  keyboard sits low; dark stays dark.
- Motion (`DESIGN.md`, "Motion"): only `transform` and `opacity`, one easing curve, the durations
  in its table, nothing glides per keystroke, nothing under reduced motion. On the typing screen
  nothing recalculates per frame: measure with `node e2e/perf.ts --against main` (goal 15 %).
- typeTrain is a website, not a desktop app: the shared "Window" section does not apply. Its fonts
  are Space Grotesk and Geist Mono, not Onest (Cyrillic comes from Manrope served under the
  Space Grotesk name, `web/src/app.css`); the layout check flags any other font.
- Every word is final in en, pl and ru (`web/src/core/texts/`); check the longest language.
- A phone (touch, under 768 px) shows the page but does not type: no key chips there, and the
  frame reflows and scrolls instead of shrinking (`@custom-variant phone` in `web/src/app.css`).

## Render

```bash
cd web && npm ci && npm run build && cd .. && go run ./cmd/typetrain   # http://localhost:3000
cd web && npm run dev                                                   # the page with hot reload
cd web && node e2e/look.ts --against main   # before/after photos in look/index.html
cd web && node e2e/look.ts --only learn     # only the states whose name contains "learn"
go run ./tools/check                        # every linter and test, browser checks included
```

- `look.ts` builds both sides itself, serves them on :3300, shoots 1920×1080, 1366×768 and 390×844
  in dark and light, and prints what the layout check (`web/e2e/layout.ts`) found. Read that
  output, then look at every photo, not only the changed one.
- States (top of `web/e2e/look.ts`): basics, a Basics line typed, Basics done, the guide, Learn
  check-in, Learn idle, typing and paused, Reinforce (plain, clean with a strike, sprint), Learn
  and Reinforce stats, settings. Add a state there when a new screen appears.
- `npx playwright test` (in `web/`) also runs `layout.spec.ts`: 1280×720 and 683×384 (a laptop at
  200 % zoom) on top of those sizes, in all three languages.
- Keyboard only: Esc opens settings, the backquote opens stats (as `look.ts` does).
- The README screenshot (`docs/screenshot.png`, 2880×1420) is Learn mid-round with the hand on
  the keyboard, dark, at deviceScaleFactor 2.

## Learned here

- No empty lines under the text, and at most 48 px between the mode line and the text: the
  layout check fails both as a "hole" (`web/e2e/layout.ts`).
- A button's single label sits within 1.5 px of its centre (`web/e2e/layout.ts`).
- A wide window at 100 % left the frame a small island: `fit` scales it up to 1.35× as well as
  down (`web/src/ui/fit.ts`).
- On a phone there is no keyboard and room to spare below, so the screen starts at the top under
  the modes instead of being centred (`web/src/App.svelte`).
- A control that only sometimes applies is placed where it does not move its neighbours
  (`DESIGN.md`, Layout 2).
