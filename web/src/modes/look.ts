// How a round's result reads on the page: each measure's name, colour and
// unit, its change against the rounds before, and each change the round made
// as a chip. The strip (Learn, Reinforce) and Freetype's card share it.

import { T } from "../core/texts.svelte";
import { type Change, delta, type Measure, type MeasureKind } from "./result";

// bar: the colour of a measure's scale short of its mark (reaching it turns it green)
export const MEASURE: Record<MeasureKind, { color: string; bar: string; label: () => string; unit: () => string }> = {
  accuracy: { color: "text-good", bar: "var(--color-accent)", label: () => T.result.accuracy, unit: () => "%" },
  speed: { color: "text-accent-text", bar: "var(--color-accent)", label: () => T.result.speed, unit: () => T.live.wpm },
  steadiness: { color: "text-steady", bar: "var(--color-steady)", label: () => T.result.steadiness, unit: () => "%" },
};

/** against names what a measure's change is measured against, "" for a first round. */
export function against(m: Measure): string {
  return m.past.length ? T.result.against(m.past.length) : "";
}

/** markLabel names the mode's bar: Reinforce's speed goal, Learn's unlock accuracy, Freetype's steadiness for a bigger list. */
export function markLabel(m: Measure): string {
  if (m.mark === undefined) return "";
  if (m.kind === "speed") return T.result.goal(m.mark);
  return m.kind === "steadiness" ? T.result.listAt(m.mark) : T.result.unlockAt(m.mark);
}

export interface Chip {
  text: string;
  tone: string;
}

const TONE = {
  up: "bg-good/15 text-good",
  down: "bg-bad-soft text-bad",
  flat: "bg-raised text-sub",
  gold: "bg-accent/15 text-accent-text",
  steady: "bg-steady/15 text-steady",
};

/** deltaChip is a measure against the mean of the rounds before it. */
export function deltaChip(m: Measure): Chip {
  const d = delta(m);
  if (d === null) return { text: T.result.first, tone: TONE.flat };
  if (d === 0) return { text: T.result.same, tone: TONE.flat };
  return { text: d > 0 ? `+${d}` : `${d}`, tone: d > 0 ? TONE.up : TONE.down };
}

/** changeChip is one change the round made; a level going down is quiet, not red: it follows the rounds. */
export function changeChip(c: Change): Chip {
  switch (c.kind) {
    case "letter":
      return { text: T.result.letter(c.letter), tone: TONE.steady };
    case "level":
      return { text: c.up ? T.result.levelUp(c.words) : T.result.levelDown(c.words), tone: c.up ? TONE.up : TONE.flat };
    case "goal":
      return { text: T.result.goalUp(c.from, c.to), tone: TONE.gold };
    case "best":
      return { text: T.result.best(c.wpm), tone: TONE.gold };
  }
}
