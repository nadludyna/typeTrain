// How a round's result reads on the page: each measure's name, colour and
// unit, its change against the rounds before, and each change the round made
// as a chip, in the strip (ResultStrip.svelte).

import type { Move } from "../core/api-types";
import { T } from "../core/texts.svelte";
import { type Change, delta, type Measure, type MeasureKind, short } from "./result";

export const MEASURE: Record<MeasureKind, { color: string; label: () => string; unit: () => string }> = {
  accuracy: { color: "text-good-text", label: () => T.result.accuracy, unit: () => "%" },
  speed: { color: "text-accent-text", label: () => T.result.speed, unit: () => T.live.wpm },
  steadiness: { color: "text-steady", label: () => T.result.steadiness, unit: () => "%" },
};

export interface Chip {
  text: string;
  tone: string;
}

const TONE = {
  up: "bg-good/15 text-good-text",
  down: "bg-bad-soft text-bad",
  flat: "bg-raised text-sub",
  gold: "bg-accent/15 text-accent-text",
  steady: "bg-steady/15 text-steady",
};

export interface Mark {
  text: string;
  color: string;
}

/** deltaMark is a measure against the round before it: which way and by how much; null for a first round or no change. */
export function deltaMark(m: Measure): Mark | null {
  const d = delta(m);
  if (!d) return null;
  return { text: `${d > 0 ? "▲" : "▼"}${Math.abs(d)}`, color: d > 0 ? "text-good-text" : "text-bad" };
}

/** verdict names Learn's mark, in the ring's words, and says whether the round reached it. */
export function verdict(m: Measure): { reached: boolean; text: string } {
  return { reached: short(m) === 0, text: T.letter.toUnlock(m.mark ?? 0) };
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
    case "struck":
      return { text: T.result.struck, tone: TONE.down };
    case "passed":
      return { text: T.result.passed(T.difficulty[c.difficulty]), tone: TONE.up };
  }
}

// a word's speed as its colour, slow to fast, in the round's own spread
const HEAT = [
  "text-bad",
  "text-[color-mix(in_oklab,var(--bad),var(--accent-text))]",
  "text-accent-text",
  "text-[color-mix(in_oklab,var(--accent-text),var(--good-text))]",
  "text-good-text",
];

/** heat gives each speed its colour between the slowest and the fastest of them; a word with no speed has none. */
export function heat(speeds: (number | null)[]): (wpm: number | null) => string {
  const known = speeds.filter((v): v is number => v !== null);
  const [lo, hi] = [Math.min(...known), Math.max(...known)];
  return (wpm) => {
    if (wpm === null || hi === lo) return "text-ink";
    return HEAT[Math.min(HEAT.length - 1, Math.floor(((wpm - lo) / (hi - lo)) * HEAT.length))] ?? "text-ink";
  };
}

/** pairMark is a weak pair's time in the round against its time before: down is faster, and good; null for no change. */
export function pairMark(m: Move): Mark | null {
  const d = Math.round(m.now) - Math.round(m.was);
  if (!d) return null;
  return { text: `${d < 0 ? "▼" : "▲"}${Math.abs(d)}`, color: d < 0 ? "text-good-text" : "text-bad" };
}
