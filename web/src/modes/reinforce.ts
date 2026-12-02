// Reinforce: speed. Real words of a word level; the speed goal grows in
// steps, and the word level follows the rounds.

import { get } from "../core/api";
import type { ReinforceResult, ReinforceStats } from "../core/api-types";
import { app, keep } from "../core/state.svelte";
import { LetterStream, ROUND_WORDS } from "./letters";
import { type Change, measures } from "./result";
import { lengthOf, type Source } from "./source";

const SPRINT = "time-15";
const STRIKES = 3; // a clean round ends at this many mistakes

export async function refreshReinforce() {
  app.reinforce = await get<ReinforceStats>("/api/reinforce/stats");
}

export function setLevel(level: number) {
  app.level = level;
  keep("level", level);
}

export function reinforceSource(): Source {
  const kind = app.kind.reinforce;
  const level = app.level;
  const length = kind === "sprint" ? SPRINT : "words-30";
  const stream = new LetterStream("reinforce", kind, level);
  return {
    mode: "reinforce",
    oneAtATime: kind !== "sprint",
    maxMistakes: kind === "clean" ? STRIKES : 0,
    length: () => lengthOf(length),
    start: () => stream.start(),
    next: (k, r) => (kind === "sprint" ? stream.next(k, r, Number.MAX_SAFE_INTEGER) : stream.next(k, r, ROUND_WORDS)),
    async finish(r) {
      const goal = app.reinforce?.goal ?? 0;
      const res = await stream.send<ReinforceResult>(r, length);
      await refreshReinforce();
      const s = app.reinforce;
      const changes: Change[] = [];
      if (kind === "clean" && r.mistakes >= STRIKES) changes.push({ kind: "struck" });
      if (res.newGoal) changes.push({ kind: "goal", from: goal, to: res.newGoal });
      const moved = followLevel(level, kind);
      if (moved) changes.push(moved);
      const values = { speed: r.wpm(), accuracy: r.accuracy(), steadiness: res.consistency };
      return {
        show: "strip",
        result: {
          measures: measures(["speed", "accuracy", "steadiness"], values, s?.history.rounds ?? [], goal),
          changes,
          tired: s?.tired ?? false,
        },
        next: null,
      };
    },
  };
}

// The word level follows its rounds, but only right after a usual round at
// the level in use, so a level picked by hand stays until rounds move it.
function followLevel(level: number, kind: string): Change | null {
  const s = app.reinforce;
  if (!s || kind || !s.standing.moved || level !== app.level || s.standing.level === level) return null;
  const words = s.wordLevels[s.standing.level - 1];
  if (!words) return null;
  setLevel(s.standing.level);
  return { kind: "level", up: s.standing.moved > 0, words };
}
