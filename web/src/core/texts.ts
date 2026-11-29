// Every text the page shows, in one place, in each language of the site.
// English is the whole table; another language lists only what it has
// written, and the rest stays English until it is.

const en = {
  nav: {
    welcome: "Basics",
    learn: "Learn",
    reinforce: "Reinforce",
    freetype: "Freetype",
    stats: "Stats",
    settings: "Settings",
    theme: "Theme",
    language: "Language",
  },
  idea: "until just thoughts remain",
  goalDone: {
    title: "Well done! Daily goal reached!",
    text: "You can stop, or keep practicing as long as you wish.",
    keep: "Keep practicing",
  },
  footer: {
    today: "today",
    goal: "Daily goal",
    goalOff: "no goal",
    goalMin: (n: number) => `${n} min`,
    todayTip: "Time typed today",
    rounds: (n: number) => (n === 1 ? "round" : "rounds"),
    newRound: "New round",
    keyboard: "Keyboard",
    github: "The code on GitHub",
  },
  what: {
    learn: "accuracy: a letter opens when you type it right",
    reinforce: "speed: real words, every letter, your own goal",
    freetype: "rhythm: how even your keys are",
  },
  live: { wpm: "wpm", acc: "accuracy", cons: "consistency", time: "time", words: "words" },
  len: (id: string) => {
    const [kind, n] = id.split("-");
    return kind === "time" ? `${n} s` : `${n} words`;
  },
  lenKind: { label: "Length" },
  kind: {
    label: "Round",
    "": "Usual",
    weak: "Weak spots",
    clean: "Clean",
    sprint: "Sprint",
    tip: {
      "": "Moves your level when it goes well.",
      weak: "Only words with your slow pairs and weak finger. Moves no level.",
      clean: "Ends at your third mistake. Moves no level.",
      sprint: "15 seconds of the words you own. Moves no level.",
    },
    noWeak: "No weak spots yet: type a few usual rounds first.",
  },
  words: (n: number) => (n >= 1000 ? `${n / 1000}k` : `${n}`),
  level: { label: "Words", tip: (n: number) => `The ${n} most common words` },
  goal: { label: "Goal", down: "Lower goal", up: "Higher goal", wpm: (n: number) => `${n} wpm` },
  standing: (up: number, of: number) => `${up} of ${of} rounds to the next level`,
  toNext: (left: number, words: string) => (left === 1 ? `1 round to ${words}` : `${left} rounds to ${words}`),
  list: "Word list",
  picker: { hint: "scroll or use the arrows" },
  guide: {
    modes: { title: "Modes", text: "Basics, Learn, Reinforce and Freetype. Each trains one thing." },
    top: { title: "Your page", text: "Language, stats, theme and settings." },
    keyboard: { title: "Keyboard", text: "Shows where the next key is. The hand switch is on its case." },
    day: { title: "Today", text: "Time typed today, your daily goal and rounds. Scroll over the goal to change it." },
    keys: { title: "Keys", text: "Every key of the page, also as a button." },
    next: "Next",
    back: "Back",
    skip: "Skip",
    done: "Done",
  },
  keyboard: { hands: "Hand" },
  letter: {
    newTitle: "New letter",
    finger: (name: string) => name.toLowerCase(),
    hold: "hold",
    held: "held: any key when you are ready",
    soon: "next round in a moment",
    start: "start",
    openOf: (n: number, all: number) => `${n} of ${all} letters open`,
    home: (l: string, bump: boolean) =>
      `${l.toUpperCase()} is a home key: your finger rests on it.${bump ? " Feel the bump without looking." : ""}`,
    reach: (dir: string, home: string) => `Reach ${dir} from ${home.toUpperCase()}, then come back home.`,
    next: "Next letter",
    later: "not open yet",
    accuracy: (p: number) => `${p}% right`,
    mastery: "Accuracy that opens the next letter",
  },
  rows: { home: "Home row", top: "Top row", bottom: "Bottom row" },
  checkin: {
    title: "Have you learned touch typing before?",
    no: "No",
    little: "A little",
    yes: "Yes",
    why: "It decides how many letters you start with.",
    start: (n: number) => `You start with ${n} letters`,
    calm: "No wrong answer here. Get your letters right and new ones keep popping open.",
  },
  finish: {
    title: "Every letter is open!",
    took: (n: number, days: number, rounds: number) =>
      `All ${n} letters in ${days} ${days === 1 ? "day" : "days"} and ${rounds} rounds`,
    next: "Next",
    words: "most common words to start with",
    speed: "your speed now, and the one to beat",
    start: "Start",
    stay: "stay",
  },
  result: {
    next: "next",
    accuracy: "accuracy",
    speed: "speed",
    steadiness: "steadiness",
    first: "first round",
    same: "as usual",
    against: (n: number) => `Compared with your last ${n} ${n === 1 ? "round" : "rounds"}`,
    lastRounds: "Your last rounds, this one last",
    words: "Every word, from slow to fast",
    slow: "slow",
    fast: "fast",
    best: "New best",
    built: "Built for",
    correct: "correct",
    wrong: "wrong",
    extra: "extra",
    missed: "missed",
    why: {
      pair: (x: string) => `slow pair ${x}`,
      stumble: (x: string) => `stumble ${x}`,
      finger: (x: string) => `your ${x}`,
      back: (x: string) => `${x}, not typed for days`,
      focus: (x: string) => `the letter ${x}`,
      owned: () => "words you own",
    } as Record<string, (x: string) => string>,
  },
  stats: {
    none: "Your stats start after your first round.",
    next: { learn: "Next letter", reinforce: "Next level", freetype: "Next step" },
    letters: "Letters",
    allOpen: "Every letter is open",
    toReinforce: "Reinforce takes it from here",
    oneStep: (c: string) => `${c.toUpperCase()} is one step away`,
    isNext: (c: string) => `${c.toUpperCase()} is next`,
    bring: (l: string, at: number, next: string) =>
      `Bring ${l.toUpperCase()} up to ${at}% and ${next.toUpperCase()} opens`,
    train: (l: string) => `Train ${l.toUpperCase()}`,
    topLevel: "The top word level is yours",
    hold: (goal: number) => `Hold ${goal} wpm and the words grow`,
    keepGoing: "Keep going",
    stumble: (pair: string) => `Your rhythm trips on ${pair}`,
    even: "Your rhythm is even",
    weakSpots: "A Weak spots round trains exactly that",
    keepEven: "Keep it that way",
    slips: (l: string) => `times you hit it, aiming for ${l.toUpperCase()}`,
    up: (d: number) => `+${d} lately`,
    down: (d: number) => `${d} lately`,
    steady: "steady",
    clean: "clean rounds in a row",
    record: "your record",
    notYet: "not yet",
    best: (n: number) => `best ${n}`,
    bestTitle: "Your best",
    last20: "Your last 20 rounds",
    stumbles: "Where your rhythm stumbles",
    slowPairs: "Slowest pairs",
    back: "back",
  },
  settings: {
    title: "Settings",
    data: "Progress",
    export: "Export",
    import: "Import",
    restartLearn: "Start Learn over",
    reset: "Reset everything",
    confirmLearn: "Your letters and Learn rounds go. This can't be undone.",
    confirmReset: "All your rounds and letters go. This can't be undone.",
    cancel: "Cancel",
    imported: (n: number) => `Progress loaded: ${n} rounds.`,
    importFail: "Couldn't load this file. Use one made with Export.",
    first: "First visit",
    replayIntro: "Play the intro again",
    replayGuide: "Show the guide again",
  },
  welcome: {
    title: ["Find home", "Rest every finger", "Keep a rhythm", "Reach up, come back", "Your first words"],
    text: [
      "Your index fingers find F and J by their bumps — you never need to look. Press F, then J.",
      "From F and J the other fingers fall into place on A S D and K L ;. Your thumb takes Space.",
      "Stay on the home row and keep an even beat, one hand, then the other.",
      "Each finger moves up its own lane and comes straight back home.",
      "These are made of the letters Learn starts with. Type them without looking.",
    ],
    doneTitle: "You typed your first words",
    doneText: (n: number) => `Learn starts with these ${n} letters and opens new ones as you get them right.`,
    skip: "Skip to Learn",
    start: "Start Learn",
    next: "next step",
    back: "step back",
    finish: "finish",
    again: "Go through again",
  },
  warn: {
    caps: "Caps Lock is on.",
    layout: "Your keyboard layout doesn't match: switch to English (US).",
  },
  pause: "Paused: any key goes on",
  tired: "Less accurate three rounds in a row: a break helps more than one more round.",
  levelUp: (n: number) => `Up: the ${n} most common words.`,
  levelDown: (n: number) => `Back to the ${n} most common words.`,
  cleanOver: (n: number) => `Third mistake: ${n} words clean.`,
  save: {
    failed: "No connection: this round isn't saved.",
    again: "Save again",
    done: "Saved",
  },
  server: "Can't reach the server. Try again in a bit.",
  fingers: {
    lp: "left pinky",
    lr: "left ring",
    lm: "left middle",
    li: "left index",
    ri: "right index",
    rm: "right middle",
    rr: "right ring",
    rp: "right pinky",
    th: "thumb",
  } as Record<string, string>,
} as const;

