import { describe, expect, it } from "vitest";
import { FIRST, line, STEPS, WIDEST } from "./basics";

/** seeded is a small repeatable random, so a failing line can be seen again. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2 ** 31;
    return s / 2 ** 31;
  };
}

// the keys each step may use: the first line's keys
const allowed = FIRST.map((l) => new Set(l.replace(/ /g, "")));
allowed[2] = new Set("asdfjkl;"); // the rhythm takes the whole home row
allowed[3] = new Set("dekifrjuswlo"); // the reach up has two more lanes than its first line shows
allowed[4] = new Set("asdfjkl;eiru");

describe("Basics lines", () => {
  it("has a first line for every step", () => {
    expect(FIRST).toHaveLength(STEPS);
  });

  it("makes lines only from the keys of their step, never empty", () => {
    for (let step = 0; step < STEPS; step++) {
      for (let seed = 1; seed <= 200; seed++) {
        const l = line(step, seeded(seed));
        expect(l.length).toBeGreaterThan(0);
        expect(l).not.toMatch(/^ | $| {2}/);
        for (const ch of l.replace(/ /g, "")) expect(allowed[step]?.has(ch), `${ch} in step ${step}: ${l}`).toBe(true);
      }
    }
  });

  it("makes no line wider than the widest its step names", () => {
    for (let step = 0; step < STEPS; step++) {
      expect(FIRST[step]?.length).toBeLessThanOrEqual(WIDEST[step] ?? 0);
      for (let seed = 1; seed <= 500; seed++)
        expect(line(step, seeded(seed)).length, `step ${step}`).toBeLessThanOrEqual(WIDEST[step] ?? 0);
    }
  });

  it("gives a different line when asked again", () => {
    for (let step = 0; step < STEPS; step++) {
      const rand = seeded(7);
      const lines = new Set(Array.from({ length: 10 }, () => line(step, rand)));
      expect(lines.size).toBeGreaterThan(1);
    }
  });

  it("always has both F and J in the first step", () => {
    for (let seed = 1; seed <= 200; seed++) {
      const l = line(0, seeded(seed));
      expect(l).toContain("f");
      expect(l).toContain("j");
    }
  });

  it("works with a random that sits at its edges", () => {
    for (let step = 0; step < STEPS; step++) {
      expect(line(step, () => 0).length).toBeGreaterThan(0);
      expect(line(step, () => 0.999999).length).toBeGreaterThan(0);
    }
  });
});
