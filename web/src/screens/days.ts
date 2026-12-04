// The stats' calendar of days: the last weeks as columns, Monday on top, a
// day as bright as the time typed on it. It counts the days typed and how
// many of them stand in a row up to today.

import type { Typed } from "../core/api-types";

/** A day is drawn in one of this many shades above the empty one; the brightest is a day at its goal. */
const SHADES = 4;
const DAY = 24 * 60 * 60 * 1000;

interface Day {
  date: Date;
  rounds: number;
  seconds: number;
  shade: number; // 0 nothing typed … SHADES the goal reached
  ahead: boolean; // a day of this week that has not come yet
}

interface Calendar {
  days: Day[]; // week after week, each from its Monday
  months: { week: number; date: Date }[]; // the weeks a month's first day is in
  typed: number; // days with a round on them
  row: number; // days in a row up to today, or up to yesterday while today has no round yet
}

const morning = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const keyOf = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/** calendar lays the rounds on the weeks that end with today's. goal is a day's goal in seconds; without one (0)
 * the brightest day is the longest. */
export function calendar(typed: Typed[], today: Date, weeks: number, goal: number): Calendar {
  const of = new Map<string, { rounds: number; seconds: number }>();
  for (const t of typed) {
    const k = keyOf(new Date(t.at));
    const d = of.get(k) ?? { rounds: 0, seconds: 0 };
    of.set(k, { rounds: d.rounds + 1, seconds: d.seconds + t.seconds });
  }
  const now = morning(today);
  // the Monday of the first week: noon keeps a step of whole days on its day across a clock change
  const monday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - ((now.getDay() + 6) % 7) - (weeks - 1) * 7,
    12,
  );
  const dates = Array.from({ length: weeks * 7 }, (_, n) => morning(new Date(monday.getTime() + n * DAY)));
  const full = goal || Math.max(1, ...[...of.values()].map((d) => d.seconds));
  const days: Day[] = dates.map((date) => {
    const d = of.get(keyOf(date)) ?? { rounds: 0, seconds: 0 };
    return {
      date,
      ...d,
      shade: d.rounds ? Math.min(SHADES, 1 + Math.floor((d.seconds / full) * (SHADES - 1))) : 0,
      ahead: date > now,
    };
  });
  const months = days.flatMap((d, n) => (d.date.getDate() === 1 ? [{ week: Math.floor(n / 7), date: d.date }] : []));
  const past = days.filter((d) => !d.ahead).reverse(); // today first
  const from = past[0]?.rounds ? 0 : 1;
  let row = 0;
  while (past[from + row]?.rounds) row++;
  return { days, months, typed: days.filter((d) => d.rounds).length, row };
}
