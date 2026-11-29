// Today's practice: the rounds saved today in every mode and the time they
// took, the clock the footer shows and the daily goal is measured by.

import type { Round } from "./api-types";
import { app } from "./state.svelte";

export const todayKey = () => new Date().toDateString();

/** saved is today's saved rounds and their seconds (a round's time from its speed: chars / 5 words at wpm). */
export function saved(): { rounds: number; seconds: number } {
  const day = todayKey();
  const rounds: Round[] = [app.learn, app.reinforce, app.freetype].flatMap((s) => s?.history.rounds ?? []);
  const mine = rounds.filter((r) => new Date(r.finishedAt).toDateString() === day);
  return { rounds: mine.length, seconds: mine.reduce((s, r) => s + (r.wpm > 0 ? (r.chars / 5 / r.wpm) * 60 : 0), 0) };
}

/** clock writes seconds as m:ss. */
export function clock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  return `${m}:${String(Math.floor(seconds - m * 60)).padStart(2, "0")}`;
}
