// What a round did, as its result shows it: the mode's own measure first,
// then what the round changed. Learn and Reinforce show it where the text
// stands (ResultStrip), Freetype on a card (FreetypeResult).

import type { Round } from "../core/api-types";

/** How many rounds before this one a result compares it with. */
const PAST_ROUNDS = 10;

export type MeasureKind = "accuracy" | "speed" | "steadiness";

/** One measure of the round, with the same measure of the rounds before it. */
export interface Measure {
  kind: MeasureKind;
  value: number;
  past: number[]; // oldest first
  mark?: number; // the mode's bar: Learn's unlock accuracy, Reinforce's speed goal
}

/** What a round changed. */
export type Change =
  | { kind: "letter"; letter: string }
  | { kind: "level"; up: boolean; words: number } // Reinforce's word level, Freetype's word list
  | { kind: "goal"; from: number; to: number }
  | { kind: "best"; wpm: number };

export interface WordSpeed {
  word: string;
  wrong: boolean;
  wpm: number | null;
  acc: number; // % of its letters right on the first try
  ms: number; // the time its timed presses took
  why: string;
}

export interface RoundResult {
  measures: Measure[]; // the mode's own first
  changes: Change[];
  tired: boolean;
  words: WordSpeed[]; // Freetype's card shows them; empty elsewhere
}

/** slowestFirst is the words from slow to fast; a word without a speed goes last, equal ones keep the typing order. */
export function slowestFirst(words: WordSpeed[]): WordSpeed[] {
  return words.toSorted((a, b) =>
    a.wpm === null || b.wpm === null ? Number(a.wpm === null) - Number(b.wpm === null) : a.wpm - b.wpm,
  );
}

/** previous is the rounds before this one, oldest first, from a history that holds this round first. */
export function previous(history: Round[], n = PAST_ROUNDS): Round[] {
  return history.slice(1, n + 1).reverse();
}

const read: Record<MeasureKind, (r: Round) => number | null | undefined> = {
  accuracy: (r) => r.accuracy,
  speed: (r) => r.wpm,
  steadiness: (r) => r.consistency,
};

/**
 * measures is the round's measures in the mode's order, each with the rounds
 * before it from the mode's history (newest first, this round at its head).
 * A measure with no value (steadiness of a short round) is left out; the mark
 * belongs to the first measure.
 */
export function measures(
  order: MeasureKind[],
  values: Record<MeasureKind, number | null>,
  history: Round[],
  mark?: number,
): Measure[] {
  const before = previous(history);
  const out: Measure[] = [];
  for (const kind of order) {
    const value = values[kind];
    if (value === null) continue;
    const past = before.map(read[kind]).filter((v): v is number => typeof v === "number");
    out.push(out.length === 0 && mark ? { kind, value, past, mark } : { kind, value, past });
  }
  return out;
}

/** delta is the measure against the mean of the rounds before, rounded; null when there are none. */
export function delta(m: Measure): number | null {
  if (!m.past.length) return null;
  const mean = m.past.reduce((s, v) => s + v, 0) / m.past.length;
  return Math.round(m.value - mean);
}
