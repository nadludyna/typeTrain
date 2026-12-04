import { describe, expect, it } from "vitest";
import { calendar } from "./days";

// a Friday; the rounds are stamped in local time, as the page reads them
const today = new Date(2026, 11, 4, 15);
const at = (daysAgo: number, seconds = 300) => ({ at: new Date(2026, 11, 4 - daysAgo, 10).toISOString(), seconds });

describe("calendar", () => {
  it("lays whole weeks from a Monday, the last one today's, its coming days marked", () => {
    const c = calendar([], today, 4, 900);
    expect(c.days).toHaveLength(28);
    expect(c.days[0]?.date.getDay()).toBe(1);
    expect(c.days.filter((d) => d.ahead).map((d) => d.date.getDate())).toEqual([5, 6]);
    expect(c.days.at(-3)?.date.getDate()).toBe(4);
  });
  it("sums a day's rounds and shades it by its share of the goal", () => {
    const c = calendar([at(0, 100), at(0, 100), at(1, 450), at(2, 900), at(3, 2000)], today, 4, 900);
    const by = (ago: number) => c.days.find((d) => d.date.getDate() === 4 - ago && d.date.getMonth() === 11);
    expect(by(0)).toMatchObject({ rounds: 2, seconds: 200, shade: 1 });
    expect(by(1)?.shade).toBe(2);
    expect(by(2)?.shade).toBe(4);
    expect(by(3)?.shade).toBe(4);
    expect(by(-1)?.shade).toBe(0);
    expect(c.typed).toBe(4);
  });
  it("without a goal the longest day is the brightest", () => {
    const c = calendar([at(0, 100), at(1, 400)], today, 2, 0);
    expect(c.days.filter((d) => d.rounds).map((d) => d.shade)).toEqual([4, 1]);
  });
  it("counts the days in a row up to today, or to yesterday before today's first round", () => {
    expect(calendar([at(0), at(1), at(2), at(4)], today, 4, 900).row).toBe(3);
    expect(calendar([at(1), at(2), at(4)], today, 4, 900).row).toBe(2);
    expect(calendar([at(2), at(3)], today, 4, 900).row).toBe(0);
  });
  it("names the weeks a month starts in", () => {
    const c = calendar([], today, 8, 900);
    expect(c.months.map((m) => [m.week, m.date.getMonth()])).toEqual([
      [2, 10],
      [7, 11],
    ]);
  });
});
