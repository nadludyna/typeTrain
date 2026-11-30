// What every mode gives the typing screen: where its words come from and what
// happens at the end of a round. The typing screen knows no mode; a mode is
// one of these (learn.ts, reinforce.ts, freetype.ts), picked in App.svelte.

import type { Round } from "../core/round";
import type { Mode } from "../core/state.svelte";
import type { RoundResult } from "./result";

/** A few words, the letter they lean on and why each came. */
export interface Piece {
  words: string[];
  focus?: string;
  why?: string[];
}

export interface Length {
  kind: "words" | "time";
  n: number;
}

/** A card the mode screen shows between rounds: a round's result, or a letter just opened. */
export type Card = { show: "result"; result: RoundResult } | { show: "letter"; letter: string; finish: boolean };

/**
 * What the end of a round leads to: a card, or the result where the text
 * stands, which the next round's first letter takes away; then the card that
 * follows it, if any.
 */
type After = Card | { show: "strip"; result: RoundResult; next: Card | null };

export interface Source {
  mode: Mode;
  length(): Length;
  /** Learn and Reinforce show one word more for each word typed; Freetype shows all. */
  oneAtATime: boolean;
  /** The round ends at this many mistakes (a clean round), else never. */
  maxMistakes: number;
  start(): Promise<Piece[]>;
  /** next is the words after portion k is typed; none when the round has all it needs. */
  next(k: number, r: Round): Promise<Piece[]>;
  finish(r: Round, why: string[]): Promise<After>;
}

/** lengthOf reads a length id: "words-30", "time-60". */
export function lengthOf(id: string): Length {
  const [kind, n] = id.split("-");
  return { kind: kind === "time" ? "time" : "words", n: Number(n) || 30 };
}

/** Freetype asks for this many words at the start of a time round, then a portion per portion typed. */
export const TIME_AHEAD_WORDS = 36;
