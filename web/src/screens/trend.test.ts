import { describe, expect, it } from "vitest";
import { trendChart } from "./trend";

const rounds = (values: number[], day = (n: number) => `day ${Math.floor(n / 3)}`) =>
  values.map((value, n) => ({ value, day: day(n) }));

describe("trendChart", () => {
  it("needs two rounds for a line", () => {
    expect(trendChart(rounds([40]), 800, 150, { step: 10 })).toBeNull();
  });
  it("scales to whole steps around the rounds and the line to reach", () => {
    const t = trendChart(rounds([31, 38, 44]), 800, 150, { step: 10, mark: 50 });
    expect(t?.ticks.map((k) => k.value)).toEqual([60, 40, 20]);
    expect(t?.mark).toBeCloseTo(37.5);
  });
  it("never scales a percentage over its top", () => {
    const t = trendChart(rounds([96, 99, 100]), 800, 150, { step: 5, most: 100, mark: 90 });
    expect(t?.ticks.map((k) => k.value)).toEqual([100, 93, 85]);
  });
  it("marks the highest round, the latest of equals", () => {
    const t = trendChart(rounds([50, 62, 62, 40]), 800, 150, { step: 10 });
    expect(t?.points.map((p) => p.best)).toEqual([false, false, true, false]);
  });
  it("draws the mean of each round and its neighbours beside the rounds themselves", () => {
    const t = trendChart(rounds([40, 60, 40, 60]), 800, 100, { step: 10, smooth: 3 });
    expect(t?.line).not.toBe(t?.mean);
    // 50, 46.7, 53.3, 50 on a 30–70 scale: the mean's ends are the two rounds there, halfway up
    expect(t?.mean.startsWith("M8.0 50.0")).toBe(true);
    expect(trendChart(rounds([40, 60, 40, 60]), 800, 100, { step: 10 })?.mean).toBe(
      trendChart(rounds([40, 60, 40, 60]), 800, 100, { step: 10 })?.line,
    );
  });
  it("names a day where it starts, if the one before and the field's end left room", () => {
    const t = trendChart(rounds([1, 2, 3, 4, 5, 6, 7, 8, 9]), 800, 150, { step: 10 });
    expect(t?.days.map((d) => d.label)).toEqual(["day 0", "day 1", "day 2"]);
    const tight = trendChart(
      rounds([1, 2, 3, 4], (n) => `day ${n}`),
      240,
      150,
      { step: 10 },
    );
    expect(tight?.days.map((d) => d.label)).toEqual(["day 0", "day 2"]);
  });
});
