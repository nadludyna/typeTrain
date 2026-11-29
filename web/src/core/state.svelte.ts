// What the whole page shares: the mode, the choices kept in the browser,
// the layout and each mode's stats. One object, so any part can read it and
// Svelte redraws exactly what reads a changed field.

import type { FreetypeStats, Layout, LearnStats, ReinforceStats } from "./api-types";
import { type Lang, storedLang, useLang } from "./texts";

export type Mode = "learn" | "reinforce" | "freetype";
export type Screen = "welcome" | Mode;
export type Kind = "" | "weak" | "clean" | "sprint";
type Theme = "dark" | "light";

/** kept reads a choice kept in the browser (storage may be blocked: then def). */
function kept<T>(key: string, def: T): T {
  try {
    const v = localStorage.getItem(`tt.${key}`);
    return v === null ? def : (JSON.parse(v) as T);
  } catch {
    return def;
  }
}

export function keep(key: string, value: unknown) {
  try {
    localStorage.setItem(`tt.${key}`, JSON.stringify(value));
  } catch {}
}

class State {
  screen = $state<Screen>(kept("screen", "welcome"));
  layout = $state<Layout | null>(null);
  learn = $state<LearnStats | null>(null);
  reinforce = $state<ReinforceStats | null>(null);
  freetype = $state<FreetypeStats | null>(null);
  statsOpen = $state(false);
  settingsOpen = $state(false);
  /** intro: what the first visit shows over the page: the logo, then the guide; null when nothing */
  intro = $state<"logo" | "guide" | null>(
    !kept("introSeen", false) ? "logo" : !kept("guideSeen", false) ? "guide" : null,
  );
  guideSeen = kept("guideSeen", false);
  /** shown: the page is in; it rises in once the logo has flown to its place */
  shown = $state(kept("introSeen", false));
  /** again: counts the asks for a new round from outside the typing screen */
  again = $state(0);

  /** keyboard: shown in each mode, by default only in Learn. */
  keyboard = $state<Record<Mode, boolean>>(kept("keyboard", { learn: true, reinforce: false, freetype: false }));
  /** kind: the kind of round of each mode; Learn has only the usual one. */
  kind = $state<Record<Mode, Kind>>(kept("kind", { learn: "", reinforce: "", freetype: "" }));
  level = $state<number>(kept("level", 1)); // Reinforce's word level, 1..
  list = $state<number>(kept("list", 200)); // Freetype's word list
  length = $state<string>(kept("length", "words-30")); // Freetype's round length
  checkedIn = $state<boolean>(kept("checkedIn", false)); // Learn's first question is answered
  welcomed = $state<boolean>(kept("welcomed", false));
  theme = $state<Theme>(kept("theme", "dark"));
  /** lang: the language of the site; the page is drawn again in it when it changes */
  lang = $state<Lang>(storedLang());
  /** hands: the hands lie on the keyboard in every mode, the finger for the next key reaching to it */
  hands = $state<boolean>(kept("hands", true));
  /** goal: minutes to practise a day, 0 for none; goalDay: the day it was last reached */
  goal = $state<number>(kept("goal", 15));
  goalDay = $state<string>(kept("goalDay", ""));
  goalReached = $state(false);
  /** roundSeconds: the running round's time so far, so today's clock moves while you type */
  roundSeconds = $state(0);
  /** liveLetters: this round's presses of each letter, [right, all]; lastPress: the last letter typed */
  liveLetters = $state<Record<string, [number, number]>>({});
  lastPress = $state<{ ch: string; ok: boolean; n: number } | null>(null);

  setTheme(theme: Theme) {
    this.theme = theme;
    keep("theme", theme);
    document.documentElement.dataset.theme = theme;
  }

  setLang(lang: Lang) {
    useLang(lang);
    this.lang = lang;
    keep("lang", lang);
    document.documentElement.lang = lang;
  }

  /** replay plays the first visit again: the logo and the guide, or only the guide. */
  replay(what: "logo" | "guide") {
    this.settingsOpen = false;
    this.guideSeen = false;
    keep("guideSeen", false);
    if (what === "logo") {
      keep("introSeen", false);
      this.shown = false;
    }
    this.intro = what;
  }

  go(screen: Screen) {
    this.screen = screen;
    this.statsOpen = false;
    keep("screen", screen);
  }
}

export const app = new State();
