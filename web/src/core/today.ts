// Today's practice: the rounds saved today in every mode and the time they
// took, the clock the footer shows and the daily goal is measured by.

import type { Round } from "./api-types";
import { app } from "./state.svelte";

export const todayKey = () => new Date().toDateString();

/** saved is today's saved rounds and the seconds typed today: the saved rounds' (a round's time from its speed:
 * chars / 5 words at wpm) and those of the rounds started anew before their end. */
export function saved(): { rounds: number; seconds: number } {
  const day = todayKey();
  const rounds: Round[] = [app.learn, app.reinforce].flatMap((s) => s?.history.rounds ?? []);
  const mine = rounds.filter((r) => new Date(r.finishedAt).toDateString() === day);
  const typed = mine.reduce((s, r) => s + (r.wpm > 0 ? (r.chars / 5 / r.wpm) * 60 : 0), 0);
  return { rounds: mine.length, seconds: typed + (app.givenUpDay === day ? app.givenUp : 0) };
}

/** clock writes seconds as m:ss. */
export function clock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  return `${m}:${String(Math.floor(seconds - m * 60)).padStart(2, "0")}`;
}