type Texts = typeof en;
type Part<V> = V extends (...a: never[]) => unknown ? V : V extends object ? { [K in keyof V]?: Part<V[K]> } : V;

export const LANGS = ["en", "pl", "ru"] as const;
export type Lang = (typeof LANGS)[number];

const tables: Record<Lang, Part<Texts>> = { en: {}, pl: {}, ru: {} };

function merge(base: unknown, over: unknown): unknown {
  if (over === undefined) return base;
  if (typeof base !== "object" || base === null || Array.isArray(base) || typeof over !== "object" || over === null)
    return over;
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(base))
    out[k] = merge((base as Record<string, unknown>)[k], (over as Record<string, unknown>)[k]);
  return out;
}

/** T is the texts of the language in use; useLang fills it again for another one. */
export const T = {} as Texts;

export function useLang(lang: Lang) {
  Object.assign(T, merge(en, tables[lang]));
}

/** storedLang is the language chosen before, else the browser's own if the site has it. */
export function storedLang(): Lang {
  let l: unknown;
  try {
    l = JSON.parse(localStorage.getItem("tt.lang") ?? "null");
  } catch {}
  if (typeof l !== "string") l = globalThis.navigator?.language?.slice(0, 2);
  return LANGS.includes(l as Lang) ? (l as Lang) : "en";
}

useLang(storedLang());
