import { describe, expect, it } from "vitest";
import type { Round } from "../core/api-types";
import { delta, measures, previous, slowestFirst, type WordSpeed } from "./result";

const round = (wpm: number): Round => ({
  mode: "freetype",
  length: "words-30",
  wpm,
  accuracy: 100,
  chars: 0,
  finishedAt: "",
});

describe("previous", () => {
  // the server sends a mode's rounds newest first, this round at the head
  const history = [60, 59, 58, 57, 56, 55, 54, 53, 52, 51, 50, 49].map(round);

  it("is the rounds just before this one, oldest first", () => {
    expect(previous(history, 3).map((r) => r.wpm)).toEqual([57, 58, 59]);
  });

  it("leaves this round out when there are few", () => {
    expect(previous(history.slice(0, 2)).map((r) => r.wpm)).toEqual([59]);
    expect(previous(history.slice(0, 1))).toEqual([]);
  });
});

describe("measures", () => {
  const history: Round[] = [
    { ...round(70), accuracy: 99, consistency: 90 },
    { ...round(50), accuracy: 95, consistency: 80 },
    { ...round(40), accuracy: 97, consistency: null },
  ];

  it("keeps the mode's order, gives the mark to the first, and leaves out a missing value", () => {
    const out = measures(
      ["steadiness", "speed", "accuracy"],
      { steadiness: null, speed: 70, accuracy: 99 },
      history,
      30,
    );
    expect(out).toEqual([
      { kind: "speed", value: 70, past: [40, 50], mark: 30 },
      { kind: "accuracy", value: 99, past: [97, 95] },
    ]);
  });

  it("skips rounds that have no value for a measure", () => {
    const [m] = measures(["steadiness"], { steadiness: 90, speed: 70, accuracy: 99 }, history);
    expect(m?.past).toEqual([80]);
  });
});

describe("delta", () => {
  it("is the round against the mean before it, none for the first round", () => {
    expect(delta({ kind: "speed", value: 70, past: [40, 50] })).toBe(25);
    expect(delta({ kind: "speed", value: 70, past: [] })).toBeNull();
  });
});

describe("slowestFirst", () => {
  const word = (w: string, wpm: number | null): WordSpeed => ({ word: w, wrong: false, wpm, acc: 100, ms: 0, why: "" });

  it("orders the words from slow to fast, untimed ones last, equal ones as typed", () => {
    const typed = [word("the", 80), word("was", null), word("which", 40), word("and", 80), word("could", 55)];
    expect(slowestFirst(typed).map((w) => w.word)).toEqual(["which", "could", "the", "and", "was"]);
  });
});
