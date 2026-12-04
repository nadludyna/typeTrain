// A round as a line on its result (Result.svelte): a point a word, in the
// order typed, as high as the word was fast. The scale is the round's own,
// rounded out to tens, and takes in the speed goal where there is one.

import type { WordSpeed } from "../core/round";

/** How many of the slowest words are marked on the line. */
const SLOWEST = 3;
/** A slow word is named under its point only this far, in px, from another named one: the slower keeps its name. */
const NAME_ROOM = 110;
/** The line keeps this far, in px, from the field's sides: a point's mark at an end stays inside the field. */
const SIDE = 8;

interface ChartPoint {
  word: WordSpeed;
  wpm: number;
  x: number;
  y: number;
  slow: boolean; // one of the round's slowest words
  named: boolean; // slow, and with room for its name under the line
}

interface Chart {
  points: ChartPoint[];
  line: string; // the path through the points
  area: string; // the same, closed along the bottom
  ticks: { value: number; y: number }[]; // the scale: top, middle, bottom
  goal: number | null; // the goal's height on the line's scale
}

/** roundChart draws the words that were timed on a width × height field; null when there are too few for a line. */
export function roundChart(words: WordSpeed[], width: number, height: number, goal?: number): Chart | null {
  const timed = words.flatMap((word) => (word.wpm === null ? [] : [{ word, wpm: word.wpm }]));
  if (timed.length < 2) return null;
  const speeds = timed.map((p) => p.wpm);
  const top = Math.ceil((Math.max(...speeds, goal ?? 0) * 1.1) / 10) * 10;
  const bottom = Math.floor((Math.min(...speeds, goal ?? Infinity) * 0.8) / 10) * 10;
  const y = (v: number) => height - ((v - bottom) / (top - bottom)) * height;
  const slowest = new Set(
    [...timed.keys()].sort((a, b) => (timed[a]?.wpm ?? 0) - (timed[b]?.wpm ?? 0)).slice(0, SLOWEST),
  );
  const points: ChartPoint[] = timed.map((p, n) => ({
    ...p,
    x: SIDE + (n / (timed.length - 1)) * (width - 2 * SIDE),
    y: y(p.wpm),
    slow: slowest.has(n),
    named: false,
  }));
  const named: ChartPoint[] = [];
  for (const p of points.filter((q) => q.slow).sort((a, b) => a.wpm - b.wpm)) {
    if (named.some((q) => Math.abs(q.x - p.x) < NAME_ROOM)) continue;
    p.named = true;
    named.push(p);
  }
  const line = points.map((p, n) => `${n ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  return {
    points,
    line,
    area: `${line} L${width - SIDE} ${height} L${SIDE} ${height} Z`,
    ticks: [top, Math.round((top + bottom) / 2), bottom].map((value) => ({ value, y: y(value) })),
    goal: goal === undefined ? null : y(goal),
  };
}
